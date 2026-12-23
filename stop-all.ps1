$ports = @(5173, 8081, 8082, 8083, 8084, 8085, 8087, 8088)

Write-Host "Dang tat tat ca Microservices & Frontend..." -ForegroundColor Cyan

foreach ($port in $ports) {
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($conns) {
        $pids = $conns | Select-Object -ExpandProperty OwningProcess -Unique
        foreach ($procId in $pids) {
            try {
                Stop-Process -Id $procId -Force -ErrorAction Stop
                Write-Host " [STOP] Port $port (PID $procId)" -ForegroundColor Green
            } catch {
                Write-Host " [WARN] Khong the tat PID $procId tren port $port" -ForegroundColor DarkYellow
            }
        }
    }
}

Write-Host "Hoan tat! Tat ca port da duoc giai phong." -ForegroundColor Yellow
