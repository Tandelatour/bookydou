[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$racineProjet = Split-Path -Parent $PSScriptRoot
$jeton = [Environment]::GetEnvironmentVariable('SONAR_TOKEN')
$urlSonar = if ($env:SONAR_HOST_URL) { $env:SONAR_HOST_URL } else { 'http://localhost:9000' }
$cheminJava = if ($env:SONAR_JAVA_PATH) { $env:SONAR_JAVA_PATH } else { 'C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot\bin\java.exe' }

if ([string]::IsNullOrWhiteSpace($jeton)) {
    throw 'La variable SONAR_TOKEN est absente. Configure-la avec : $env:SONAR_TOKEN = ''votre-jeton-local'''
}

if (-not (Get-Command dotnet-sonarscanner -ErrorAction SilentlyContinue)) {
    throw 'dotnet-sonarscanner est introuvable. Installe-le avec : dotnet tool install --global dotnet-sonarscanner'
}

Push-Location $racineProjet
$analyseDemarree = $false
$compilationReussie = $false
try {
    & dotnet-sonarscanner begin `
        /k:'alphaBookydou' `
        /n:'alphaBookydou' `
        "/d:sonar.host.url=$urlSonar" `
        "/d:sonar.token=$jeton" `
        '/d:sonar.scanner.skipJreProvisioning=true' `
        "/d:sonar.scanner.javaExePath=$cheminJava"
    if ($LASTEXITCODE -ne 0) { throw "Échec de l'étape SonarQube begin (code $LASTEXITCODE)." }
    $analyseDemarree = $true

    & dotnet build Bookydou.slnx --no-restore
    if ($LASTEXITCODE -ne 0) { throw "Échec de la compilation (code $LASTEXITCODE)." }
    $compilationReussie = $true
}
finally {
    try {
        if ($analyseDemarree) {
            & dotnet-sonarscanner end "/d:sonar.token=$jeton"
            if ($LASTEXITCODE -ne 0 -and $compilationReussie) { throw "Échec de l'étape SonarQube end (code $LASTEXITCODE)." }
        }
    }
    finally {
        Pop-Location
    }
}

Write-Host "Analyse terminée : $urlSonar/dashboard?id=alphaBookydou"
