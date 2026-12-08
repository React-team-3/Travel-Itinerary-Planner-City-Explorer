$ErrorActionPreference = 'Stop'
$envFile = Join-Path $PSScriptRoot 'Server\.env'
if (!(Test-Path -LiteralPath $envFile)) { throw 'Run Setup-TripCraft.cmd first to create Server/.env.' }
$model = Read-Host 'Gemini model (Enter for gemini-3.5-flash-lite)'
if ([string]::IsNullOrWhiteSpace($model)) { $model = 'gemini-3.5-flash-lite' }
$model = $model.Trim() -replace '^models/', ''
if ($model -notmatch '^gemini-[a-zA-Z0-9.-]+$') { throw 'Invalid model name.' }
$secure = Read-Host 'Paste your NEW Gemini API key (hidden; do not share it)' -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
$previousKey = $env:GEMINI_API_KEY
$previousModel = $env:GEMINI_MODEL
try {
    $key = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr).Trim()
    if ($key -notmatch '^[A-Za-z0-9_.-]{20,200}$') { throw 'Invalid key format.' }
    $env:GEMINI_API_KEY = $key
    $env:GEMINI_MODEL = $model
    & node.exe (Join-Path $PSScriptRoot 'Server\scripts\check-gemini.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'Gemini check failed. Existing configuration has not been changed.' }
    $lines = @(Get-Content -LiteralPath $envFile | Where-Object { $_ -notmatch '^\s*(?:export\s+)?GEMINI_(API_KEY|MODEL)\s*=' })
    $lines += "GEMINI_API_KEY=$key"
    $lines += "GEMINI_MODEL=$model"
    [IO.File]::WriteAllLines($envFile, [string[]]$lines, (New-Object System.Text.UTF8Encoding($false)))
    Write-Host 'Gemini configured successfully. Restart the backend to activate.' -ForegroundColor Green
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    $secure.Dispose()
    $key = $null
    $env:GEMINI_API_KEY = $previousKey
    $env:GEMINI_MODEL = $previousModel
}
