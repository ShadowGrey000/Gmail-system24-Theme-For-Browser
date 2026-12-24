// Mirrors the saved preferences onto <html>; the stylesheets, surfaces.js and hud.js follow them.
(() => {
  'use strict';
  const root = document.documentElement;
  // Print and "show original" windows are documents, not the app: leave them on white.
  // The mailbox has no view parameter, and a popped-out compose window uses cm or btop.
  const view = new URLSearchParams(location.search).get('view');
  if (view && !['cm', 'btop'].includes(view)) return;
  let changed = false;
  // Defaults first, so the page never flashes white while storage is being read.
  G24.apply(root, G24.defaults);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[G24.key]) return;
    changed = true;
    G24.apply(root, G24.normalize(changes[G24.key].newValue));
  });
  chrome.storage.local.get(G24.key).then(values => {
    if (!changed) G24.apply(root, G24.normalize(values[G24.key]));
  }).catch(() => {});
})();
