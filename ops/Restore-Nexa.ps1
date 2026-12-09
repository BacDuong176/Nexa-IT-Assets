#Requires -RunAsAdministrator
$ErrorActionPreference = 'Stop'
$install = Join-Path $env:ProgramFiles 'NexaPilot'
$data = Join-Path $env:ProgramData 'NexaPilot'
[xml]$definition = Get-Content -Raw -LiteralPath (Join-Path $install 'NexaService.xml')
$release = [string]$definition.service.workingdirectory
$node = [string]$definition.service.executable
$env:NEXA_CONFIG = Join-Path $data 'service.env'
if (!(Test-Path -LiteralPath (Join-Path $data 'pending-restore.db'))) { throw 'Chưa có bản sao đã xác minh chờ khôi phục.' }
Stop-Service -Name 'NexaPilot'
(Get-Service -Name 'NexaPilot').WaitForStatus('Stopped', [TimeSpan]::FromSeconds(30))
try {
    & $node (Join-Path $release 'ops\control.cjs') restore
    if ($LASTEXITCODE -ne 0) { throw 'Phục hồi thất bại. Kiểm tra thông báo trong dòng lệnh.' }
    & $node (Join-Path $release 'ops\control.cjs') check
    if ($LASTEXITCODE -ne 0) { throw 'Bản khôi phục chưa vượt qua kiểm tra.' }
} finally {
    Start-Service -Name 'NexaPilot'
}

