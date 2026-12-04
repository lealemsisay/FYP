param(
    [switch]$Warmup
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Test-Path ".venv")) {
    Write-Host "Creating Python virtual environment..." -ForegroundColor Green
    python -m venv .venv
    & ".\.venv\Scripts\python.exe" -m pip install --upgrade pip
    & ".\.venv\Scripts\python.exe" -m pip install -r requirements.txt
}

$env:PYTHONPATH = $PSScriptRoot
if ($Warmup) {
    Write-Host "Warming up the model..." -ForegroundColor Green
    & ".\.venv\Scripts\python.exe" -c "from main import load_model; m=load_model(); print('Loaded', m.get_sentence_embedding_dimension(), 'dimensions')"
}

Write-Host "Starting Edlegna AI service on http://127.0.0.1:8001" -ForegroundColor Green
& ".\.venv\Scripts\python.exe" -m uvicorn main:app --host 127.0.0.1 --port 8001
