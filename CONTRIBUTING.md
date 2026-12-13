# Contributing to Eşleş

Thanks for helping. Issues and pull requests are welcome in English or Turkish.

## Before you start
- For a bug, open an issue with your OS and version, the app version (shown on the Releases page you downloaded from), the steps, and what you expected.
- For a larger change, open an issue first so we can agree on the approach.
- Never paste API keys, CVs or other personal text into issues.

## Working on the code
```sh
npm ci
npm run dev
```
- UI: `src/index.html` (one page, no framework). Shared settings, AI calls and helpers: `src/shared/caki.js`, styles: `src/shared/style.css`.
- Desktop shell: `src-tauri/` (Tauri 2). Network access is limited by the CSP in `src-tauri/tauri.conf.json`; a new endpoint must be added there.
- Keep the app working without an account or server, and keep user text local until the user starts an action.

## Pull requests
- One topic per pull request, with a short description and screenshots for UI changes.
- Check both light and dark appearance and a narrow window (about 480 px wide).
- Do not bump the version; releases are cut by the maintainer.

By contributing you agree that your work is released under the MIT License.
