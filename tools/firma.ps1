# Firma l'app sul PC. La chiave resta fuori dal repository e la password la scrivi solo tu.
# Uso: powershell -ExecutionPolicy Bypass -File tools/firma.ps1            (chiave vera: la crea la prima volta)
#      powershell -ExecutionPolicy Bypass -File tools/firma.ps1 -Prova     (chiave usa e getta, per le prove)
param([switch]$Prova)
$ErrorActionPreference = 'Stop'
$cartella = Join-Path (Split-Path -Parent $PSScriptRoot) 'firma'
$java = @("$env:ProgramFiles\Android\Android Studio\jbr\bin", "$env:JAVA_HOME\bin") | Where-Object { Test-Path "$_\keytool.exe" } | Select-Object -First 1
if (-not $java) { throw 'Non trovo Java: serve Android Studio.' }
if ($Prova) { $chiave = Join-Path $env:TEMP 'social-connect-prova.jks'; $parola = @('-storepass', 'prova-prova'); $firma = @('--ks-pass', 'pass:prova-prova'); $jar = @('-storepass', 'prova-prova'); $nome = 'prova' }
else { $chiave = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Chiavi Social Connect\social-connect.jks'; $parola = @(); $firma = @(); $jar = @(); $nome = 'rilascio' }

if (-not (Test-Path $chiave)) {
    New-Item -ItemType Directory -Force (Split-Path -Parent $chiave) | Out-Null
    Write-Host "Creo la chiave in: $chiave"
    Write-Host 'Scegli una password lunga e conservala: senza, non potrai piu'' aggiornare l''app.'
    & "$java\keytool.exe" -genkeypair -keystore $chiave -alias social-connect -keyalg RSA -keysize 4096 -validity 10950 -dname 'CN=Social Connect' @parola
    if ($LASTEXITCODE) { throw 'Chiave non creata.' }
}
$apk = Join-Path $cartella "social-connect-$nome.apk"; $aab = Join-Path $cartella "social-connect-$nome.aab"
& "$java\java.exe" -jar "$cartella\apksigner.jar" sign --ks $chiave --ks-key-alias social-connect @firma --out $apk "$cartella\da-firmare.apk"
if ($LASTEXITCODE) { throw 'APK non firmato.' }
& "$java\java.exe" -jar "$cartella\apksigner.jar" verify --print-certs $apk | Select-String 'SHA-256'
if ($LASTEXITCODE) { throw 'Firma non valida.' }
& "$java\jarsigner.exe" -keystore $chiave -signedjar $aab @jar "$cartella\da-firmare.aab" social-connect | Select-String 'jar signed|firmato'
if ($LASTEXITCODE) { throw 'File per Google Play non firmato.' }
Remove-Item "$apk.idsig" -ErrorAction SilentlyContinue
Write-Host "Fatto:`n  $apk`n  $aab"
