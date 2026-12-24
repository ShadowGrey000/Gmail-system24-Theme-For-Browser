// Preferences shared by the Gmail page and the popup.
(() => {
  'use strict';
  const accents = ['cyan', 'red', 'green', 'purple', 'amber'];
  const defaults = { enabled: true, accent: 'cyan', darkMail: true, transparency: 40, motion: true, unfocused: true, cursor: true };
  function normalize(values) {
    const saved = values || {};
    const result = { accent: accents.includes(saved.accent) ? saved.accent : defaults.accent };
    for (const key of ['enabled', 'darkMail', 'motion', 'unfocused', 'cursor']) result[key] = saved[key] !== false;
    const transparency = Number(saved.transparency ?? defaults.transparency);
    result.transparency = Number.isFinite(transparency) ? Math.max(0, Math.min(100, Math.round(transparency))) : defaults.transparency;
    return result;
  }
  function apply(root, settings) {
    root.toggleAttribute('data-g24', settings.enabled);
    root.setAttribute('data-g24-accent', settings.accent);
    root.toggleAttribute('data-g24-dark-mail', settings.darkMail);
    root.style.setProperty('--g24-panel-alpha', 100 - settings.transparency + '%');
    root.toggleAttribute('data-g24-motion', settings.motion);
    root.toggleAttribute('data-g24-unfocused', settings.unfocused);
    root.toggleAttribute('data-g24-cursor', settings.cursor);
  }
  globalThis.G24 = { key: 'gmailSystem24', accents, defaults, normalize, apply };
})();
