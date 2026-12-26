<#
.SYNOPSIS
  Downloads the latest Gmail // system24 release into your home folder on Windows.
.DESCRIPTION
  irm https://raw.githubusercontent.com/ShadowGrey000/Gmail-system24-Theme-For-Browser/main/install.ps1 | iex

  Browsers only let you add an unpacked extension by hand, so the first time it shows the clicks that are left.
  Running it again updates the files. Your settings are kept.
.PARAMETER Uninstall
  Remove the folder.
#>
[CmdletBinding()]
param([switch]$Uninstall)
# A child scope, so running this through iex leaves the caller's session as it was.
& {
    $ErrorActionPreference = 'Stop'
    $ProgressPreference = 'SilentlyContinue'
    $releases = 'https://github.com/ShadowGrey000/Gmail-system24-Theme-For-Browser/releases'
    $folder = Join-Path $env:USERPROFILE 'Gmail-system24'
    function Get-Version($path) {
        $manifest = Join-Path $path 'manifest.json'
        if (!(Test-Path -LiteralPath $manifest)) { return }
        $data = [IO.File]::ReadAllText($manifest) | ConvertFrom-Json
        if ($data.name -eq 'Gmail // system24') { $data.version }
    }

    $exists = Test-Path -LiteralPath $folder
    $current = Get-Version $folder
    if ($exists -and (!$current -or (Test-Path -LiteralPath (Join-Path $folder '.git')) -or (Get-Item -LiteralPath $folder -Force).LinkType)) {
        throw "$folder was not made by this installer, so it was left alone. Move or rename it, then run this again."
    }
    if ($Uninstall) {
        if (!$exists) { Write-Host "Not installed in $folder."; return }
        Remove-Item -LiteralPath $folder -Recurse -Force
        Write-Host "Removed $folder." -ForegroundColor Green
        Write-Host 'Now open chrome://extensions, click Remove on the Gmail // system24 card, and refresh Gmail.'
        return
    }

    # The latest release redirects to its tag.
    $response = [Net.WebRequest]::Create("$releases/latest").GetResponse()
    $tag = $response.ResponseUri.Segments[-1]
    $response.Close()
    if ($tag -notmatch '^v\d+(\.\d+)+$') { throw "No release found at $releases." }
    $version = $tag.Substring(1)

    # Next to the folder, so the finished copy can be moved into place in one step.
    $work = "$folder.new-$([guid]::NewGuid().ToString('N').Substring(0, 8))"
    New-Item -ItemType Directory -Path $work | Out-Null
    try {
        $zip = Join-Path $work 'release.zip'
        $url = "$releases/download/$tag/Gmail-system24-$version.zip"
        Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $zip
        Invoke-WebRequest -UseBasicParsing -Uri "$url.sha256" -OutFile "$zip.sha256"
        $expected = ([IO.File]::ReadAllText("$zip.sha256") -split '\s')[0]
        if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $expected) { throw 'The download does not match its checksum. Run this again.' }
        Expand-Archive -LiteralPath $zip -DestinationPath $work
        $new = Join-Path $work 'Gmail-system24'
        if ((Get-Version $new) -ne $version) { throw 'The download is not complete. Run this again.' }
        $old = Join-Path $work 'old'
        if ($exists) {
            try { Move-Item -LiteralPath $folder -Destination $old }
            catch { throw "$folder is in use, so nothing was changed. Close windows and terminals that are open in it, then run this again." }
        }
        try { Move-Item -LiteralPath $new -Destination $folder }
        catch { if ($exists) { Move-Item -LiteralPath $old -Destination $folder }; throw }
    } finally {
        Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
    }

    Write-Host "Gmail // system24 $version is in $folder" -ForegroundColor Green
    if ($current) {
        Write-Host "It was $current. Open chrome://extensions, click the reload icon on its card, and refresh Gmail."
    } else {
        Write-Host @"
Add it to your browser once:
  1. Open chrome://extensions (or edge://extensions) and turn on Developer mode.
  2. Click Load unpacked and select $folder
  3. Refresh Gmail.
Keep the folder: the browser loads the extension from it. Run the same command again to update.
"@
    }
}
