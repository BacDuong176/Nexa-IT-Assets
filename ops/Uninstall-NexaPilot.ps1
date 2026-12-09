#Requires -Version 5.1
#Requires -RunAsAdministrator
[CmdletBinding(SupportsShouldProcess)]
param()

$ErrorActionPreference = 'Stop'
$serviceName = 'NexaPilot'
$install = [IO.Path]::GetFullPath((Join-Path $env:ProgramFiles 'NexaPilot'))
$data = Join-Path $env:ProgramData 'NexaPilot'
$serviceExe = Join-Path $install 'NexaService.exe'
$sc = Join-Path $env:SystemRoot 'System32\sc.exe'
$shortcutPath = Join-Path ([Environment]::GetFolderPath('CommonPrograms')) 'NexaPilot - Trang thai.lnk'

function Assert-InstallDirectory {
    if (-not (Test-Path -LiteralPath $install)) { return }
    $root = Get-Item -LiteralPath $install -Force
    if (!$root.PSIsContainer -or $root.FullName -ne $install -or
        ($root.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
        throw 'Không thể xác minh thư mục chương trình NexaPilot.'
    }
    $prefix = $install.TrimEnd('\') + '\'
    $directories = [Collections.Generic.Stack[string]]::new()
    $directories.Push($install)
    while ($directories.Count -gt 0) {
        foreach ($item in Get-ChildItem -LiteralPath ($directories.Pop()) -Force) {
            if (!$item.FullName.StartsWith($prefix, [StringComparison]::OrdinalIgnoreCase) -or
                ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                throw "Thư mục chương trình có liên kết hoặc mục không an toàn: $($item.FullName)"
            }
            if ($item.PSIsContainer) { $directories.Push($item.FullName) }
        }
    }
    $definitionPath = Join-Path $install 'NexaService.xml'
    if (!(Test-Path -LiteralPath $definitionPath -PathType Leaf)) {
        throw 'Không tìm thấy cấu hình NexaService.xml để xác minh thư mục đang gỡ.'
    }
    [xml]$definition = Get-Content -Raw -LiteralPath $definitionPath
    if ($definition.service.id -ne $serviceName) { throw 'Cấu hình dịch vụ không khớp NexaPilot.' }
}

function Assert-ServiceExecutable {
    $registryPath = 'HKLM:\SYSTEM\CurrentControlSet\Services\' + $serviceName
    $registration = Get-ItemProperty -LiteralPath $registryPath -Name ImagePath
    $imagePath = [Environment]::ExpandEnvironmentVariables([string]$registration.ImagePath).Trim()
    $match = [regex]::Match($imagePath, '^(?:"(?<path>[^"]+)"|(?<path>.+?\.exe))(?=\s|$)', 'IgnoreCase')
    if (!$match.Success -or [IO.Path]::GetFullPath($match.Groups['path'].Value) -ne $serviceExe) {
        throw 'Dịch vụ mang tên NexaPilot không trỏ tới trình chạy của bộ cài NexaPilot.'
    }
}

Assert-InstallDirectory
$service = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
if ($service) {
    try { Assert-ServiceExecutable } catch { $service.Dispose(); throw }
}

if (!$PSCmdlet.ShouldProcess($serviceName, 'Dừng dịch vụ, xóa đăng ký tự khởi động, gỡ tệp chương trình và quy tắc tường lửa Nexa')) {
    if ($service) { $service.Dispose() }
    return
}

if ($service) {
    try {
        if ($service.Status -notin @('Stopped','StopPending')) { Stop-Service -InputObject $service -NoWait }
        $service.WaitForStatus('Stopped', [TimeSpan]::FromSeconds(30))
    } finally { $service.Dispose() }

    & $sc delete $serviceName
    if ($LASTEXITCODE -ne 0) { throw 'Windows chưa xóa được đăng ký dịch vụ NexaPilot.' }
    for ($attempt = 0; $attempt -lt 20; $attempt++) {
        $remaining = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
        if (!$remaining) { break }
        $remaining.Dispose()
        Start-Sleep -Milliseconds 500
    }
    if ($remaining) {
        throw 'Windows đang chờ xóa dịch vụ. Đóng cửa sổ Services hoặc GUI NexaPilot, rồi chạy lại tệp này.'
    }
}

if (Test-Path -LiteralPath $shortcutPath -PathType Leaf) {
    $removeShortcut = $false
    try {
        $shell = New-Object -ComObject WScript.Shell
        $shortcut = $shell.CreateShortcut($shortcutPath)
        $statusScript = Join-Path $install 'Status-NexaPilot.ps1'
        $removeShortcut = $shortcut.TargetPath -eq (Join-Path $install 'NexaPilot-Launcher.exe') -or
            $shortcut.Arguments.IndexOf(('"' + $statusScript + '"'), [StringComparison]::OrdinalIgnoreCase) -ge 0
    } catch { Write-Warning 'Không đọc được lối tắt Trạng thái NexaPilot trong Start Menu.' }
    if ($removeShortcut) { Remove-Item -LiteralPath $shortcutPath -Force }
}

if (Test-Path -LiteralPath $install) {
    Assert-InstallDirectory
    Remove-Item -LiteralPath $install -Recurse -Force
}
$directLanRule = Get-NetFirewallRule -Name 'NexaPilot-Direct-LAN' -ErrorAction SilentlyContinue
if ($directLanRule) { $directLanRule | Remove-NetFirewallRule }

Write-Host 'Đã gỡ chương trình và đăng ký tự khởi động của NexaPilot.'
Write-Host "Dữ liệu được giữ tại: $data"
