# Gmail // system24

A HUD-style terminal theme for Gmail: dark square panels, monospace text, `[BADGE]` tabs, and an accent-lit grid with moving light beams. It's a browser extension for Chrome, Edge, Brave, and other Chromium browsers, and matches [shadowgrey000.vercel.app](https://shadowgrey000.vercel.app/).

![The inbox in the HUD style, with unread mail marked in cyan](docs/preview/inbox.webp)

## Preview

| Five accents | Conversation and compose |
| :---: | :---: |
| ![The inbox cycling through cyan, red, green, purple, and amber](docs/preview/accents.webp) | ![An open conversation with a new message window](docs/preview/compose.webp) |

<p align="center"><img src="docs/preview/popup.webp" alt="Extension popup with the theme, accent, email, and HUD settings" width="260"></p>

The previews show the real extension on a demo page with sample mail, not a live Gmail account.

## Install

**1. Get the files** with one command.

Windows, in PowerShell:

```powershell
irm https://raw.githubusercontent.com/ShadowGrey000/Gmail-system24-Theme-For-Browser/main/install.ps1 | iex
```

macOS and Linux, in a terminal:

```sh
curl -fsSL https://raw.githubusercontent.com/ShadowGrey000/Gmail-system24-Theme-For-Browser/main/install.sh | sh
```

It downloads the latest release into a `Gmail-system24` folder in your home folder. It changes nothing else.

**2. Add it to your browser.** Browsers don't let a command do this part, so you do it once:

1. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
2. Click **Load unpacked** and select the `Gmail-system24` folder.
3. Refresh your Gmail tab.

Keep the folder where it is: the browser loads the extension from it.

**Without a command:** download `Gmail-system24-1.1.2.zip` from the [latest release](https://github.com/ShadowGrey000/Gmail-system24-Theme-For-Browser/releases/latest), extract it to a folder you will keep, then do step 2.

### Update

Run the same command again, click the reload icon on the extension's card, and refresh Gmail. Your settings are kept, but changes you made to the files in the folder are replaced. If you used the ZIP, replace the files in your folder instead.

If you already added the extension from another folder, remove that card first. Otherwise both copies run at once.

### Uninstall

Click **Remove** on the extension's card and delete the `Gmail-system24` folder. The command can delete the folder for you.

Windows:

```powershell
& ([scriptblock]::Create((irm https://raw.githubusercontent.com/ShadowGrey000/Gmail-system24-Theme-For-Browser/main/install.ps1))) -Uninstall
```

macOS and Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/ShadowGrey000/Gmail-system24-Theme-For-Browser/main/install.sh | sh -s -- --uninstall
```

## Settings

Click the extension icon. Changes apply to open Gmail tabs right away.

- **Theme enabled:** turn it off to get the normal Gmail back at once.
- **Accent:** cyan, red, green, purple, or amber.
- **Dark email contents** (on by default): darkens the emails themselves and keeps their pictures as they are. Emails that are already dark are left alone. Turn it off to read emails in their original colors on white.
- **Background transparency** (40% by default): how much of the grid shows through the empty space around and inside your mail. 0% is solid.
- **HUD effects:** turn the moving background or the accent cursor off separately. **Keep moving when unfocused** keeps the background going while you work in another window; turn it off to save power.

Label colors and stars keep the colors you gave them. Print and "Show original" windows stay white.

## If something looks wrong

- **An update changed nothing.** The popup shows the running version. If it's an old one, click the reload icon on the extension's card, then refresh Gmail.
- **Part of Gmail looks off after an update.** Google renames things in Gmail now and then. The theme corrects most leftover light areas by itself, but not all of them. Check for a newer version here, then [open an issue](https://github.com/ShadowGrey000/Gmail-system24-Theme-For-Browser/issues). Hide your mail in any screenshot you post.
- **A strange-looking email.** Turn off **Dark email contents** to see it as it was sent.
- **It feels slow.** Turn off **Moving background** first, then **Accent cursor and trail**.
- **Chat, Meet, and the Calendar, Keep, and Tasks side panels keep their own look.** They are separate pages inside Gmail, and the theme doesn't reach into them.

## Privacy

The extension runs only on `https://mail.google.com/mail/*` and asks only for `storage`, for your settings. It has no background process, makes no network requests, and never saves or sends anything from your mail. See [SECURITY.md](SECURITY.md).

## What has been tested

Version 1.1.2 was checked in Chrome on a demo page built with Gmail's class names: inbox, conversation, compose, menus, settings, every accent, and every setting. Fixes since 1.1.0 came from screenshots of a real account, but were checked on the demo page.

Run the repository checks with `node verify.mjs`.

## Files

- `manifest.json`, `popup.*`, `settings.js`, `prefs.js`: extension setup and settings
- `theme.css`: Gmail's interface
- `mail.css`: message bodies and the compose editor
- `surfaces.js`: finds light areas and black icons that `theme.css` doesn't name
- `hud.css`, `hud.js`, [`hud/`](hud/): palette, background, cursor, and wallpapers
- `install.ps1`, `install.sh`: the install command, tested by `test-install.sh`

To change colors, edit the `--g24-*` values at the top of `hud.css`, then reload the extension.

## Related themes

- [Discord system24 + Top Server Bar](https://github.com/ShadowGrey000/Discord-system24-And-Vertical-Servers-Theme-For-Browser)
- [YouTube Music // system24](https://github.com/ShadowGrey000/YTMusic-system24-Theme-For-Browser)
- [Spotify // system24](https://github.com/ShadowGrey000/Spotify-system24-Theme-For-Browser)
- [Keep // system24](https://github.com/ShadowGrey000/Keep-system24-Theme-For-Browser)
- [New Tab // system24](https://github.com/ShadowGrey000/NewTab-system24-Theme-For-Browser)
- [T3 Code // system24](https://github.com/ShadowGrey000/T3-Code-system24-Theme)

## License

Copyright © 2026 ShadowGrey000. All Rights Reserved. Free for personal, non-commercial use. See [LICENSE](LICENSE) for details.

The look is inspired by refact0r's [system24](https://github.com/refact0r/system24); none of its code is included. Not affiliated with Google or the original system24 author.
