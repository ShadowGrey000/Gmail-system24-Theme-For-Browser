const status = document.querySelector('#status');
const inputs = Object.keys(G24.defaults).map(id => document.getElementById(id));
document.querySelector('#version').textContent = 'v' + chrome.runtime.getManifest().version;
let settings = G24.defaults;
function render() {
  for (const input of inputs) {
    if (input.type === 'checkbox') input.checked = settings[input.id];
    else input.value = settings[input.id];
    input.disabled = input.id !== 'enabled' && (!settings.enabled || (input.id === 'unfocused' && !settings.motion));
  }
  document.querySelector('#amount').textContent = settings.transparency + '%';
  G24.apply(document.documentElement, settings);
}
chrome.storage.local.get(G24.key).then(values => {
  settings = G24.normalize(values[G24.key]);
  render();
  for (const input of inputs) input.addEventListener(input.type === 'range' ? 'input' : 'change', async () => {
    settings = G24.normalize({ ...settings, [input.id]: input.type === 'checkbox' ? input.checked : input.value });
    render();
    try { await chrome.storage.local.set({ [G24.key]: settings }); status.textContent = 'Saved. Applied to open Gmail tabs.'; }
    catch { status.textContent = 'Could not save. Reopen the popup and try again.'; }
  });
}).catch(() => { status.textContent = 'Could not read preferences. Reopen the popup and try again.'; });
