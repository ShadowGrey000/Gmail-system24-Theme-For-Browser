# Security

Only the latest release is maintained.

## What the extension can do

- **Site:** it runs only on `https://mail.google.com/mail/*`.
- **Permissions:** `storage`, to save your settings on this device. It has no background process.
- **Network:** it makes no requests and loads no remote scripts, styles, or fonts.
- **Page access:** it adds styling attributes to Gmail's page and two decorative layers. To recolor the page it looks at colors, sizes, and image addresses, and checks whether an element has any text. It never saves or sends anything from your mail.
- **Mail you send:** message bodies and the compose editor are recolored with a filter only, so theme fonts and colors don't end up in copied or sent text.
- **Exposed files:** the wallpapers in `hud/` can be loaded by `mail.google.com`, which the background needs. A page there could use them to tell that the extension is installed.

## Reporting a problem

Please don't open a public issue for a security problem. Use **Security → Advisories → Report a vulnerability** on this repository, and include the steps to reproduce it and your browser and extension versions.
