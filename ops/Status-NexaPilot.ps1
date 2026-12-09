
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing, System.Net.Http
[Windows.Forms.Application]::EnableVisualStyles()

$program = Join-Path $env:ProgramFiles 'NexaPilot'
$port = 3001
$bindIP = '127.0.0.1'
$web = $null
$configWarning = $false
$configFile = Join-Path $program 'status.json'
if (Test-Path -LiteralPath $configFile) {
    try {
        $config = Get-Content -Raw -LiteralPath $configFile | ConvertFrom-Json
        if ([int]$config.port -lt 1024 -or [int]$config.port -gt 65535) { throw 'Invalid port.' }
        $port = [int]$config.port
        if ($config.bindIP) {
            $ip = $null
            if (![Net.IPAddress]::TryParse([string]$config.bindIP, [ref]$ip) -or
                $ip.AddressFamily -ne [Net.Sockets.AddressFamily]::InterNetwork -or $ip.ToString() -ne $config.bindIP -or
                ($config.bindIP -ne '127.0.0.1' -and $config.bindIP -notmatch '^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.)')) {
                throw 'Invalid bind address.'
            }
            $bindIP = [string]$config.bindIP
        }
        $web = [uri]$config.web
        if (!$web.IsAbsoluteUri -or $web.UserInfo -or $web.Fragment -or $web.PathAndQuery -ne '/' -or
            ($web.Scheme -ne 'https' -and !($web.Scheme -eq 'http' -and $web.Port -eq $port -and
                ($web.Host -eq $bindIP -or ($bindIP -eq '127.0.0.1' -and $web.IsLoopback))))) {
            throw 'Invalid web address.'
        }
    } catch { $web = $null; $configWarning = $true }
}
if (!$web) { $web = [uri]"http://$($bindIP):$port/" }
$probeAddress = "http://$($bindIP):$port/api/health"
$address = [uri]::new($web, '/login').AbsoluteUri

$form = New-Object Windows.Forms.Form
$form.Text = 'Trạng thái NexaPilot'
$form.StartPosition = 'CenterScreen'
$form.AutoScaleMode = 'Dpi'
$form.ClientSize = [Drawing.Size]::new(550, 320)
$form.MinimumSize = [Drawing.Size]::new(560, 350)
$form.BackColor = [Drawing.Color]::FromArgb(246, 248, 251)
$form.ForeColor = [Drawing.Color]::FromArgb(18, 34, 55)
$form.Font = [Drawing.Font]::new('Segoe UI', 11)

$layout = New-Object Windows.Forms.TableLayoutPanel
$layout.Dock = 'Fill'
$layout.Padding = [Windows.Forms.Padding]::new(23, 18, 23, 17)
$layout.RowCount = 8
$layout.ColumnCount = 2
[void]$layout.ColumnStyles.Add([Windows.Forms.ColumnStyle]::new('Absolute', 178))
[void]$layout.ColumnStyles.Add([Windows.Forms.ColumnStyle]::new('Percent', 100))
foreach ($height in @(49,32,32,32,32,32,36)) {
    [void]$layout.RowStyles.Add([Windows.Forms.RowStyle]::new('Absolute', $height))
}
[void]$layout.RowStyles.Add([Windows.Forms.RowStyle]::new('Percent', 100))
$form.Controls.Add($layout)

function New-StatusLabel([string]$text) {
    $label = New-Object Windows.Forms.Label
    $label.Text = $text
    $label.Dock = 'Fill'
    $label.TextAlign = 'MiddleLeft'
    $label.AutoEllipsis = $true
    return $label
}
function Add-StatusRow([string]$name, [int]$row) {
    $caption = New-StatusLabel $name
    $caption.ForeColor = [Drawing.Color]::FromArgb(69, 84, 103)
    $layout.Controls.Add($caption, 0, $row)
    $value = New-StatusLabel '—'
    $layout.Controls.Add($value, 1, $row)
    return $value
}

$header = New-StatusLabel 'Trạng thái NexaPilot'
$header.Font = [Drawing.Font]::new('Segoe UI', 21, [Drawing.FontStyle]::Bold)
$layout.Controls.Add($header, 0, 0)
$layout.SetColumnSpan($header, 2)

$service = Add-StatusRow 'Dịch vụ Windows' 1
$startup = Add-StatusRow 'Kiểu khởi động' 2
$health = Add-StatusRow 'Ứng dụng web' 3
$version = Add-StatusRow 'Phiên bản ứng dụng' 4
$webLabel = Add-StatusRow 'Địa chỉ đăng nhập' 5
$webLabel.Text = $address
$tooltip = New-Object Windows.Forms.ToolTip
$tooltip.SetToolTip($webLabel, $address)

