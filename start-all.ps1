param(
    [string[]]$Only = @()
)

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$jvmOpts = "-Xms64m -Xmx192m -XX:TieredStopAtLevel=1 -Dspring.jmx.enabled=false"

$services = @(
    @{ Name = "discovery-server"; Port = 8761; Wait = 8 },
    @{ Name = "config-server"; Port = 8888; Wait = 6 },
    @{ Name = "product-service"; Port = 8081; Wait = 2 },
    @{ Name = "order-service"; Port = 8082; Wait = 2 },
    @{ Name = "user-service"; Port = 8083; Wait = 2 },
    @{ Name = "inventory-service"; Port = 8084; Wait = 2 },
    @{ Name = "payment-service"; Port = 8085; Wait = 2 },
    @{ Name = "promotion-service"; Port = 8087; Wait = 2 },
    @{ Name = "notification-service"; Port = 8089; Wait = 2 },
    @{ Name = "api-gateway"; Port = 8080; Wait = 2 }
)

if ($Only.Count -gt 0) {
    $services = $services | Where-Object { $Only -contains $_.Name }
}

function Test-PortListening([int]$port) {
    $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    return $null -ne $conn
}

Write-Host "=====================================================" -ForegroundColor DarkGray
Write-Host " VELOX STUDIO - Khoi dong Microservices (toi uu RAM)" -ForegroundColor Cyan
Write-Host " JVM Flags: $jvmOpts" -ForegroundColor DarkGray
Write-Host "=====================================================" -ForegroundColor DarkGray

foreach ($svc in $services) {
    if (Test-PortListening $svc.Port) {
        Write-Host " [SKIP] $($svc.Name) (Port $($svc.Port)) dang chay san." -ForegroundColor DarkYellow
        continue
    }

    $svcPath = Join-Path $root "backend\$($svc.Name)"
    $jar = Get-ChildItem -Path (Join-Path $svcPath "target") -Filter "*.jar" -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -notlike "*.original" } |
        Sort-Object LastWriteTime -Descending |
        Select-Object -First 1

    if ($jar) {
        $cmd = "`$host.UI.RawUI.WindowTitle = '$($svc.Name) :$($svc.Port)'; Set-Location '$svcPath'; java $jvmOpts -jar '$($jar.FullName)'"
        $mode = "JAR"
    } else {
        $cmd = "`$host.UI.RawUI.WindowTitle = '$($svc.Name) :$($svc.Port)'; Set-Location '$svcPath'; .\mvnw.cmd spring-boot:run -o '-Dmaven.test.skip=true' '-Daether.syncContext.named.factory=noop' '-Dspring-boot.run.jvmArguments=$jvmOpts'"
        $mode = "mvnw -o"
    }

    Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", $cmd -WindowStyle Minimized
    Write-Host " [OK]   $($svc.Name) (Port $($svc.Port)) - che do: $mode" -ForegroundColor Green
    Start-Sleep -Seconds $svc.Wait
}

$frontendPath = Join-Path $root "frontend"
if (Test-PortListening 5173) {
    Write-Host " [SKIP] frontend ReactJS (Port 5173) dang chay san." -ForegroundColor DarkYellow
} else {
    $feCmd = "`$host.UI.RawUI.WindowTitle = 'frontend :5173'; Set-Location '$frontendPath'; npm.cmd run dev"
    Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", $feCmd -WindowStyle Minimized
    Write-Host " [OK]   frontend ReactJS (Port 5173)" -ForegroundColor Green
}

Write-Host ""
Write-Host "Hoan tat! Cac cua so da duoc thu nho duoi thanh taskbar." -ForegroundColor Yellow
Write-Host "Truy cap: http://localhost:5173" -ForegroundColor Cyan
Write-Host "De tat tat ca service: .\stop-all.ps1" -ForegroundColor DarkGray
