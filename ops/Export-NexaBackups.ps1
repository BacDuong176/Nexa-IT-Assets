param(
    [Parameter(Mandatory)][string]$Destination,
    [string]$Source = "$env:ProgramData\NexaPilot\backups"
)
$ErrorActionPreference = 'Stop'
$sourcePath = (Resolve-Path -LiteralPath $Source).Path
$targetPath = [IO.Path]::GetFullPath($Destination)
if ($sourcePath.TrimEnd('\') -eq $targetPath.TrimEnd('\')) { throw 'Đích sao lưu phải khác thư mục nguồn.' }
New-Item -ItemType Directory -Path $targetPath -Force | Out-Null
$items = @(Get-ChildItem -LiteralPath $sourcePath -File -Filter '*.db' |
    Where-Object Name -Match '^(daily|manual|before-restore|before-upgrade)-[0-9TZ-]+-[a-f0-9]{8}\.db$')
if (!$items.Count) { throw 'Không tìm thấy bản sao hoàn chỉnh.' }
foreach ($file in $items) {
    $output = Join-Path $targetPath $file.Name
    if (Test-Path -LiteralPath $output) {
        if ((Get-FileHash -LiteralPath $file.FullName).Hash -ne (Get-FileHash -LiteralPath $output).Hash) {
            throw "Đã có tệp khác nội dung tại $output."
        }
        continue
    }
    $temporary = "$output.$([Guid]::NewGuid().ToString('N')).partial"
    try {
        Copy-Item -LiteralPath $file.FullName -Destination $temporary
        if ((Get-FileHash -LiteralPath $file.FullName).Hash -ne (Get-FileHash -LiteralPath $temporary).Hash) {
            throw "Sai checksum của $($file.Name)."
        }
        Move-Item -LiteralPath $temporary -Destination $output
    } finally {
        if (Test-Path -LiteralPath $temporary) { Remove-Item -LiteralPath $temporary }
    }
}
Write-Output "Đã xác minh $($items.Count) bản sao ở kho đích."

