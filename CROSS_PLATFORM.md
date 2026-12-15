# Glyde Software — Android (APK) & Linux (AppImage) Roadmap

Windows `.msi` installers are **live now** on [GitHub Releases](https://github.com/Gliderboi/gliderboi.github.io/releases/tag/v1.0.0).
Because the current build PC only has Windows/.NET/Node (no Android SDK, Java/Gradle, or Linux build host), Android `.apk` and Linux `.AppImage` binaries are **not yet compiled** — use this guide to build them free on GitHub Actions cloud runners.

## Readiness Matrix (9 Requested Apps)

| App | Current Tech Stack | Linux (`.AppImage`) | Android (`.apk`) |
| --- | --- | --- | --- |
| **Glyde Reader** | Electron + HTML/JS + PDF.js | Ready (`electron-builder --linux AppImage`) | Easy via **Capacitor** wrapper |
| **PaperDesk** | Electron + HTML/JS | Ready (`electron-builder --linux AppImage`) | Easy via **Capacitor** (uses Android print API) |
| **Spacelight** | Electron + HTML/JS | Ready (`electron-builder --linux AppImage`) | Easy via **Capacitor** Web Audio wrapper |
| **Office Apps** | HTML/JS + WebView2 host | Ready (package with Electron/Tauri) | Easy via **Capacitor** wrapper |
| **Drop** | Local Wi-Fi web UI + helper | Ready (Electron/Python server) | Already works in mobile Chrome / PWA |
| **Glyde AI** | Python (`PyInstaller`) | Ready (rebuild on Linux runner) | Needs API/web frontend (PWA or Flutter/RN) |
| **Safari** | .NET 10 WinForms + WebView2 | Needs port (Electron / Tauri / WebKit) | Needs Android WebView / Capacitor port |
| **Glyde EQ** | C# WPF + Equalizer APO | Needs port (`EasyEffects` / PipeWire backend) | Needs Android `AudioEffect` / `DynamicsProcessing` port |
| **Rockerz** | Windows-only native binary | Needs port (BlueZ / Web Bluetooth) | Needs Android Bluetooth GATT port |

## Android APK
1. For the web-based apps (`Glyde Reader`, `Office Apps`, `PaperDesk`, `Spacelight`, `Drop`), wrap the `src/` folder with **Capacitor** (`npm i @capacitor/core @capacitor/cli @capacitor/android && npx cap add android`).
2. Build the `.apk` free on GitHub Actions (`ubuntu-latest` runner with `actions/setup-java` + `./gradlew assembleDebug`).
3. Upload the `.apk` to the GitHub Release and link it on the product page.

*(Right now, you can also install the **Glyde Software** site itself on any Android phone via Chrome → **Add to Home Screen** — PWA support is already enabled via `manifest.webmanifest` and `sw.js`.)*

## Linux AppImage
For Electron apps (`Glyde Reader`, `PaperDesk`, `Spacelight`), run on a Linux machine or GitHub Actions `ubuntu-latest` runner:
```bash
npm ci
npx electron-builder --linux AppImage
```
Upload the resulting `.AppImage` to your GitHub Release and swap the button URL on the product page.
