$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing

$project = Split-Path -Parent $PSScriptRoot
$port = 3001
$url = "http://127.0.0.1:$port"
$bindAddress = if ($env:NEXA_ALLOW_LAN -eq '1') { '0.0.0.0' } else { '127.0.0.1' }
$serverLog = Join-Path $project 'nexa-server.log'
$errorLog = Join-Path $project 'nexa-server-error.log'
$next = Join-Path $project 'node_modules\next\dist\bin\next'
$mutex = New-Object Threading.Mutex($false, 'Local\NexaITAssets.Server')
$hasLock = $false
$server = $null
$tray = $null
$timer = $null
$context = $null

try {
    try { $hasLock = $mutex.WaitOne(0) }
    catch [Threading.AbandonedMutexException] { $hasLock = $true }
    if (-not $hasLock) { return }

    $probe = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Parse($bindAddress), $port)
    try {
        $probe.Start()
    } catch {
        throw "Không thể mở cổng ${port}. $($_.Exception.Message)"
    } finally {
        $probe.Stop()
    }

    $node = Get-Command node.exe -CommandType Application | Select-Object -First 1 -ExpandProperty Source
    $serverArgs = @(('"' + $next + '"'), 'start', '-H', $bindAddress, '-p', $port)
    $server = Start-Process -FilePath $node -ArgumentList $serverArgs -WorkingDirectory $project `
        -RedirectStandardOutput $serverLog -RedirectStandardError $errorLog -WindowStyle Hidden -PassThru

    $context = New-Object Windows.Forms.ApplicationContext
    $menu = New-Object Windows.Forms.ContextMenuStrip
    $statusItem = $menu.Items.Add('Đang khởi động')
    $statusItem.Enabled = $false
    $openItem = $menu.Items.Add('Mở Nexa-IT-Assets')
    $openItem.Enabled = $false
    $openItem.Add_Click({ Start-Process $url })
    $logItem = $menu.Items.Add('Mở nhật ký')
    $logItem.Add_Click({
        if ((Get-Item -LiteralPath $errorLog).Length -gt 0) { Start-Process notepad.exe ('"' + $errorLog + '"') }
        else { Start-Process notepad.exe ('"' + $serverLog + '"') }
    })
    $exitItem = $menu.Items.Add('Thoát và dừng máy chủ')
    $exitItem.Add_Click({ $context.ExitThread() })

    $tray = New-Object Windows.Forms.NotifyIcon
    $icon = New-Object Drawing.Icon((Join-Path $project 'electron\icon.ico'))
    $tray.Icon = $icon
    $tray.Text = 'Nexa-IT-Assets · Đang khởi động'
    $tray.ContextMenuStrip = $menu
    $tray.Add_DoubleClick({ if ($openItem.Enabled) { Start-Process $url } })
    $tray.Visible = $true

    $timer = New-Object Windows.Forms.Timer
    $timer.Interval = 1000
    $timer.Add_Tick({
        if ($server.HasExited) {
            $statusItem.Text = "Máy chủ đã dừng (mã $($server.ExitCode))"
            $openItem.Enabled = $false
            $tray.Text = 'Nexa-IT-Assets · Máy chủ đã dừng'
            $tray.ShowBalloonTip(5000, 'Nexa-IT-Assets', 'Chọn Mở nhật ký để xem lỗi.', [Windows.Forms.ToolTipIcon]::Error)
            $timer.Stop()
        } elseif (-not $openItem.Enabled -and (Select-String -LiteralPath $serverLog -Pattern 'Ready in' -Quiet)) {
            $statusItem.Text = "Đang chạy ở cổng $port"
            $openItem.Enabled = $true
            $tray.Text = 'Nexa-IT-Assets · Máy chủ đang chạy'
        }
    })
    $timer.Start()
    [Windows.Forms.Application]::Run($context)
} catch {
    $launcherLog = Join-Path $project 'nexa-launcher.log'
    Add-Content -Encoding UTF8 -LiteralPath $launcherLog -Value ((Get-Date -Format o) + ' ' + $_.ToString())
    Write-Error -ErrorAction Continue $_
} finally {
    if ($timer) { $timer.Dispose() }
    if ($tray) { $tray.Visible = $false; $tray.Dispose() }
    if ($menu) { $menu.Dispose() }
    if ($icon) { $icon.Dispose() }
    if ($context) { $context.Dispose() }
    if ($server) {
        if (-not $server.HasExited) { Stop-Process -InputObject $server -ErrorAction SilentlyContinue }
        $server.Dispose()
    }
    if ($hasLock) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