$actions = New-Object Windows.Forms.FlowLayoutPanel
$actions.Dock = 'Fill'
$layout.Controls.Add($actions, 0, 6)
$layout.SetColumnSpan($actions, 2)
$open = New-Object Windows.Forms.Button
$open.AutoSize = $true
$open.Text = 'Mở trang đăng nhập'
$open.Enabled = $false
$open.Add_Click({
    try { Start-Process $address }
    catch { [void][Windows.Forms.MessageBox]::Show('Không thể mở trình duyệt. Sao chép địa chỉ đăng nhập ở trên.', 'NexaPilot') }
})
$actions.Controls.Add($open)
$refresh = New-Object Windows.Forms.Button
$refresh.AutoSize = $true
$refresh.Text = 'Làm mới'
$actions.Controls.Add($refresh)
$updated = New-StatusLabel ''
$updated.ForeColor = [Drawing.Color]::FromArgb(69, 84, 103)
$layout.Controls.Add($updated, 0, 7)
$layout.SetColumnSpan($updated, 2)

$handler = New-Object Net.Http.HttpClientHandler
$handler.AllowAutoRedirect = $false
$handler.UseProxy = $false
$client = [Net.Http.HttpClient]::new($handler)
$client.Timeout = [TimeSpan]::FromSeconds(3)
$script:pending = $null
$script:nextProbe = [datetime]::MinValue
$green = [Drawing.Color]::FromArgb(0, 103, 64)
$red = [Drawing.Color]::FromArgb(153, 38, 38)

function Show-Health([string]$label, [bool]$ok) {
    $health.Text = $label
    $health.ForeColor = if ($ok) { $green } else { $red }
    $open.Enabled = $ok -and !$configWarning
    if (!$ok) { $version.Text = '—' }
}

function Update-Status {
    if ($script:pending -and !$script:pending.IsCompleted) { return }
    $task = $script:pending
    $script:pending = $null
    $current = $null
    try { $current = Get-Service -Name 'NexaPilot' -ErrorAction Stop }
    catch {
        $service.Text = if ($_.FullyQualifiedErrorId -like 'NoServiceFoundForGivenName*') { 'Chưa cài đặt' } else { 'Không đọc được trạng thái' }
        $service.ForeColor = $red
        $startup.Text = '—'
        Show-Health 'Chưa kiểm tra được' $false
    }
    if ($current) {
        $service.Text = switch ([string]$current.Status) {
            'Running' { 'Đang chạy' }
            'Stopped' { 'Đã dừng' }
            'StartPending' { 'Đang khởi động' }
            'StopPending' { 'Đang dừng' }
            'Paused' { 'Tạm dừng' }
            default { [string]$current.Status }
        }
        $service.ForeColor = if ($current.Status -eq 'Running') { $green } else { $red }
        $startup.Text = switch ([string]$current.StartType) {
            'Automatic' { 'Tự động khi Windows khởi động' }
            'Manual' { 'Thủ công' }
            'Disabled' { 'Đã tắt' }
            default { 'Không xác định' }
        }
        if ($current.Status -ne 'Running') {
            Show-Health 'Dịch vụ chưa chạy' $false
        } elseif ($task) {
            $response = $null
            try {
                $response = $task.GetAwaiter().GetResult()
                $body = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult() | ConvertFrom-Json
                if ($response.IsSuccessStatusCode -and $body.status -eq 'ok' -and $body.service -eq 'NexaPilot') {
                    Show-Health 'Sẵn sàng' $true
                    $version.Text = [string]$body.version
                } elseif ($body.service -ne 'NexaPilot') {
                    Show-Health 'Không nhận diện được NexaPilot tại cổng này' $false
                } else {
                    Show-Health 'Chưa sẵn sàng' $false
                }
            } catch { Show-Health 'Chưa kết nối được' $false }
            finally { if ($response) { $response.Dispose() } }
        } elseif ((Get-Date) -ge $script:nextProbe) {
            $health.Text = 'Đang kiểm tra…'
            $script:pending = $client.GetAsync($probeAddress)
            $script:nextProbe = (Get-Date).AddSeconds(5)
        }
    }
    if ($task -and (!$current -or $current.Status -ne 'Running') -and $task.Status -eq 'RanToCompletion') {
        $task.Result.Dispose()
    }
    $updated.Text = if ($configWarning) { 'Cấu hình địa chỉ đăng nhập không hợp lệ.' } else {
        'Kiểm tra lúc ' + (Get-Date -Format 'HH:mm:ss')
    }
}

$timer = New-Object Windows.Forms.Timer
$timer.Interval = 1000
$timer.Add_Tick({ Update-Status })
$refresh.Add_Click({ $script:nextProbe = [datetime]::MinValue; Update-Status })
$form.Add_Shown({ Update-Status; $timer.Start() })
try { [void]$form.ShowDialog() }
finally {
    $timer.Dispose()
    $tooltip.Dispose()
    $client.Dispose()
    $form.Dispose()
}

