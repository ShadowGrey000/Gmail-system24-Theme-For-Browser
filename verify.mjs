import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const read = name => fs.readFileSync(path.join(dir, name), 'utf8').replace(/\r\n/g, '\n');
const manifest = JSON.parse(read('manifest.json'));
const [content] = manifest.content_scripts;

// The extension stays limited to Gmail, with only the permission it documents.
assert.deepEqual(manifest.permissions, ['storage']);
assert.equal(manifest.host_permissions, undefined);
assert.equal(manifest.background, undefined);
assert.deepEqual(content.matches, ['https://mail.google.com/mail/*']);
assert.deepEqual(manifest.web_accessible_resources, [{ resources: ['hud/*.webp'], matches: ['https://mail.google.com/*'] }]);
const scripts = [...content.js, 'popup.js'];
for (const name of [...scripts, ...content.css, 'popup.html']) assert(fs.existsSync(path.join(dir, name)), name);
for (const name of scripts) {
  const source = read(name);
  new vm.Script(source, { filename: name });
  assert(!/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|eval|importScripts)\s*\(|innerHTML/.test(source), 'network, eval or raw HTML in ' + name);
}
for (const name of content.css) assert(!/@import|url\(["']?https?:/.test(read(name)), 'remote resource in ' + name);

// Settings survive bad values, and every one has a control in the popup.
const context = vm.createContext({});
vm.runInContext(read('settings.js'), context);
const { G24 } = context;
const plain = value => ({ ...value });
assert.deepEqual(plain(G24.normalize()), plain(G24.defaults));
assert.deepEqual(plain(G24.normalize({ accent: 'teal', enabled: 'yes' })), plain(G24.defaults));
for (const [value, expected] of [[0, 0], ['75', 75], [400, 100], ['x', 40]]) assert.equal(G24.normalize({ transparency: value }).transparency, expected);
assert.equal(G24.normalize({ accent: 'red', darkMail: false }).darkMail, false);
const popup = read('popup.html');
for (const id of Object.keys(G24.defaults)) assert(popup.includes(`id="${id}"`), 'no popup control for ' + id);

// Every rule turns off with the theme.
const selectors = css => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]+\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '')
  .match(/[^{}]+(?=\{)/g).map(text => text.trim()).filter(text => !text.startsWith('@')).flatMap(text => text.split(/,\s*\n/));
for (const name of content.css) for (const selector of selectors(read(name))) {
  assert(/^(:where\()?html\[data-g24\]|^(html\[data-g24-motion\] )?\[data-g24-(backdrop|trail)\]/.test(selector.trim()), `ungated rule in ${name}: ${selector}`);
  assert(!selector.includes(':has('), ':has() in ' + name);
}
// Chrome copies matching rules into copied and edited mail: only these may touch a message.
const allowed = new Set(['color', 'cursor', 'background-color', 'caret-color', 'filter', 'padding']);
for (const [, body] of read('mail.css').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\{([^}]*)\}/g)) {
  for (const line of body.split(';').map(text => text.trim()).filter(Boolean)) assert(allowed.has(line.split(':')[0]), 'mail.css sets ' + line);
}
for (const accent of G24.accents) {
  assert(read('hud.css').includes(`hud/${accent}.webp`), accent);
  assert(fs.existsSync(path.join(dir, 'hud', accent + '.webp')), accent);
  assert(popup.includes(`value="${accent}"`), accent);
}

// Documentation points at files that exist and at this version.
const readme = read('README.md');
for (const [, file] of readme.matchAll(/(?:\]\(|src=")((?!https?:|#)[^)"]+)/g)) assert(fs.existsSync(path.join(dir, file)), 'README links to missing ' + file);
assert(readme.includes(`Gmail-system24-${manifest.version}.zip`), 'README names another release ZIP');
assert(read('CHANGELOG.md').includes(`## ${manifest.version}\n`), 'CHANGELOG has no entry for this version');
console.log(`Gmail // system24 ${manifest.version}: all checks passed`);
