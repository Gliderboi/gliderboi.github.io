param(
    [string]$ReleaseBaseUrl = "https://github.com/Gliderboi/gliderboi.github.io/releases/latest/download"
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$instDir = Join-Path $root 'installers'
$outFile = Join-Path $PSScriptRoot 'manifest.json'

# Single source of truth for app IDs, names, versions, and MSI filenames
$catalog = @(
    @{ id = 'dex-bridge';       name = 'DeX Bridge Pro';   version = '1.0.0'; file = 'DeXBridgePro-Setup.msi';    notes = 'Initial standalone MSI release.' }
    @{ id = 'glyde-reader';     name = 'Glyde Reader';     version = '1.6.0'; file = 'GlydeReader-Setup.msi';     notes = 'Rebranded from Glass Reader to Glyde Reader.' }
    @{ id = 'glyde-eq';         name = 'Glyde EQ';         version = '1.0.0'; file = 'GlydeEQ-Setup.msi';         notes = 'Rebranded from GlassEQ to Glyde EQ.' }
    @{ id = 'office-apps';      name = 'Office Apps';      version = '1.0.0'; file = 'OfficeApps-Setup.msi';      notes = 'Write, Cells, and Slides native suite.' }
    @{ id = 'paperdesk';        name = 'PaperDesk';        version = '1.0.0'; file = 'PaperDesk-Setup.msi';       notes = 'Guided manual duplex and booklet printing.' }
    @{ id = 'rockerz';          name = 'Rockerz';          version = '1.0.0'; file = 'Rockerz-Setup.msi';         notes = 'Audio companion and sound profile control.' }
    @{ id = 'spacelight';       name = 'Spacelight';       version = '1.0.0'; file = 'Spacelight-Setup.msi';      notes = 'Spatial media theater release.' }
    @{ id = 'safari';           name = 'Safari';           version = '1.0.0'; file = 'Safari-Setup.msi';          notes = '.NET 10 WebView2 browser release.' }
    @{ id = 'windows-playtool'; name = 'Windows PlayTool'; version = '1.0.0'; file = 'WindowsPlayTool-Setup.msi'; notes = 'Search, Space-to-preview, Drop, and Unfold Blur.' }
    @{ id = 'glyde-ai';         name = 'Glyde AI';         version = '1.0.0'; file = 'GlydeAI-Setup.msi';         notes = 'Conversational Windows assistant (Alt + Space).' }
    @{ id = 'drop';             name = 'Drop';             version = '1.0.0'; file = 'Drop-Setup.msi';            notes = 'Direct local Wi-Fi file drop.' }
    @{ id = 'search';           name = 'Search';           version = '1.0.0'; file = 'Search-Setup.msi';          notes = 'Spotlight-fast launcher (Ctrl + Space).' }
)

$apps = [ordered]@{}
foreach ($item in $catalog) {
    $msiPath = Join-Path $instDir $item.file
    if (-not (Test-Path $msiPath)) {
        Write-Warning "Missing MSI: $msiPath"
        continue
    }
    $fi = Get-Item $msiPath
    $hash = (Get-FileHash -Path $msiPath -Algorithm SHA256).Hash.ToLower()
    $apps[$item.id] = [ordered]@{
        name        = $item.name
        version     = $item.version
        file        = $item.file
        url         = "$($ReleaseBaseUrl.TrimEnd('/'))/$($item.file)"
        sizeBytes   = $fi.Length
        sha256      = $hash
        notes       = $item.notes
    }
    Write-Host "[OK] $($item.file) -> $($hash.Substring(0, 12))... ($([math]::Round($fi.Length/1MB, 2)) MB)"
}

$manifest = [ordered]@{
    schemaVersion = 1
    generatedAt   = (Get-Date).ToUniversalTime().ToString('o')
    releaseBase   = $ReleaseBaseUrl
    apps          = $apps
}

$json = $manifest | ConvertTo-Json -Depth 5
[System.IO.File]::WriteAllText($outFile, $json, [System.Text.UTF8Encoding]::new($false))
Write-Host "`nWrote $outFile ($($apps.Count) apps)" -ForegroundColor Green
