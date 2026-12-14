<p align="center"><img src="app-icon.png" width="128" alt="Eşleş"></p>

<h1 align="center">Eşleş</h1>

<p align="center"><b>Know where you stand before you apply.</b><br><i>Başvurmadan önce nerede durduğunu bil.</i></p>

<p align="center"><a href="https://sertacgul4-hub.github.io/esles/en/">English guide</a> · <a href="https://sertacgul4-hub.github.io/esles/">Türkçe rehber</a> · <a href="https://github.com/sertacgul4-hub/esles/releases/latest">Latest release</a> · <a href="SECURITY.md">Security</a> · <a href="README.tr.md">README (Türkçe)</a></p>

A Chrome extension and desktop app: compares LinkedIn and Kariyer.net job postings with your CV as you browse, then tailors your CV to the job as a new PDF. Free, open source and local-first: your text stays on your computer until you start an action, and then goes only to the AI provider you picked.

## See Eşleş in action

<p align="center"><img src="docs/media/demo.gif" width="860" alt="Eşleş demo"></p>

<table>
<tr><td align="center"><img src="docs/media/home.png" width="420" alt="Home"><br><sub>Home</sub></td><td align="center"><img src="docs/media/result.png" width="420" alt="Match result"><br><sub>Match result</sub></td></tr>
<tr><td align="center"><img src="docs/media/settings.png" width="420" alt="AI settings"><br><sub>AI settings</sub></td><td align="center"><img src="docs/media/dark.png" width="420" alt="Dark appearance"><br><sub>Dark appearance</sub></td></tr>
</table>

<sub>Screens show sample data.</sub>

## What it does
- Add your CV once (PDF, Word or text); it is read on your computer and remembered.
- Open a job on LinkedIn or Kariyer.net and the side panel reads it and compares it with your CV; it refreshes when you move to another job.
- A 0–100 match score, strengths and weaknesses, missing keywords and a short cover note.
- Tailor my CV to this job: headline, summary, bullet order and keywords are rewritten for the role; no new employers, dates or numbers are added.
- Warns if a tailored CV contains a number or employer that is not in your original CV.
- One click to download an ATS-friendly, text-based PDF in Turkish or English.

## Chrome extension
<table><tr>
<td align="center"><img src="docs/media/ext-panel.png" width="280" alt="Side panel"><br><sub>Side panel on a job posting</sub></td>
<td align="center"><img src="docs/media/ext-tailor.png" width="280" alt="Tailor"><br><sub>CV tailored to the job</sub></td>
<td align="center"><img src="docs/media/ext-pdf.png" width="280" alt="PDF"><br><sub>The PDF you apply with</sub></td>
</tr></table>

1. Download `Esles_Chrome_<version>.zip` from [the latest release](https://github.com/sertacgul4-hub/esles/releases/latest) and unzip it into a folder you will keep.
2. Open `chrome://extensions` (Edge: `edge://extensions`), turn on **Developer mode**, click **Load unpacked** and pick that folder.
3. The welcome page opens: add a free Gemini key (or a Claude key) and your CV.
4. Pin Eşleş from the puzzle icon, open a job on LinkedIn or Kariyer.net and click the Eşleş icon.

The extension reads only the job page you have open, only on LinkedIn and Kariyer.net unless you allow other sites in its settings. Updating: download the new ZIP, replace the folder's contents and press the reload button on `chrome://extensions`.

## Desktop app
- **macOS (Apple Silicon, macOS 11+):** `Esles_<version>_aarch64.dmg` from [the latest release](https://github.com/sertacgul4-hub/esles/releases/latest). Open it and drag Eşleş to Applications.
- **Windows (x64):** `Esles_<version>_x64-setup.exe` from the same page. It installs for the current user, no admin rights needed.
- **First run:** open **Settings** and add an API key. A **Gemini** key is free at [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and comes with a free quota; a **Claude** key from [console.anthropic.com](https://console.anthropic.com/settings/keys) is pay-as-you-go. **Test connection** tells you at once whether it works.
- **Not signed yet:** early builds have no Apple notarization or Windows Authenticode signature, so the system warns once. On macOS, try to open the app, then choose **Open Anyway** in System Settings → Privacy & Security (or run `xattr -cr "/Applications/Esles.app"`). On Windows, choose **More info → Run anyway** in SmartScreen.
- **Checksums:** every release includes `SHA256SUMS.txt`. Check a download with `shasum -a 256 <file>` (macOS) or `Get-FileHash <file>` (Windows).

## Shortcuts
| Shortcut | Action |
|---|---|
| ⌘/Ctrl + Enter | Match the posting and CV |
| ⌘/Ctrl + , | Open AI settings |
| Esc | Stop a running request |
| Drop a file on a text box | Read a PDF, Word or text file into it |

## Build
Requirements: Node 22, Rust (stable) and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your system.

```sh
npm ci
npm run dev     # run with live reload
npm run build   # build the installer for this machine
```

The app is plain HTML, CSS and JavaScript in `src/` (no framework, no build step) inside a small [Tauri 2](https://tauri.app) shell in `src-tauri/`. Shared code lives in `src/shared/`.

**Releasing:** bump `version` in `src-tauri/tauri.conf.json` and `package.json`, then push to `main`. GitHub Actions builds macOS and Windows, creates the `v<version>` tag and release, and attaches `SHA256SUMS.txt`. You can also start it from **Actions → Release → Run workflow**.

## Privacy and updates
- No analytics, no account, no server of ours.
- Your API key, settings and texts are stored only in the app's local storage on your computer.
- Text leaves your computer only when you press the action button, and only to the provider you selected (Google or Anthropic) over HTTPS. Their own data policies apply to that request.
- The app does not update itself. New versions appear on the [Releases](https://github.com/sertacgul4-hub/esles/releases) page and the [download page](https://sertacgul4-hub.github.io/esles/en/).
- Full details: [privacy policy](https://sertacgul4-hub.github.io/esles/en/privacy.html). On the free Gemini tier, Google may use submitted text to improve its products. Support: sertac.gul4@gmail.com

## Sister app
[Kısalt](https://github.com/sertacgul4-hub/kisalt) fits text into a character limit.

## License and acknowledgments
Eşleş's source is released under the [MIT License](LICENSE).
- [Tauri](https://tauri.app) (MIT / Apache-2.0) provides the desktop shell.
- [pdf.js](https://github.com/mozilla/pdf.js) (Apache-2.0) reads PDF files.
- [mammoth.js](https://github.com/mwilliamson/mammoth.js) (BSD-2-Clause) reads Word files.
