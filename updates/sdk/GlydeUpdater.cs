// Drop-in auto-updater for C# / .NET apps (works on .NET 6-10 and .NET Framework 4.8).
// Usage:
//   var update = await GlydeUpdater.CheckAsync("glyde-eq", "1.0.0", "https://yourdomain.com/updates/manifest.json");
//   if (update != null && userAccepted) await GlydeUpdater.DownloadVerifyAndInstallAsync(update);

using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace GlydeUpdates
{
    public sealed class UpdateInfo
    {
        public string Version { get; set; }
        public string Url { get; set; }
        public string Sha256 { get; set; }
        public string Notes { get; set; }
    }

    public static class GlydeUpdater
    {
        public static async Task<UpdateInfo> CheckAsync(string appId, string currentVersion, string manifestUrl)
        {
            ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
            string json;
            using (var wc = new WebClient())
            {
                json = await wc.DownloadStringTaskAsync(manifestUrl).ConfigureAwait(false);
            }

            // Minimal zero-dependency JSON extraction for the target app block
            var blockMatch = Regex.Match(json, "\"" + Regex.Escape(appId) + "\"\\s*:\\s*\\{([^}]*)\\}", RegexOptions.Singleline);
            if (!blockMatch.Success) return null;
            string block = blockMatch.Groups[1].Value;

            string GetField(string key)
            {
                var m = Regex.Match(block, "\"" + key + "\"\\s*:\\s*\"([^\"]*)\"");
                return m.Success ? m.Groups[1].Value : null;
            }

            string latestVer = GetField("version");
            string url = GetField("url");
            string sha256 = GetField("sha256");
            string notes = GetField("notes") ?? "";

            if (string.IsNullOrEmpty(latestVer) || string.IsNullOrEmpty(url)) return null;
            if (!IsNewer(latestVer, currentVersion)) return null;

            return new UpdateInfo { Version = latestVer, Url = url, Sha256 = sha256, Notes = notes };
        }

        public static async Task DownloadVerifyAndInstallAsync(UpdateInfo info)
        {
            if (info == null) throw new ArgumentNullException(nameof(info));
            string tmpPath = Path.Combine(Path.GetTempPath(), "GlydeUpdate-" + info.Version + "-" + Guid.NewGuid().ToString("N") + ".msi");

            using (var wc = new WebClient())
            {
                await wc.DownloadFileTaskAsync(new Uri(info.Url), tmpPath).ConfigureAwait(false);
            }

            if (!string.IsNullOrEmpty(info.Sha256))
            {
                string actual = ComputeSha256(tmpPath);
                if (!string.Equals(actual, info.Sha256, StringComparison.OrdinalIgnoreCase))
                {
                    try { File.Delete(tmpPath); } catch { }
                    throw new InvalidOperationException("Downloaded MSI failed SHA-256 verification.");
                }
            }

            string exePath = Process.GetCurrentProcess().MainModule?.FileName ?? "";
            string psCmd = "Start-Process msiexec.exe -ArgumentList '/i', '\"" + tmpPath + "\"', '/qn', '/norestart' -Wait; Remove-Item -LiteralPath '\"" + tmpPath + "\"' -Force -ErrorAction SilentlyContinue"
                + (string.IsNullOrEmpty(exePath) ? "" : "; Start-Process '\"" + exePath + "\"'");
            Process.Start(new ProcessStartInfo
            {
                FileName = "powershell.exe",
                Arguments = "-NoProfile -WindowStyle Hidden -Command \"" + psCmd.Replace("\"", "\\\"") + "\"",
                UseShellExecute = false,
                CreateNoWindow = true
            });
            Environment.Exit(0);
        }

        public static bool ShouldShowWhatsNew(string appId, string currentVersion)
        {
            string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "GlydeSoftware");
            Directory.CreateDirectory(dir);
            string marker = Path.Combine(dir, appId + ".last_seen_version");
            string last = File.Exists(marker) ? File.ReadAllText(marker).Trim() : "";
            if (string.Equals(last, currentVersion, StringComparison.OrdinalIgnoreCase)) return false;
            try { File.WriteAllText(marker, currentVersion); } catch { }
            return true;
        }

        private static bool IsNewer(string latest, string current)
        {
            Version vLatest, vCurrent;
            if (Version.TryParse(latest, out vLatest) && Version.TryParse(current, out vCurrent))
                return vLatest > vCurrent;
            return !string.Equals(latest, current, StringComparison.OrdinalIgnoreCase);
        }

        private static string ComputeSha256(string filePath)
        {
            using (var sha = SHA256.Create())
            using (var fs = File.OpenRead(filePath))
            {
                return BitConverter.ToString(sha.ComputeHash(fs)).Replace("-", "").ToLowerInvariant();
            }
        }
    }
}
