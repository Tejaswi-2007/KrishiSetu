
$ErrorActionPreference = "Stop"

$Root = "C:\Users\tejas\Downloads\Final"
$Backend = Join-Path $Root "backend"
$Frontend = Join-Path $Root "frontend"

# Verify required folders
if (!(Test-Path "$Backend\.venv\Scripts\Activate.ps1")) {
    Write-Host "Backend virtual environment not found!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit
}

if (!(Test-Path "$Frontend\package.json")) {
    Write-Host "Frontend package.json not found!" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit
}

# Start FastAPI backend in a separate window
$BackendCommand = "Set-Location '$Backend'; & '.\.venv\Scripts\Activate.ps1'; python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

Start-Process powershell.exe -ArgumentList @(
    "-NoExit",
    "-ExecutionPolicy", "Bypass",
    "-Command", $BackendCommand
)

# Start React/Vite frontend in a separate window
$FrontendCommand = "Set-Location '$Frontend'; npm run dev"

Start-Process powershell.exe -ArgumentList @(
    "-NoExit",
    "-ExecutionPolicy", "Bypass",
    "-Command", $FrontendCommand
)

Write-Host "KrishiSetu startup commands launched." -ForegroundColor Green
Write-Host "Backend: http://127.0.0.1:8000"
Write-Host "API Docs: http://127.0.0.1:8000/api/docs"
Write-Host "Check the frontend terminal for its URL."
