<#
.SYNOPSIS
  Downloads the latest Gmail // system24 release into your home folder on Windows.
.DESCRIPTION
  irm https://raw.githubusercontent.com/ShadowGrey000/Gmail-system24-Theme-For-Browser/main/install.ps1 | iex

  Browsers only let you add an unpacked extension by hand, so the first time it shows the clicks that are left.
  Running it again updates the files. Your settings are kept.
.PARAMETER Yes
  No logo or colors.
.PARAMETER Uninstall
  Remove the folder.
#>
[CmdletBinding()]
param([switch]$Yes, [switch]$Uninstall)
# A child scope, so running this through iex leaves the caller's session as it was.
& {
    $ErrorActionPreference = 'Stop'
    $ProgressPreference = 'SilentlyContinue'
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    $repo = 'ShadowGrey000/Gmail-system24-Theme-For-Browser'
    $releases = "https://github.com/$repo/releases"
    # Whether each release file has a .sha256 file beside it.
    $hashFiles = $true
    $extension = @{
        names = @('Gmail // system24')
        title = 'Gmail // system24'
        short = 'Extension'
        folder = 'Gmail-system24'
        root = 'Gmail-system24'
        manifest = 'manifest.json'
        asset = 'Gmail-system24-{version}.zip'
        load = @(@{ path = '' })
        refresh = 'Refresh Gmail.'
    }
    $accentColor = '236;104;94'; $selectedColor = '84;43;41'
    $shades = '245;172;166', '241;142;134', '238;116;107', '217;96;86', '179;79;71', '137;60;55'
    $logo = @(
        ' ######7 ###7   ###7 #####7 ##7##7'
        '##F====J ####7 ####|##F==##7##|##|'
        '##|  ###7##F####F##|#######|##|##|'
        '##|   ##|##|L##FJ##|##F==##|##|##|'
        'L######FJ##| L=J ##|##|  ##|##|#######7'
        ' L=====J L=J     L=JL=J  L=JL=JL======J'
    )
    # The logo and colors need a real console. Anything else, and -Yes, gets plain lines.
    $fancy = !$Yes -and !$env:NO_COLOR -and $Host.Name -eq 'ConsoleHost' -and $Host.UI.SupportsVirtualTerminal -and
        ![Console]::IsInputRedirected -and ![Console]::IsOutputRedirected -and [Console]::WindowWidth -ge 60
    # This file stays ASCII: Windows PowerShell misreads other characters in a script without a BOM.
    # The glyphs are ones Consolas has, for the classic console window.
    $esc = [string][char]27
    $dot = [char]0x25CF; $ring = [char]0x25CB; $arrow = [char]0x25BA
    $down = [char]0x2502; $across = [char]0x2500; $fork = [char]0x251C; $corner = [char]0x2514
    $full = [string][char]0x2588; $empty = [string][char]0x2591
    $ui = @{ open = $false }

    function Format-Color($text, $color) {
        $code = switch ($color) {
            'accent' { "38;2;$accentColor" }
            'dim' { '38;2;128;134;139' }
            'yellow' { '38;2;235;190;110' }
            'bold' { '1' }
            'selected' { "48;2;$selectedColor;38;2;245;248;250" }
            default { "38;2;$color" }
        }
        "$esc[${code}m$text$esc[0m"
    }
    # An open line is one in progress. The next line replaces it.
    function Write-Line($text, [switch]$Open) {
        $start = if ($ui.open) { "`r$esc[K" } else { '' }
        $ui.open = [bool]$Open
        Write-Host "$start$text" -NoNewline:$Open
    }
    function Write-Gap { if (!$ui.open) { Write-Line "  $(Format-Color $down accent)" } }
    function Split-Text([string]$text, [int]$width) {
        $line = ''
        foreach ($word in $text -split ' ') {
            if ($line -and $line.Length + 1 + $word.Length -gt $width) { $line; $line = $word }
            elseif ($line) { $line += " $word" }
            else { $line = $word }
        }
        $line
    }
    function Write-Title($text) {
        Write-Host ''
        if (!$fancy) { Write-Host $text -ForegroundColor Green; return }
        if ([Console]::WindowWidth -ge 78) {
            # Letters stand for the corners and lines of the box drawing font.
            $glyphs = @{ '#' = 0x2588; '=' = 0x2550; '|' = 0x2551; 'F' = 0x2554; '7' = 0x2557; 'L' = 0x255A; 'J' = 0x255D; ' ' = 0x20 }
            for ($i = 0; $i -lt $logo.Count; $i++) {
                $row = -join ($logo[$i].ToCharArray() | ForEach-Object { [char]$glyphs["$_"] })
                Write-Host "  $(Format-Color $row $shades[$i % $shades.Count])"
            }
            Write-Host ''
        }
        Write-Line "  $(Format-Color $dot accent)  $(Format-Color $text bold)"
    }
    function Write-Step($label, $detail) {
        if (!$fancy) { Write-Host "  ${label}: $detail"; return }
        Write-Gap
        # The download bar is colored already and fits.
        $lines = @(if ("$detail".Contains($esc)) { "$detail" } else { Split-Text "$detail" ([Console]::WindowWidth - 24) })
        Write-Line "  $(Format-Color "$fork$across$dot" accent)  $($label.PadRight(16))$(Format-Color $lines[0] dim)"
        foreach ($line in $lines | Select-Object -Skip 1) { Write-Line "  $(Format-Color $down accent)$(' ' * 20)$(Format-Color $line dim)" }
    }
    function Start-Step($label, $detail) {
        if (!$fancy) { return }
        Write-Gap
        Write-Line "  $(Format-Color "$fork$across" accent)$(Format-Color $ring dim)  $($label.PadRight(16))$(Format-Color $detail dim)" -Open
    }
    function Write-Note($text) {
        if (!$fancy) { Write-Host "  $text" -ForegroundColor Yellow; return }
        Write-Gap
        $mark = Format-Color '!' yellow
        foreach ($line in Split-Text $text ([Console]::WindowWidth - 9)) {
            Write-Line "  $(Format-Color $down accent) $mark  $(Format-Color $line yellow)"
            $mark = ' '
        }
    }
    function Write-End($text, [string[]]$next, $color = 'accent') {
        if ($fancy) {
            Write-Gap
            Write-Line "  $(Format-Color "$corner$across$arrow" accent)  $(Format-Color $text $color)"
        } else {
            Write-Host "  $text" -ForegroundColor $(if ($color -eq 'accent') { 'Green' } else { 'Yellow' })
        }
        for ($i = 0; $i -lt $next.Count; $i++) {
            if (!$fancy) { Write-Host "  $($i + 1). $($next[$i])"; continue }
            $lead = "$($i + 1)."
            foreach ($line in Split-Text $next[$i] ([Console]::WindowWidth - 12)) { Write-Host "       $lead $line"; $lead = '  ' }
        }
        Write-Host ''
    }

    # The latest release redirects to its tag. A tag such as v1.2.0-r1 holds version 1.2.0.
    function Get-Latest {
        Start-Step 'Release' 'looking for the latest one'
        $response = [Net.WebRequest]::Create("$releases/latest").GetResponse()
        $tag = $response.ResponseUri.Segments[-1]
        $response.Close()
        if ($tag -notmatch '^v(\d+(\.\d+)+)(-r\d+)?$') { throw "No release found at $releases." }
        $tag
        $Matches[1]
    }
    function Get-Expected($name) {
        if ($hashFiles) {
            Invoke-WebRequest -UseBasicParsing -Uri "$releases/download/$tag/$name.sha256" -OutFile (Join-Path $work 'expected.txt')
            return ([IO.File]::ReadAllText((Join-Path $work 'expected.txt')) -split '\s')[0]
        }
        # GitHub keeps a hash of every file it serves.
        $data = Invoke-RestMethod -UseBasicParsing "https://api.github.com/repos/$repo/releases/tags/$tag"
        ("$(($data.assets | Where-Object { $_.name -eq $name }).digest)" -replace '^sha256:')
    }
    function Save-Release($name, $file) {
        Start-Step 'Download' 'connecting'
        $response = [Net.WebRequest]::Create("$releases/download/$tag/$name").GetResponse()
        try {
            $total = $response.ContentLength
            $in = $response.GetResponseStream()
            $out = [IO.File]::Create($file)
            try {
                $buffer = New-Object byte[] 262144
                $got = 0
                $clock = [Diagnostics.Stopwatch]::StartNew()
                $shown = -100
                do {
                    $read = $in.Read($buffer, 0, $buffer.Length)
                    $out.Write($buffer, 0, $read)
                    $got += $read
                    if (!$read -or $clock.ElapsedMilliseconds - $shown -ge 80) {
                        $shown = $clock.ElapsedMilliseconds
                        $size = if ($got -lt 1MB) { '{0:N0} KB' -f ($got / 1KB) } else { '{0:N1} MB' -f ($got / 1MB) }
                        if ($fancy -and $total -gt 0) {
                            $cells = [int][Math]::Floor(20 * $got / $total)
                            $size = "$(Format-Color ($full * $cells) accent)$(Format-Color ($empty * (20 - $cells)) dim) $('{0,3}' -f [int][Math]::Floor(100 * $got / $total))%  $size"
                        }
                        Start-Step 'Download' $size
                    }
                } while ($read)
            } finally { $out.Dispose() }
        } finally { $response.Dispose() }
        Write-Step 'Download' $size
        if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne (Get-Expected $name)) { throw 'The download does not match its checksum. Run this again.' }
        Write-Step 'Checksum' 'verified'
    }
    # Expand-Archive draws a progress banner over the logo in Windows PowerShell.
    function Expand-Release($zip, $to) {
        Start-Step 'Files' 'unpacking'
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        [IO.Compression.ZipFile]::ExtractToDirectory($zip, $to)
    }

    function Get-ExtensionVersion($path) {
        $manifest = Join-Path $path $extension.manifest
        if (!(Test-Path -LiteralPath $manifest)) { return }
        $data = [IO.File]::ReadAllText($manifest) | ConvertFrom-Json
        if ($extension.names -contains $data.name) { $data.version }
    }
    function Get-ExtensionFolder {
        $folder = Join-Path $env:USERPROFILE $extension.folder
        # Moving the folder of an older name would make it a new extension without its settings.
        $legacy = if ($extension.legacy) { Join-Path $env:USERPROFILE $extension.legacy }
        if ($legacy -and !(Test-Path -LiteralPath $folder) -and (Get-ExtensionVersion $legacy)) { $folder = $legacy }
        if ((Test-Path -LiteralPath $folder) -and
            (!(Get-ExtensionVersion $folder) -or (Test-Path -LiteralPath (Join-Path $folder '.git')) -or (Get-Item -LiteralPath $folder -Force).LinkType)) {
            throw "$folder was not made by this installer, so it was left alone. Move or rename it, then run this again."
        }
        $folder
    }
    function Install-Extension {
        $folder = Get-ExtensionFolder
        $current = Get-ExtensionVersion $folder
        # Next to the folder, so the finished copy can be moved into place in one step.
        $work = "$folder.new-$([guid]::NewGuid().ToString('N').Substring(0, 8))"
        New-Item -ItemType Directory -Path $work | Out-Null
        try {
            $zip = Join-Path $work 'release.zip'
            Save-Release ($extension.asset -replace '\{tag\}', $tag -replace '\{version\}', $version) $zip
            $files = Join-Path $work 'files'
            Expand-Release $zip $files
            $new = if ($extension.root) { Join-Path $files $extension.root } else { $files }
            if ((Get-ExtensionVersion $new) -ne $version) { throw 'The download is not complete. Run this again.' }
            # The browser theme can be recolored from the new tab page, so an update keeps it.
            $theme = Join-Path $folder 'theme'
            if ($extension.keepTheme -and (Test-Path -LiteralPath (Join-Path $theme 'manifest.json'))) {
                Remove-Item -LiteralPath (Join-Path $new 'theme') -Recurse -Force
                Copy-Item -LiteralPath $theme -Destination $new -Recurse
            }
            $old = Join-Path $work 'old'
            if ($current) {
                try { Move-Item -LiteralPath $folder -Destination $old }
                catch { throw "$folder is in use, so nothing was changed. Close windows and terminals that are open in it, then run this again." }
            }
            try { Move-Item -LiteralPath $new -Destination $folder }
            catch { if ($current) { Move-Item -LiteralPath $old -Destination $folder }; throw }
        } finally {
            Remove-Item -LiteralPath $work -Recurse -Force -ErrorAction SilentlyContinue
        }
        Write-Step 'Files' $folder
        if ($current) {
            Write-End "$($extension.title) $version is ready. It was $current." @("Open chrome://extensions and click the reload icon on its card.", $extension.refresh)
            return
        }
        $next = @('Open chrome://extensions (or edge://extensions) and turn on Developer mode.')
        foreach ($load in $extension.load) {
            $next += "Click Load unpacked and select $(if ($load.path) { Join-Path $folder $load.path } else { $folder })$($load.note)"
        }
        $next += $extension.refresh
        $next += 'Keep the folder: the browser loads the extension from it. Run the same command again to update.'
        Write-End "$($extension.title) $version is ready to add to your browser" $next
    }
    function Uninstall-Extension {
        $folder = Get-ExtensionFolder
        if (!(Test-Path -LiteralPath $folder)) { Write-Step $extension.short "not installed in $folder"; return }
        Remove-Item -LiteralPath $folder -Recurse -Force
        Write-Step 'Removed' $folder
        Write-Note "Now open chrome://extensions and click Remove on the $($extension.names[0]) card. $($extension.refresh)"
    }


    try {
        if ($Uninstall) {
            Write-Title 'Removing Gmail // system24'
            Uninstall-Extension
            Write-End 'Done.'
            return
        }
        Write-Title 'Gmail // system24 setup'
        $tag, $version = Get-Latest
        Write-Step 'Release' $tag
        Install-Extension
    } finally {
        # An error left a line in progress.
        if ($ui.open) { Write-Host '' }
    }
}
