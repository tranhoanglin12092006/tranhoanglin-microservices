Write-Host "Dang dung tat ca cac tien trinh Java (Spring Boot) va Node (Vite)..." -ForegroundColor Yellow
Get-Process -Name "java" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Write-Host "Da dung xong!" -ForegroundColor Green
