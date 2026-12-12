$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$services = @(
    @{ Name = "product-service"; Port = 8081 },
    @{ Name = "order-service"; Port = 8082 },
    @{ Name = "customer-service"; Port = 8083 },
    @{ Name = "inventory-service"; Port = 8084 },
    @{ Name = "payment-service"; Port = 8085 },
    @{ Name = "employee-service"; Port = 8086 },
    @{ Name = "promotion-service"; Port = 8087 },
    @{ Name = "notification-service"; Port = 8088 }
)

Write-Host "Dang khoi dong 8 Microservices (moi service chay trong cua so rieng)..." -ForegroundColor Cyan

foreach ($svc in $services) {
    $svcPath = Join-Path $root "backend\$($svc.Name)"
    Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "cd '$svcPath'; .\mvnw.cmd spring-boot:run" -WindowStyle Normal
    Write-Host " -> Da mo $($svc.Name) (Port $($svc.Port))" -ForegroundColor Green
    Start-Sleep -Seconds 2
}

$frontendPath = Join-Path $root "frontend"
Start-Process -FilePath "powershell.exe" -ArgumentList "-NoExit", "-Command", "cd '$frontendPath'; npm.cmd run dev" -WindowStyle Normal
Write-Host " -> Da mo frontend ReactJS (Port 5173)" -ForegroundColor Green
Write-Host "`nHoan tat! Doi khoang 15-30 giay de Spring Boot khoi dong xong roi truy cap http://localhost:5173" -ForegroundColor Yellow
