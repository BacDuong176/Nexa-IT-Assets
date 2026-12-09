#Requires -RunAsAdministrator
param(
    [string]$AdminName = 'admin',
    [string]$PublicOrigin,
    [string]$BackupDirectory,
    [string]$ImportDatabase,
    [switch]$Lan,
    [switch]$Resume,
    [ValidateRange(1024,65535)][int]$Port = 3001
)
$ErrorActionPreference = 'Stop'
$install = Join-Path $env:ProgramFiles 'NexaPilot'
$data = Join-Path $env:ProgramData 'NexaPilot'
$payload = Join-Path $PSScriptRoot 'app'
$nodeSource = Join-Path $PSScriptRoot 'runtime\node.exe'
$serviceSource = Join-Path $PSScriptRoot 'runtime\WinSW-x64.exe'
$service = Join-Path $install 'NexaService.exe'
$xmlPath = Join-Path $install 'NexaService.xml'
$config = Join-Path $data 'service.env'
$serviceId = 'NexaPilot'
$dbFile = Join-Path $data 'nexa.db'
$version = (Get-Content -Raw -LiteralPath (Join-Path $payload 'package.json') | ConvertFrom-Json).version
$release = Join-Path $install "releases\$version"
$node = Join-Path $release 'runtime\node.exe'
$control = Join-Path $release 'ops\control.cjs'
$prior = Get-Service -Name $serviceId -ErrorAction SilentlyContinue
$oldXml = if ($prior) { Get-Content -Raw -LiteralPath $xmlPath }
$reuseRelease = $false
if ($prior -and $Lan) {
    [xml]$installedService = $oldXml
    $reuseRelease = $installedService.service.id -eq $serviceId -and
        $installedService.service.workingdirectory -eq $release -and
        $installedService.service.executable -eq $node -and (Test-Path -LiteralPath $control -PathType Leaf)
}
if (!(Test-Path -LiteralPath $nodeSource) -or !(Test-Path -LiteralPath $serviceSource)) { throw 'Bộ cài thiếu runtime.' }
$launcherAssets = @('NexaPilot-Launcher.exe','NexaPilot-Launcher-Licenses.txt','Open-NexaPilot-Status.cmd','Status-NexaPilot.ps1',
    'Stop-NexaPilot.cmd','Start-NexaPilot.cmd','Restore-Nexa.cmd','Restore-Nexa.ps1','Export-NexaBackups.cmd','Export-NexaBackups.ps1',
    'Uninstall-NexaPilot.cmd','Uninstall-NexaPilot.ps1')
foreach ($launcherAsset in $launcherAssets) {
    if (!(Test-Path -LiteralPath (Join-Path $PSScriptRoot $launcherAsset) -PathType Leaf)) {
        throw "Bộ cài thiếu tệp launcher: $launcherAsset."
    }
}
$launcherRuntime = Join-Path $PSScriptRoot 'NexaLauncherRuntime'
if (!(Test-Path -LiteralPath (Join-Path $launcherRuntime 'python312.dll') -PathType Leaf)) {
    throw 'Bộ cài thiếu tài nguyên NexaLauncherRuntime. Hãy giải nén đầy đủ tệp ZIP.'
}
if ($prior) {
    $installedLauncher = Join-Path $install 'NexaPilot-Launcher.exe'
    $runningLauncher = Get-Process -Name 'NexaPilot-Launcher' -ErrorAction SilentlyContinue | Where-Object Path -eq $installedLauncher
    if ($runningLauncher -and (Get-FileHash -LiteralPath $installedLauncher).Hash -ne
        (Get-FileHash -LiteralPath (Join-Path $PSScriptRoot 'NexaPilot-Launcher.exe')).Hash) {
        throw 'Đóng cửa sổ NexaPilot Launcher đang mở từ Start Menu, rồi chạy lại bộ cài.'
    }
}
if ($version -notmatch '^[0-9]+\.[0-9]+\.[0-9]+(-[a-z0-9.]+)?$') { throw 'Phiên bản gói không hợp lệ.' }
if ($Resume) {
    if ($prior -or (Test-Path -LiteralPath $xmlPath)) { throw 'Chỉ tiếp tục bản cài bị dừng trước khi tạo cấu hình dịch vụ NexaPilot.' }
    foreach ($parameter in @('PublicOrigin','Port','BackupDirectory','ImportDatabase')) {
        if ($PSBoundParameters.ContainsKey($parameter)) { throw 'Chế độ tiếp tục dùng nguyên cổng, dữ liệu và cấu hình của lần cài trước.' }
    }
    foreach ($required in @($node, $control, $config, $dbFile, (Join-Path $release '.next\BUILD_ID'))) {
        if (!(Test-Path -LiteralPath $required -PathType Leaf)) { throw "Bản cài dở thiếu tệp: $required" }
    }
    $expectedDatabaseLine = 'DATABASE_URL="file:' + ($dbFile -replace '\\','/') + '"'
    if ((Get-Content -LiteralPath $config) -notcontains $expectedDatabaseLine) { throw 'Đường dẫn dữ liệu trong cấu hình khác thư mục của bản cài pilot.' }
} else {
    if (!$reuseRelease -and (Test-Path -LiteralPath $release)) { throw "Phiên bản $version đã tồn tại. Nếu lần cài đầu dừng ở bước đặt mật khẩu, chạy lại với -Resume." }
    if ($ImportDatabase -and ($prior -or (Test-Path -LiteralPath $dbFile))) { throw 'Chỉ nhập bản sao vào bản cài mới.' }
    if (!$prior -and (Test-Path -LiteralPath $dbFile)) { throw 'Đã có dữ liệu. Chọn quy trình phục hồi hoặc tiếp tục bản cài dở bằng -Resume.' }
}

