$ErrorActionPreference='Stop'
$envFile=Join-Path $PSScriptRoot 'Server\.env'
if(!(Test-Path -LiteralPath $envFile)){throw 'Run Setup-TripCraft.cmd first.'}
$secure=Read-Host 'Paste your Geoapify API key (hidden)' -AsSecureString
$ptr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
$previous=$env:GEOAPIFY_API_KEY
try {
 $key=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr).Trim()
 if($key -notmatch '^[A-Za-z0-9_.-]{16,200}$'){throw 'Invalid key format.'}
 $env:GEOAPIFY_API_KEY=$key
 & node.exe (Join-Path $PSScriptRoot 'Server\scripts\check-geoapify.mjs') --verify-key
 if($LASTEXITCODE -ne 0){throw 'Verification failed; existing .env not modified.'}
 $lines=@(Get-Content -LiteralPath $envFile | Where-Object {$_ -notmatch '^\s*(?:export\s+)?GEOAPIFY_API_KEY\s*='})
 $lines += "GEOAPIFY_API_KEY=$key"
 [IO.File]::WriteAllLines($envFile,[string[]]$lines,(New-Object System.Text.UTF8Encoding($false)))
 Write-Host 'Geoapify verified and saved. Restart the backend.' -ForegroundColor Green
} finally {
 [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
 $secure.Dispose();$key=$null;$env:GEOAPIFY_API_KEY=$previous
}
