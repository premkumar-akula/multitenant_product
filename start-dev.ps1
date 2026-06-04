# Start backend + frontend (requires Node.js 20+)
$ErrorActionPreference = "Stop"

function Require-Node {
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host ""
    Write-Host "Node.js is not installed or not on PATH." -ForegroundColor Red
    Write-Host "Install LTS from: https://nodejs.org/ then reopen this terminal." -ForegroundColor Yellow
    exit 1
  }
}

$root = $PSScriptRoot
Require-Node

if (-not (Test-Path "$root\backend\node_modules")) {
  Write-Host "Installing backend dependencies..."
  Push-Location "$root\backend"
  npm install
  Pop-Location
}

if (-not (Test-Path "$root\frontend\node_modules")) {
  Write-Host "Installing frontend dependencies..."
  Push-Location "$root\frontend"
  npm install
  Pop-Location
}

if (-not (Test-Path "$root\backend\.env")) {
  Write-Host ""
  Write-Host "Missing backend\.env — copy from backend\.env.example and set DATABASE_URL + JWT_SECRET." -ForegroundColor Yellow
  exit 1
}

Write-Host "Starting API on http://localhost:4000 ..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\backend'; npm run dev"

Start-Sleep -Seconds 2

Write-Host "Starting UI on http://localhost:5173 ..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\frontend'; npm run dev"

Write-Host ""
Write-Host "Open http://localhost:5173 in your browser when Vite shows 'ready'." -ForegroundColor Green
