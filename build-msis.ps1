param(
    [string[]]$Only = @()
)

$ErrorActionPreference = 'Stop'
$env:PATH += ";$env:USERPROFILE\.dotnet\tools"

$root = $PSScriptRoot
$outDir = Join-Path $root 'installers'
$wxsDir = Join-Path $root 'wix-src'
$stageDir = Join-Path $root 'staging'

New-Item -ItemType Directory -Force -Path $outDir, $wxsDir, $stageDir | Out-Null

# Stage clean Glyde EQ (exclude nested 1.36 GB spacelight duplicate)
$eqStage = Join-Path $stageDir 'GlydeEQ'
if (Test-Path $eqStage) { Remove-Item $eqStage -Recurse -Force }
New-Item -ItemType Directory -Force -Path $eqStage | Out-Null
Copy-Item "$env:LOCALAPPDATA\Programs\GlassEQ\GlydeEQ.exe" $eqStage -Force
Copy-Item "$env:LOCALAPPDATA\Programs\GlassEQ\src" (Join-Path $eqStage 'src') -Recurse -Force
Copy-Item "$env:LOCALAPPDATA\Programs\GlassEQ\build.ps1" $eqStage -Force

# Stage clean Drop & Search (lightweight native apps)
$dropStage = Join-Path $stageDir 'Drop'
if (Test-Path $dropStage) { Remove-Item $dropStage -Recurse -Force }
New-Item -ItemType Directory -Force -Path $dropStage | Out-Null
Copy-Item "C:\Nimbus\apps\Drop.exe" $dropStage -Force

$searchStage = Join-Path $stageDir 'Search'
if (Test-Path $searchStage) { Remove-Item $searchStage -Recurse -Force }
New-Item -ItemType Directory -Force -Path $searchStage | Out-Null
Copy-Item "C:\Nimbus\apps\Search.exe" $searchStage -Force

# Deterministic GUID from string so upgrades stay stable
function Get-StableGuid([string]$seed) {
    $md5 = [System.Security.Cryptography.MD5]::Create()
    $bytes = $md5.ComputeHash([System.Text.Encoding]::UTF8.GetBytes("glyde-store:$seed"))
    return ([Guid]::new($bytes)).ToString('D').ToUpper()
}

function Escape-Xml([string]$s) {
    return [System.Security.SecurityElement]::Escape($s)
}

