// Drop-in auto-updater for Electron / Node.js apps (zero external dependencies).
// Usage in main.js:
//   const { checkForUpdate, downloadAndInstall } = require('./glyde-updater');
//   const upd = await checkForUpdate('glyde-reader', app.getVersion(), 'https://yourdomain.com/updates/manifest.json');
//   if (upd) await downloadAndInstall(upd, () => app.quit());

const https = require('https');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

function fetchUrl(url, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'GlydeUpdater/1.0' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
        res.resume();
        return resolve(fetchUrl(res.headers.location, redirectsLeft - 1));
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      }
      resolve(res);
    }).on('error', reject);
  });
}

function isNewer(latest, current) {
  const a = latest.split('.').map(Number);
  const b = current.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff !== 0) return diff > 0;
  }
  return false;
}

async function checkForUpdate(appId, currentVersion, manifestUrl) {
  const res = await fetchUrl(manifestUrl);
  const chunks = [];
  for await (const c of res) chunks.push(c);
  const manifest = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  const entry = manifest.apps && manifest.apps[appId];
  if (!entry || !isNewer(entry.version, currentVersion)) return null;
  return entry;
}

async function downloadAndInstall(entry, onBeforeExit) {
  const tmpPath = path.join(os.tmpdir(), `GlydeUpdate-${entry.version}-${Date.now()}.msi`);
  const res = await fetchUrl(entry.url);
  const hash = crypto.createHash('sha256');
  const out = fs.createWriteStream(tmpPath);

  await new Promise((resolve, reject) => {
    res.on('data', (chunk) => hash.update(chunk));
    res.pipe(out);
    out.on('finish', () => out.close(resolve));
    out.on('error', reject);
    res.on('error', reject);
  });

  if (entry.sha256 && hash.digest('hex').toLowerCase() !== entry.sha256.toLowerCase()) {
    fs.unlinkSync(tmpPath);
    throw new Error('Downloaded MSI failed SHA-256 verification.');
  }

  const exePath = process.execPath;
  const cmd = `Start-Process msiexec.exe -ArgumentList '/i','"${tmpPath}"','/qn','/norestart' -Wait; Remove-Item -LiteralPath '"${tmpPath}"' -Force -ErrorAction SilentlyContinue; Start-Process '"${exePath}"'`;
  spawn('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', cmd], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true
  }).unref();
  if (typeof onBeforeExit === 'function') onBeforeExit();
  else process.exit(0);
}

function shouldShowWhatsNew(appId, currentVersion, stateDir) {
  const base = stateDir || path.join(process.env.LOCALAPPDATA || os.tmpdir(), 'GlydeSoftware');
  fs.mkdirSync(base, { recursive: true });
  const marker = path.join(base, `${appId}.last_seen_version`);
  let last = '';
  try { last = fs.readFileSync(marker, 'utf8').trim(); } catch {}
  if (last === currentVersion) return false;
  try { fs.writeFileSync(marker, currentVersion, 'utf8'); } catch {}
  return true;
}

module.exports = { checkForUpdate, downloadAndInstall, shouldShowWhatsNew };
