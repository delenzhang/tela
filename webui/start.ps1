$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
Write-Host "Starting Tela Prompt Studio on http://127.0.0.1:7860/"
python .\server.py
