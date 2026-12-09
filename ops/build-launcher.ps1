param([string]$Python = 'python')

$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$build = Join-Path $project ('dist-launcher/' + [guid]::NewGuid().ToString('N'))
$dist = Join-Path $build 'output'
$null = New-Item -ItemType Directory -Path $build -Force
$icon = Join-Path $PSScriptRoot 'nexa-launcher.ico'
$source = Join-Path $PSScriptRoot 'status_ui.py'

$check = 'import platform, struct, sys, tkinter; sys.exit(0 if platform.system() == "Windows" and struct.calcsize("P") == 8 and sys.version_info[:2] == (3, 12) else 1)'
& $Python -c $check
if ($LASTEXITCODE -ne 0) { throw 'Use Windows Python 3.12 x64 with Tcl/Tk.' }

$launcherArgs = @(
    '-m', 'PyInstaller', '--windowed', '--onedir', '--contents-directory', 'NexaLauncherRuntime',
    '--noupx', '--name', 'NexaPilot-Launcher', '--icon', $icon, '--add-data', ($icon + ':.'),
    '--distpath', $dist, '--workpath', (Join-Path $build 'work'), '--specpath', $build, $source
)
& $Python @launcherArgs
if ($LASTEXITCODE -ne 0) { throw 'Launcher build failed. Install PyInstaller 6.22.3 in the selected Python environment.' }

$licensePaths = & $Python -c 'import pathlib, sys; from importlib.metadata import distribution; d=distribution("pyinstaller"); print(pathlib.Path(sys.base_prefix)/"LICENSE.txt"); print(d.locate_file(next(p for p in d.files if p.name=="COPYING.txt")))'
if ($LASTEXITCODE -ne 0 -or @($licensePaths).Count -ne 2) { throw 'Could not locate launcher license files.' }
$licenses = "Python and Tcl/Tk" + [Environment]::NewLine + [IO.File]::ReadAllText($licensePaths[0]) +
    [Environment]::NewLine + "PyInstaller bootloader" + [Environment]::NewLine + [IO.File]::ReadAllText($licensePaths[1])
$release = Join-Path $dist 'NexaPilot-Launcher'
Copy-Item -LiteralPath (Join-Path $release 'NexaPilot-Launcher.exe') -Destination $PSScriptRoot -Force
Copy-Item -LiteralPath (Join-Path $release 'NexaLauncherRuntime') -Destination $PSScriptRoot -Recurse -Force
[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'NexaPilot-Launcher-Licenses.txt'), $licenses, [Text.UTF8Encoding]::new($false))