function Run-Nexa([string]$exe, [string[]]$arguments) {
    $result = & $exe @arguments
    if ($LASTEXITCODE -ne 0) { throw "Lệnh cài đặt lỗi với mã $LASTEXITCODE." }
    return $result
}
function Protect-NexaDirectory([string]$folder) {
    New-Item -ItemType Directory -Path $folder -Force | Out-Null
    & icacls.exe $folder /inheritance:r /grant:r '*S-1-5-18:(OI)(CI)(F)' '*S-1-5-32-544:(OI)(CI)(F)' '*S-1-5-19:(OI)(CI)(M)' | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Không đặt được quyền cho $folder." }
}
function Escape-Nexa([string]$value) { [Security.SecurityElement]::Escape($value) }
function Write-NexaConfig([string]$filename, [string]$text) {
    [IO.File]::WriteAllText($filename, $text, [Text.UTF8Encoding]::new($false))
}
function Wait-Nexa([int]$portNumber, [string]$bindIP, [switch]$AllowLegacy) {
    foreach ($attempt in 1..30) {
        try {
            $health = Invoke-RestMethod -UseBasicParsing -TimeoutSec 2 -Uri "http://$($bindIP):$portNumber/api/health"
            if ($health.status -eq 'ok' -and ($AllowLegacy -or ($health.service -eq 'NexaPilot' -and $health.version -eq $version))) { return }
        } catch { Start-Sleep -Seconds 1 }
    }
    throw 'Dịch vụ không vượt qua kiểm tra khởi động.'
}

function Install-NexaStatus([string]$appOrigin) {
    $launcher = 'NexaPilot-Launcher.exe'
    $installedLauncher = Join-Path $install $launcher
    $installedRuntime = Join-Path $install 'NexaLauncherRuntime\python312.dll'
    $sameLauncher = (Test-Path -LiteralPath $installedLauncher -PathType Leaf) -and
        (Get-FileHash -LiteralPath (Join-Path $PSScriptRoot $launcher)).Hash -eq (Get-FileHash -LiteralPath $installedLauncher).Hash
    if (!$sameLauncher -or !(Test-Path -LiteralPath $installedRuntime -PathType Leaf)) {
        Copy-Item -LiteralPath $launcherRuntime -Destination $install -Recurse -Force
    }
    foreach ($asset in $launcherAssets) {
        $source = Join-Path $PSScriptRoot $asset
        $target = Join-Path $install $asset
        if ($asset -eq $launcher -and $sameLauncher) { continue }
        Copy-Item -LiteralPath $source -Destination $target -Force
    }
    $metadata = @{ port = $Port; web = $appOrigin; bindIP = $bindIP } | ConvertTo-Json -Compress
    Write-NexaConfig (Join-Path $install 'status.json') $metadata
    try {
        $programs = [Environment]::GetFolderPath('CommonPrograms')
        $desktopShell = New-Object -ComObject WScript.Shell
        $link = $desktopShell.CreateShortcut((Join-Path $programs 'NexaPilot - Trang thai.lnk'))
        $link.TargetPath = Join-Path $install 'NexaPilot-Launcher.exe'
        $link.Arguments = ''
        $link.WorkingDirectory = $install
        $link.Description = 'Xem trạng thái và quản lý NexaPilot'
        $link.Save()
    } catch {
        Write-Warning 'Chưa tạo được lối tắt Start Menu. Mở Open-NexaPilot-Status.cmd từ thư mục NexaPilot.'
    }
}

