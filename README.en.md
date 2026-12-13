# Eşleş

[Türkçe](README.md) · [Download page](https://sertacgul4-hub.github.io/esles/en/)

A desktop app that compares a job posting with your CV: match score, strengths, gaps, CV bullets and a short cover note.

## What it does
- Paste the posting and your CV, or drop a PDF, Word or text file.
- A 0–100 match score with a plain verdict.
- Strengths that tie each requirement to evidence in your CV.
- Gaps, each with an honest suggestion.
- Ready-to-paste CV bullets, missing keywords and a headline idea.
- A cover note under 400 characters, in the posting's language.

## Download
From the [Releases](https://github.com/sertacgul4-hub/esles/releases/latest) page:
- **Mac (Apple Silicon):** `.dmg`
- **Windows:** `-setup.exe`

### First-launch warning
Early builds ship without Apple notarization or Windows code signing, so the OS warns once.
- **Mac:** try to open the app, dismiss the warning, then click **Open Anyway** under **System Settings → Privacy & Security**. If that fails: `xattr -cr "/Applications/Esles.app"`
- **Windows:** in SmartScreen choose **More info → Run anyway**.

## AI key
The app runs with your own API key. Pick one in **Settings**:
- **Gemini:** free from [aistudio.google.com/apikey](https://aistudio.google.com/apikey), with a free quota.
- **Claude:** from [console.anthropic.com](https://console.anthropic.com/settings/keys), pay as you go.

## Privacy
Your key and text stay on this computer. Text is sent only when you start an action, and only to the provider you chose. No analytics, accounts or servers.

## Development
```
npm ci
npm run dev
npm run build
```
Release: bump the version in `src-tauri/tauri.conf.json` and `package.json` and push to `main`; GitHub Actions creates the `v<version>` tag, the release and the Mac and Windows files.

## License
MIT
