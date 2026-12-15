# Glyde Software — Public Hosting & Auto-Update Guide

## 1. Upload Installers to GitHub Releases
1. Create a public GitHub repo named `glyde-releases`.
2. Create a release tag `v1.0.0`.
3. Upload all 12 `.msi` files from `installers/` to that release (GitHub Releases supports up to 2 GB per file).
4. Run `generate-manifest.ps1` with your real GitHub username:
   ```powershell
   .\updates\generate-manifest.ps1 -ReleaseBaseUrl "https://github.com/<YOU>/glyde-releases/releases/latest/download"
   ```
5. Update your download URLs in `assets/js/site.js` / `products/*.html` to use the same GitHub Releases base URL (or let `generate-pages.js` build them from `manifest.json`).

## 2. Host the Website on Cloudflare Pages
1. Push this `glyde-store` folder to a separate GitHub repo (`.gitignore` already excludes `installers/`, `staging/`, and `wix-src/`).
2. In **Cloudflare Pages** → **Create a project** → connect the repo.
3. Build settings:
   - Framework preset: **None**
   - Build command: *(leave empty)*
   - Output directory: `/`
4. Click **Deploy**. Your site + `updates/manifest.json` are now live on HTTPS globally.

## 3. Drop the Auto-Updater Into Each App
Pick the matching zero-dependency module in `updates/sdk/`:
- **C# / .NET** (`Glyde EQ`, `Safari`, `Rockerz`, `Office Apps`, `DeX Bridge Pro`, `Drop`, `Search`) → `updates/sdk/GlydeUpdater.cs`
- **Electron / Node.js** (`Glyde Reader`, `PaperDesk`, `Spacelight`, `Windows PlayTool`) → `updates/sdk/glyde-updater.js`
- **Python** (`Glyde AI`) → `updates/sdk/glyde_updater.py`

Point each app at:
```text
https://<YOUR-DOMAIN>/updates/manifest.json
```

## 4. Releasing an Update
1. Bump the app version and rebuild its `.msi` with `build-msis.ps1`.
2. Upload the new `.msi` to a new GitHub Release.
3. Bump that app's version inside `updates/generate-manifest.ps1` and run it.
4. Commit & push the updated `updates/manifest.json` — Cloudflare Pages redeploys automatically in seconds.

## 5. Remove Windows SmartScreen Warnings (Optional, Recommended for Public Launch)
Sign your `.exe` and `.msi` files with **Azure Trusted Signing** (or an OV/EV code-signing certificate) before uploading to GitHub Releases.