function Build-Msi {
    param(
        [string]$Id,
        [string]$Name,
        [string]$MsiName,
        [string]$Version,
        [string]$SourceDir,
        [string]$ExeName,
        [string]$ShortcutArgs = '',
        [string]$Description = '',
        [string]$Compression = 'medium',
        [switch]$SkipLargeCheck
    )

    if ($Only.Count -gt 0 -and $Only -notcontains $Id) { return }

    if (-not (Test-Path $SourceDir)) {
        Write-Warning "SKIP $Name : source not found at $SourceDir"
        return
    }
    $exePath = Join-Path $SourceDir $ExeName
    if (-not (Test-Path $exePath)) {
        Write-Warning "SKIP $Name : executable not found at $exePath"
        return
    }

    $upgradeCode = Get-StableGuid "$Id-upgrade"
    $scCompGuid  = Get-StableGuid "$Id-shortcuts"
    $destMsi     = Join-Path $outDir $MsiName
    $wxsFile     = Join-Path $wxsDir "$Id.wxs"

    $files = Get-ChildItem -Path $SourceDir -Recurse -File -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -notlike "Uninstall*.exe" -and $_.FullName -notlike "*\node_modules\.cache\*" }

    Write-Host "Building $MsiName ($($files.Count) files)..." -ForegroundColor Cyan

    # Build directory tree XML + component XML
    $dirMap = @{}
    $dirCounter = 0
    $fileCounter = 0
    $dirXmlChildren = @{}
    $compLines = [System.Collections.Generic.List[string]]::new()
    $mainExeFileId = ""

    function Ensure-DirId([string]$relDir) {
        if ([string]::IsNullOrEmpty($relDir) -or $relDir -eq '.') { return 'INSTALLFOLDER' }
        if ($dirMap.ContainsKey($relDir)) { return $dirMap[$relDir] }
        $parent = Split-Path $relDir -Parent
        $leaf = Split-Path $relDir -Leaf
        $parentId = Ensure-DirId $parent
        $script:dirCounter++
        $id = "Dir_$($script:dirCounter)"
        $dirMap[$relDir] = $id
        if (-not $dirXmlChildren.ContainsKey($parentId)) { $dirXmlChildren[$parentId] = [System.Collections.Generic.List[string]]::new() }
        $dirXmlChildren[$parentId].Add($relDir)
        return $id
    }

    $mainExeFull = (Resolve-Path $exePath).Path

    foreach ($f in $files) {
        $rel = $f.FullName.Substring($SourceDir.TrimEnd('\').Length + 1)
        $relDir = Split-Path $rel -Parent
        $dId = Ensure-DirId $relDir
        $fileCounter++
        $fId = "File_$fileCounter"
        $cId = "Comp_$fileCounter"
        $cGuid = Get-StableGuid "$Id-file-$rel"
        $keyPath = if ($f.FullName -eq $mainExeFull) { 'yes' } else { 'no' }
        if ($f.FullName -eq $mainExeFull) { $mainExeFileId = $fId }
        $escFull = Escape-Xml $f.FullName
        $escName = Escape-Xml $f.Name
        # Use HKCU registry keypath for non-main files inside perUser installs
        $compLines.Add("      <Component Id=`"$cId`" Guid=`"$cGuid`" Directory=`"$dId`">")
        $compLines.Add("        <File Id=`"$fId`" Name=`"$escName`" Source=`"$escFull`" KeyPath=`"no`" />")
        $compLines.Add("        <RegistryValue Root=`"HKCU`" Key=`"Software\GlydeSoftware\$Id\Files`" Name=`"$fId`" Type=`"integer`" Value=`"1`" KeyPath=`"yes`" />")
        $compLines.Add("      </Component>")
    }

    function Render-DirXml([string]$parentId, [int]$indent) {
        $pad = ' ' * $indent
        $sb = New-Object System.Text.StringBuilder
        if ($dirXmlChildren.ContainsKey($parentId)) {
            foreach ($childRel in $dirXmlChildren[$parentId]) {
                $childId = $dirMap[$childRel]
                $leaf = Escape-Xml (Split-Path $childRel -Leaf)
                if ($dirXmlChildren.ContainsKey($childId)) {
                    [void]$sb.AppendLine("$pad<Directory Id=`"$childId`" Name=`"$leaf`">")
                    [void]$sb.Append((Render-DirXml $childId ($indent + 2)))
                    [void]$sb.AppendLine("$pad</Directory>")
                } else {
                    [void]$sb.AppendLine("$pad<Directory Id=`"$childId`" Name=`"$leaf`" />")
                }
            }
        }
        return $sb.ToString()
    }

    $nestedDirs = Render-DirXml 'INSTALLFOLDER' 12
    $escNameAttr = Escape-Xml $Name
    $escDesc = Escape-Xml ($Description)
    $escArgs = if ($ShortcutArgs) { " Arguments=`"$(Escape-Xml $ShortcutArgs)`"" } else { '' }
    $escId = Escape-Xml $Id
    $licenseRtf = Escape-Xml (Join-Path $root 'wix-assets\privacy-and-terms.rtf')
    $isVbs = $ExeName.ToLower().EndsWith('.vbs')
    $launchTarget = if ($isVbs) {
        "FileKey=`"WindowsFolder`" ExeCommand=`"wscript.exe `"`"[#$mainExeFileId]`"`"`""
    } else {
        "ExeCommand=`"`""
    }

    $launchActionXml = if ($isVbs) {
        @"
    <CustomAction Id="LaunchApplication"
                  Directory="INSTALLFOLDER"
                  ExeCommand="wscript.exe &quot;[#$mainExeFileId]&quot;"
                  Return="asyncNoWait" />
"@
    } else {
        @"
    <CustomAction Id="LaunchApplication"
                  FileRef="$mainExeFileId"
                  ExeCommand=""
                  Return="asyncNoWait" />
"@
    }

    $wxs = @"
<Wix xmlns="http://wixtoolset.org/schemas/v4/wxs"
     xmlns:ui="http://wixtoolset.org/schemas/v4/wxs/ui">
  <Package Name="$escNameAttr"
           Manufacturer="Glyde Software"
           Version="$Version"
           UpgradeCode="$upgradeCode"
           Scope="perUser"
           InstallerVersion="500"
           Compressed="yes">
    <SummaryInformation Description="$escDesc" Manufacturer="Glyde Software" />
    <MajorUpgrade DowngradeErrorMessage="Looks like you already got a newer version of $escNameAttr!" />
    <MediaTemplate EmbedCab="yes" CompressionLevel="$Compression" />

    <Property Id="ALREADY_INSTALLED">
      <RegistrySearch Id="FindExistingInstall" Root="HKCU" Key="Software\GlydeSoftware\$escId" Name="installed" Type="raw" />
    </Property>

    <Property Id="WIXUI_EXITDIALOGOPTIONALCHECKBOXTEXT" Value="Launch $escNameAttr now" />
    <Property Id="WIXUI_EXITDIALOGOPTIONALCHECKBOX" Value="1" />
    <Property Id="WIXUI_EXITDIALOGOPTIONALTEXT" Value="Thank you for using $escNameAttr! 100% free, local-first &amp; safe. Privacy Policy: https://gliderboi.github.io/privacy.html" />
    <WixVariable Id="WixUILicenseRtf" Value="$licenseRtf" />

    <ui:WixUI Id="WixUI_InstallDir" InstallDirectory="INSTALLFOLDER" />
    <UI>
      <Publish Dialog="ExitDialog" Control="Finish" Event="DoAction" Value="LaunchApplication" Condition="WIXUI_EXITDIALOGOPTIONALCHECKBOX = 1 and NOT Installed" />
    </UI>

$launchActionXml

    <StandardDirectory Id="LocalAppDataFolder">
      <Directory Id="ProgramsFolder" Name="Programs">
        <Directory Id="INSTALLFOLDER" Name="$escNameAttr">
$nestedDirs
        </Directory>
      </Directory>
    </StandardDirectory>

    <StandardDirectory Id="ProgramMenuFolder">
      <Directory Id="AppMenuFolder" Name="$escNameAttr" />
    </StandardDirectory>

    <StandardDirectory Id="DesktopFolder" />

    <ComponentGroup Id="AppFiles">
$($compLines -join "`r`n")
      <Component Id="AppShortcuts" Guid="$scCompGuid" Directory="INSTALLFOLDER">
        <Shortcut Id="StartMenuShortcut"
                  Directory="AppMenuFolder"
                  Name="$escNameAttr"
                  Description="$escDesc"
                  Target="[#$mainExeFileId]"$escArgs
                  WorkingDirectory="INSTALLFOLDER" />
        <Shortcut Id="DesktopShortcut"
                  Directory="DesktopFolder"
                  Name="$escNameAttr"
                  Description="$escDesc"
                  Target="[#$mainExeFileId]"$escArgs
                  WorkingDirectory="INSTALLFOLDER" />
        <RemoveFolder Id="RemoveAppMenuFolder" Directory="AppMenuFolder" On="uninstall" />
        <RegistryValue Root="HKCU" Key="Software\GlydeSoftware\$escId" Name="installed" Type="integer" Value="1" KeyPath="yes" />
      </Component>
    </ComponentGroup>

    <Feature Id="MainFeature" Title="$escNameAttr" Level="1">
      <ComponentGroupRef Id="AppFiles" />
    </Feature>
  </Package>
</Wix>
"@

    Set-Content -Path $wxsFile -Value $wxs -Encoding UTF8
    wix build $wxsFile -ext WixToolset.UI.wixext/5.0.2 -o $destMsi -arch x64
    if ($LASTEXITCODE -ne 0) {
        Write-Warning "FAILED building $MsiName (exit $LASTEXITCODE)"
    } else {
        $mb = [math]::Round((Get-Item $destMsi).Length / 1MB, 2)
        Write-Host "SUCCESS: $MsiName ($mb MB)" -ForegroundColor Green
    }
}

# Build fast native / small apps first
Build-Msi -Id "GlydeEQ"      -Name "Glyde EQ"        -MsiName "GlydeEQ-Setup.msi"        -Version "1.0.0" -SourceDir $eqStage                                     -ExeName "GlydeEQ.exe"     -Description "Native Windows 11 system-wide equalizer and spatial audio engine" -Compression "high"
Build-Msi -Id "OfficeApps"   -Name "Office Apps"     -MsiName "OfficeApps-Setup.msi"     -Version "1.0.0" -SourceDir "$env:LOCALAPPDATA\Programs\Office Apps"    -ExeName "Office Apps.exe" -Description "Write, Cells and Slides — fast native office suite for Windows" -Compression "high"
Build-Msi -Id "Rockerz"      -Name "Rockerz"         -MsiName "Rockerz-Setup.msi"        -Version "1.0.0" -SourceDir "$env:LOCALAPPDATA\Programs\Rockerz"        -ExeName "Rockerz.exe"     -Description "Minimalist audio companion and control center for Windows" -Compression "high"
Build-Msi -Id "Drop"         -Name "Drop"            -MsiName "Drop-Setup.msi"           -Version "1.0.0" -SourceDir $dropStage                                   -ExeName "Drop.exe"        -Description "Instant local Wi-Fi file drop between PC and Android" -Compression "high"
Build-Msi -Id "Search"       -Name "Search"          -MsiName "Search-Setup.msi"         -Version "1.0.0" -SourceDir $searchStage                                 -ExeName "Search.exe"      -Description "Spotlight-fast launcher and instant file search for Windows" -Compression "high"
Build-Msi -Id "Safari"       -Name "Safari"          -MsiName "Safari-Setup.msi"         -Version "1.1.0" -SourceDir (Join-Path $stageDir 'Safari')             -ExeName "Safari.exe"      -Description "Clean, fast WebView2 browser inspired by macOS Safari" -Compression "medium"

# Build larger Electron / .NET / Python apps
Build-Msi -Id "DeXBridgePro" -Name "DeX Bridge Pro"  -MsiName "DeXBridgePro-Setup.msi"   -Version "1.0.0" -SourceDir "$env:LOCALAPPDATA\Programs\DeX Bridge Pro" -ExeName "DexBridgePro.exe" -Description "Seamless Android desktop bridge for Windows 11" -Compression "low"
Build-Msi -Id "PaperDesk"    -Name "PaperDesk"       -MsiName "PaperDesk-Setup.msi"      -Version "1.0.0" -SourceDir "$env:LOCALAPPDATA\Programs\PaperDesk"      -ExeName "PaperDesk.exe"    -Description "Drag, drop, print with guided manual duplex and booklet mode" -Compression "low"
Build-Msi -Id "GlydeReader"  -Name "Glyde Reader"    -MsiName "GlydeReader-Setup.msi"    -Version "1.6.0" -SourceDir (Join-Path $stageDir 'GlydeReaderBuild\win-unpacked') -ExeName "Glyde Reader.exe" -Description "A liquid-glass PDF reader for Windows with split view and tabs" -Compression "low"
Build-Msi -Id "GlydeAI"      -Name "Glyde AI"        -MsiName "GlydeAI-Setup.msi"        -Version "1.1.0" -SourceDir "D:\PROject AI\dist\Glyde"                 -ExeName "Glyde.exe"        -Description "Your Windows PC, by conversation. Trigger with Alt + Space" -Compression "low"
Build-Msi -Id "WindowsPlayTool" -Name "Windows PlayTool" -MsiName "WindowsPlayTool-Setup.msi" -Version "1.0.0" -SourceDir "C:\Nimbus" -ExeName "Start Windows Playtool.vbs" -Description "Search, Space-to-preview, Drop and Unfold Blur for Windows 11" -Compression "low"
Build-Msi -Id "Spacelight"   -Name "Spacelight"      -MsiName "Spacelight-Setup.msi"     -Version "1.0.0" -SourceDir "$env:LOCALAPPDATA\Programs\Spacelight"     -ExeName "Spacelight.exe"   -Description "Immersive spatial media theater and launcher for Windows" -Compression "low"
