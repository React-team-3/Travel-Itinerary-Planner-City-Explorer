param([string]$ProjectRoot=$PSScriptRoot)
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath $ProjectRoot).Path
if(!(Test-Path -LiteralPath (Join-Path $root 'Client\dist\index.html')) -or !(Test-Path -LiteralPath (Join-Path $root 'Server\.env'))){throw 'Run the installer successfully before launch.'}
$busy=@(Get-NetTCPConnection -LocalPort 5000,5173 -State Listen -ErrorAction SilentlyContinue)
if($busy.Count){$busy|Select-Object LocalPort,OwningProcess|Format-Table;throw 'Ports already occupied. Stop the old TripCraft windows. No process killed.'}
Start-Process powershell.exe -WorkingDirectory (Join-Path $root 'Server') -ArgumentList '-NoExit','-Command','npm.cmd run start'
$ready=$false
for($i=0;$i -lt 25;$i++){try{$r=Invoke-RestMethod -Uri 'http://localhost:5000/api/v1/health/db' -TimeoutSec 4;if($r.success -and $r.data.status -eq 'ok'){$ready=$true;break}}catch{};Start-Sleep -Seconds 1}
if(!$ready){throw 'Backend/database health check failed. See server window. Frontend not started.'}
Start-Process powershell.exe -WorkingDirectory (Join-Path $root 'Client') -ArgumentList '-NoExit','-Command','npm.cmd run preview -- --host localhost --port 5173 --strictPort'
$webReady=$false
for($i=0;$i -lt 15;$i++){try{$r=Invoke-WebRequest -Uri 'http://localhost:5173/api/v1/health/db' -UseBasicParsing -TimeoutSec 4;if($r.StatusCode -eq 200 -and ($r.Content|ConvertFrom-Json).data.status -eq 'ok'){$webReady=$true;break}}catch{};Start-Sleep -Seconds 1}
if(!$webReady){throw 'Frontend preview/proxy health check failed. See both terminal windows.'}
Write-Host 'Backend/database and frontend proxy responded successfully.' -ForegroundColor Green
Start-Process 'http://localhost:5173/dashboard'