$oldConfig = if ($prior -or $Resume) { Get-Content -Raw -LiteralPath $config }
function Get-NexaSetting([string]$name) {
    if ([string]::IsNullOrEmpty($oldConfig)) { return '' }
    [regex]::Match($oldConfig, "(?m)^$name=([^\r\n]+)").Groups[1].Value.Trim().Trim('"')
}
if ($Lan -and $PublicOrigin) { throw 'Chọn một trong hai chế độ: -Lan hoặc -PublicOrigin.' }
if ($prior -and ($PSBoundParameters.ContainsKey('PublicOrigin') -or $PSBoundParameters.ContainsKey('Port') -or $PSBoundParameters.ContainsKey('BackupDirectory'))) {
    throw 'Nâng cấp giữ nguyên cấu hình máy chủ. Sửa cấu hình trong một đợt bảo trì riêng.'
}
if (!$prior -and $PublicOrigin) {
    $address = [Uri]$PublicOrigin
    if (!$address.IsAbsoluteUri -or $address.Scheme -ne 'https' -or $address.PathAndQuery -ne '/' -or $address.Fragment -or $address.UserInfo) {
        throw 'Địa chỉ công khai phải là một origin HTTPS.'
    }
    $PublicOrigin = $address.GetLeftPart([UriPartial]::Authority)
}
if ($prior -or $Resume) {
    $Port = [int](Get-NexaSetting 'NEXA_PORT')
    if (!$Port) { throw 'Không tìm thấy cổng ứng dụng trong cấu hình hiện tại.' }
}

$oldBindIP = Get-NexaSetting 'NEXA_BIND_IP'
if (!$oldBindIP) { $oldBindIP = '127.0.0.1' }
$bindIP = $oldBindIP
$origin = Get-NexaSetting 'NEXA_PUBLIC_ORIGIN'
if (!$origin) { $origin = if ($PublicOrigin) { $PublicOrigin } else { "http://127.0.0.1:$Port" } }
$lanSubnet = $null
if ($Lan -or $oldBindIP -ne '127.0.0.1') {
    $addresses = @(Get-NetIPAddress -AddressFamily IPv4 -AddressState Preferred | Where-Object {
        $_.IPAddress -match '^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)' -and
        $_.PrefixLength -gt 0 -and $_.PrefixLength -lt 32
    })
    if ($Lan) {
        if (!$addresses.Count) { throw 'Chưa tìm thấy IPv4 nội bộ trên card mạng LAN.' }
        $addresses | Format-Table IPAddress, PrefixLength, InterfaceAlias -AutoSize | Out-Host
        $defaultIP = if ($addresses.IPAddress -contains $oldBindIP) { $oldBindIP } elseif ($addresses.Count -eq 1) { $addresses[0].IPAddress }
        $hint = if ($defaultIP) { " [Enter = $defaultIP]" }
        $bindIP = (Read-Host "Chọn địa chỉ IPv4 LAN$hint").Trim()
        if (!$bindIP) { $bindIP = $defaultIP }
    }
    $selected = @($addresses | Where-Object IPAddress -eq $bindIP)
    if ($selected.Count -ne 1) { throw 'Chọn một địa chỉ IPv4 LAN có trong danh sách.' }
    $prefix = [int]$selected[0].PrefixLength
    $ipBytes = [Net.IPAddress]::Parse($bindIP).GetAddressBytes()
    $network = for ($i = 0; $i -lt 4; $i++) {
        $bits = [Math]::Max(0, [Math]::Min(8, $prefix - 8 * $i))
        $ipBytes[$i] -band [int](256 - [Math]::Pow(2, 8 - $bits))
    }
    $lanSubnet = ($network -join '.') + "/$prefix"
    $origin = "http://$($bindIP):$Port"
    if ($Lan) {
        Write-Host "Mở Nexa tại $origin/login cho mạng $lanSubnet."
        Write-Warning 'HTTP không mã hóa mật khẩu và phiên đăng nhập. Chỉ dùng trong LAN tin cậy.'
        if ((Read-Host 'Nhập Y để tiếp tục') -ne 'Y') { Write-Host 'Đã hủy.'; return }
    }
}
if (!$prior -or $bindIP -ne $oldBindIP) {
    $probe = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Parse($bindIP), $Port)
    try { $probe.Start() } catch { throw "Cổng $Port đang bị sử dụng. Chọn cổng khác bằng -Port." }
    finally { $probe.Stop() }
}

