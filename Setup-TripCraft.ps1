$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
function Run-Npm {
    param([Parameter(ValueFromRemainingArguments=$true)][string[]]$Arguments)
    & npm.cmd @Arguments
    if ($LASTEXITCODE -ne 0) { throw "npm command failed: $Arguments" }
}
Set-Location $root
& node --version
if ($LASTEXITCODE -ne 0) { throw 'Install a compatible Node.js version first.' }
$envFile = Join-Path $root 'Server\.env'
# Reuse only after explicit selection; never print secrets.
if (!(Test-Path -LiteralPath $envFile)) {
    $names = @('TripCraft-Global-Map-Engine-Full','TripCraft-Gemini-Test-Fixed','TripCraft-Connected-Intelligence-Gemini-Full','TripCraft-Connected-Intelligence-Full','TripCraft-Final-Bilingual-Source','TripCraft-Integrated')
    $folders = @('D:\Downloads', (Join-Path $HOME 'Downloads'), (Split-Path (Split-Path $root -Parent) -Parent)) | Select-Object -Unique
    $candidates = @(
        foreach ($folder in $folders) {
            foreach ($name in $names) {
                $candidate = Join-Path (Join-Path $folder $name) 'TripCraft\Server\.env'
                if (Test-Path -LiteralPath $candidate -PathType Leaf) { Get-Item -LiteralPath $candidate -Force }
            }
        }
    ) | Sort-Object FullName -Unique | Sort-Object LastWriteTime -Descending
    $candidates = @($candidates)
    if ($candidates.Count -gt 0) {
        Write-Host 'Existing configurations found (paths only). Select DEVELOPMENT configuration only:'
        for ($i=0; $i -lt $candidates.Count; $i++) { Write-Host ('[{0}] {1}' -f ($i+1),$candidates[$i].FullName) }
        $answer = Read-Host 'Type REUSE for the most recent, a number to choose, or Enter to create new configuration'
        $choice = -1
        if ($answer -ceq 'REUSE') { $choice=0 }
        elseif ($answer -match '^\d{1,3}$') { $choice=([int]$answer)-1; if ($choice -lt 0 -or $choice -ge $candidates.Count) { throw 'Invalid configuration selection.' } }
        elseif ($answer -ne '') { throw 'Unknown option.' }
        if ($choice -ge 0) {
            Write-Host ('Selected: '+$candidates[$choice].FullName)
            if ((Read-Host 'Type DEV to confirm this is a development database configuration') -cne 'DEV') { throw 'Configuration not copied.' }
            Copy-Item -LiteralPath $candidates[$choice].FullName -Destination $envFile -ErrorAction Stop
        }
    }
}
if (!(Test-Path $envFile)) {
    Write-Host 'Use a NEW development Neon/PostgreSQL database, not production.'
    $db = Read-Host 'Paste PostgreSQL connection string'
    if ($db -notmatch '^postgres(ql)?://') { throw 'Invalid PostgreSQL connection string.' }
    $secret = & node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
    if ($LASTEXITCODE -ne 0) { throw 'Cannot generate JWT secret.' }
    @("DATABASE_URL=`"$db`"", "JWT_SECRET=$secret", 'NODE_ENV=development', 'PORT=5000', 'CORS_ORIGINS=http://localhost:5173', 'EMAIL_DRIVER=console', 'STORAGE_DRIVER=local') | Set-Content -Path $envFile -Encoding ASCII
} else {
    Write-Host 'Existing Server/.env preserved. Ensure JWT_SECRET is present and database is for development.'
}
Push-Location (Join-Path $root 'Server')
try {
    Run-Npm ci
    Run-Npm run db:generate
    Run-Npm run test:domain
    Run-Npm test
} finally { Pop-Location }
Push-Location (Join-Path $root 'Client')
try {
    Run-Npm ci
    & node.exe --test tests/map-routing.test.mjs tests/i18n.test.mjs tests/city-presentation.test.mjs tests/intelligence.test.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Client tests failed.' }
    Run-Npm run build
} finally { Pop-Location }
Push-Location (Join-Path $root 'Server')
try {
    $answer = Read-Host 'Apply migrations to the database configured in Server/.env? Type DEV to confirm'
    if ($answer -cne 'DEV') { throw 'Migrations not executed. Setup stopped safely.' }
    Run-Npm run db:migrate
    if ((Read-Host 'Type DEMO to create sample account or Enter to skip') -ceq 'DEMO') {
        $previous=$env:TRIPCRAFT_SEED_CONFIRM
        try { $env:TRIPCRAFT_SEED_CONFIRM='DEV'; Run-Npm exec -- tsx scripts/seed-demo.mjs } finally { $env:TRIPCRAFT_SEED_CONFIRM=$previous }
    }
} finally { Pop-Location }
Write-Host 'Setup succeeded.' -ForegroundColor Green
if ((Read-Host 'Type AI to configure and verify Gemini now or Enter to skip') -ceq 'AI') {
    try { & (Join-Path $root 'Configure-Gemini.ps1') } catch { Write-Warning 'Gemini setup did not complete. Run Configure-Gemini.cmd to retry. The base application setup is complete.' }
}
if ((Read-Host 'Type MAP to configure and verify Geoapify or Enter to skip') -ceq 'MAP') {
    try { & (Join-Path $root 'Configure-Geoapify.ps1') } catch { Write-Warning 'Geoapify verification failed. Run Configure-Geoapify.cmd to retry. Existing configuration preserved.' }
}
if ((Read-Host 'Type START to launch or Enter to finish') -ceq 'START') {
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'Start-TripCraft.ps1')
    if ($LASTEXITCODE -ne 0) { throw 'Launch failed.' }
}