$password = $null
if (!$prior -and !$ImportDatabase) {
    if ($AdminName -notmatch '^[a-z0-9][a-z0-9_.-]{2,49}$') { throw 'Tên tài khoản quản trị không hợp lệ.' }
    do {
        $password = Read-Host 'Mật khẩu cho tài khoản quản trị Nexa (ít nhất 12 ký tự)' -AsSecureString
        $buffer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
        try {
            $value = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($buffer)
            $valid = $value.Length -ge 12 -and [Text.Encoding]::UTF8.GetByteCount($value) -le 72
        } finally {
            Remove-Variable value -ErrorAction SilentlyContinue
            [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($buffer)
        }
        if (!$valid) {
            $password.Dispose()
            $password = $null
            Write-Warning 'Dùng ít nhất 12 ký tự và tối đa 72 byte UTF-8. Hãy nhập lại.'
        }
    } until ($valid)
}

if (!$Resume) { Protect-NexaDirectory $data }
if (!$prior -and !$Resume) {
    if (!$BackupDirectory) { $BackupDirectory = Join-Path $data 'backups' }
    $BackupDirectory = [IO.Path]::GetFullPath($BackupDirectory)
    if ($BackupDirectory.StartsWith('\\')) { throw 'Chọn ổ đĩa tệp cục bộ cho dịch vụ LocalService. IT có thể sao chép bản sao tới kho ngoài máy.' }
    $isDefaultBackup = $BackupDirectory -eq (Join-Path $data 'backups')
    if ($BackupDirectory -match '["\r\n]') { throw 'Đường dẫn sao lưu không hợp lệ.' }
    if (!$isDefaultBackup -and (Test-Path -LiteralPath $BackupDirectory)) {
        throw 'Chọn thư mục mới dành riêng cho sao lưu để tránh chỉnh quyền của thư mục đang dùng.'
    }
    Protect-NexaDirectory $BackupDirectory
    $random = [byte[]]::new(32)
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($random) } finally { $rng.Dispose() }
    $secret = -join ($random | ForEach-Object { $_.ToString('x2') })
    $settings = @(
        ('DATABASE_URL="file:' + ($dbFile -replace '\\','/') + '"'),
        ('NEXTAUTH_SECRET=' + $secret),
        ('NEXA_PORT=' + $Port),
        ('NEXA_BIND_IP=' + $bindIP),
        ('NEXA_PUBLIC_ORIGIN=' + $origin),
        ('NEXA_BACKUP_DIR="' + $BackupDirectory + '"')
    ) -join "`n"
    Write-NexaConfig $config ($settings + "`n")
}
$env:NEXA_CONFIG = $config
if (!$Resume -and !$reuseRelease) {
    New-Item -ItemType Directory -Path $release -Force | Out-Null
    Get-ChildItem -LiteralPath $payload -Force | Copy-Item -Destination $release -Recurse
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'runtime') -Destination $release -Recurse
}
$rollback = $null
$registered = $false
$changedConfig = $false
try {
    if ($prior) {
        Stop-Service -Name $serviceId
        (Get-Service -Name $serviceId).WaitForStatus('Stopped', [TimeSpan]::FromSeconds(30))
        $rollback = (Run-Nexa $node @($control,'backup-upgrade') | Select-Object -Last 1)
    }
    if ($Lan -and ($prior -or $Resume)) {
        $newConfig = ($oldConfig -replace '(?m)^NEXA_(?:BIND_IP|PUBLIC_ORIGIN)=[^\r\n]*(?:\r?\n|$)', '').TrimEnd()
        $changedConfig = $true
        Write-NexaConfig $config ($newConfig + [Environment]::NewLine + "NEXA_BIND_IP=$bindIP" +
            [Environment]::NewLine + "NEXA_PUBLIC_ORIGIN=$origin" + [Environment]::NewLine)
    }
    if ($ImportDatabase) { Run-Nexa $node @($control,'import',(Resolve-Path -LiteralPath $ImportDatabase).Path) | Out-Null }
    Run-Nexa $node @($control,'migrate') | Out-Null
    if (!$prior -and !$ImportDatabase) {
        $plain = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
        $originalEncoding = $OutputEncoding
        $OutputEncoding = [Text.UTF8Encoding]::new($false)
        try {
            [Runtime.InteropServices.Marshal]::PtrToStringBSTR($plain) | & $node $control init-admin $AdminName
            if ($LASTEXITCODE -ne 0) { throw 'Không tạo được tài khoản quản trị.' }
        } finally { $OutputEncoding = $originalEncoding; [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($plain); $password.Dispose() }
    }
    Run-Nexa $node @($control,'check') | Out-Null
    if (!$prior) { Copy-Item -LiteralPath $serviceSource -Destination $service }
    $xml = @"
<service>
  <id>NexaPilot</id><name>Nexa IT Assets</name>
  <description>Nexa IT Assets on-premises pilot</description>
  <executable>$(Escape-Nexa $node)</executable>
  <arguments>"$(Escape-Nexa $control)" serve</arguments>
  <workingdirectory>$(Escape-Nexa $release)</workingdirectory>
  <env name="NEXA_CONFIG" value="$(Escape-Nexa $config)"/>
  <env name="NODE_ENV" value="production"/>
  <env name="NEXT_TELEMETRY_DISABLED" value="1"/>
  <logpath>$(Escape-Nexa (Join-Path $data 'logs'))</logpath>
  <log mode="roll-by-size"><sizeThreshold>10240</sizeThreshold><keepFiles>5</keepFiles></log>
  <startmode>Automatic</startmode>
  <onfailure action="restart" delay="10 sec"/>
  <serviceaccount><username>NT AUTHORITY\LocalService</username></serviceaccount>
</service>
"@
    Write-NexaConfig $xmlPath $xml
    if (!$prior) { Run-Nexa $service @('install') | Out-Null; $registered = $true }
    Start-Service -Name $serviceId
    Wait-Nexa $Port $bindIP
    if ($lanSubnet) {
        $rule = @{
            Name = 'NexaPilot-Direct-LAN'; Enabled = 'True'; Action = 'Allow'; Direction = 'Inbound'
            Protocol = 'TCP'; LocalAddress = $bindIP; LocalPort = $Port; RemoteAddress = $lanSubnet
            Profile = 'Any'; Program = $node
        }
        if (Get-NetFirewallRule -Name $rule.Name -ErrorAction SilentlyContinue) { Set-NetFirewallRule @rule }
        else { New-NetFirewallRule @rule -DisplayName 'NexaPilot direct LAN' | Out-Null }
    }
    Install-NexaStatus $origin
    Write-Output "Nexa $version đang chạy. Mở $origin/login"
} catch {
    if ($prior) {
        Stop-Service -Name $serviceId -ErrorAction SilentlyContinue
        (Get-Service -Name $serviceId).WaitForStatus('Stopped', [TimeSpan]::FromSeconds(30))
        if ($rollback) {
            foreach ($suffix in @('-wal','-shm','-journal')) {
                if (Test-Path -LiteralPath ($dbFile + $suffix)) { throw "Còn sidecar SQLite. Dừng mọi kết nối và phục hồi từ $rollback." }
            }
            Copy-Item -LiteralPath $rollback -Destination "$dbFile.rollback" -Force
            [IO.File]::Replace("$dbFile.rollback", $dbFile, "$dbFile.failed-upgrade")
        }
        Write-NexaConfig $xmlPath $oldXml
        if ($changedConfig) { Write-NexaConfig $config $oldConfig }
        Start-Service -Name $serviceId
        Wait-Nexa $Port $oldBindIP -AllowLegacy
    } elseif ($registered) {
        Stop-Service -Name $serviceId -ErrorAction SilentlyContinue
    }
    throw
}

