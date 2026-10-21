# Guide SonarQube local

Ce projet utilise SonarQube Community Build en local pour analyser l'API C# et le client TypeScript/TSX.

## Démarrer SonarQube

Ouvrir PowerShell et exécuter :

```powershell
$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot'
& 'C:\Outils\SonarQube\sonarqube-26.3.0.120487\bin\windows-x86-64\StartSonar.bat'
```

Attendre que le serveur soit disponible, puis ouvrir [SonarQube](http://localhost:9000).

Pour vérifier son état :

```powershell
(Invoke-WebRequest -UseBasicParsing http://localhost:9000/api/system/status).Content
```

Le résultat attendu contient `"status":"UP"`.

## Préparer le jeton

Dans SonarQube : **Mon compte** → **Sécurité** → **Générer un jeton**.

Le jeton doit rester dans la session PowerShell et ne doit jamais être ajouté au dépôt :

```powershell
$env:SONAR_TOKEN = 'COLLER_LE_JETON_ICI'
```

## Relancer l'analyse complète

Le dépôt contient un script PowerShell qui automatise le cycle SonarQube :

```powershell
.\scripts\Analyser-Sonar.ps1
```

Le script lit le jeton uniquement depuis `SONAR_TOKEN`. Les variables facultatives `SONAR_HOST_URL` et `SONAR_JAVA_PATH` permettent de personnaliser le serveur et Java.

Fermer l'API avant la compilation pour éviter qu'elle ne verrouille ses fichiers de sortie, puis exécuter ces commandes depuis la racine du dépôt :

```powershell
dotnet-sonarscanner begin `
  /k:"alphaBookydou" `  ²
  /n:"alphaBookydou" `
  /d:sonar.host.url="http://localhost:9000" `
  /d:sonar.token="$env:SONAR_TOKEN" `
  /d:sonar.scanner.skipJreProvisioning=true `
  /d:sonar.scanner.javaExePath="C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot\bin\java.exe"

dotnet build Bookydou.slnx --no-restore

dotnet-sonarscanner end /d:sonar.token="$env:SONAR_TOKEN"
```

Une analyse réussie affiche `ANALYSIS SUCCESSFUL` et fournit un lien vers le tableau de bord :

<http://localhost:9000/dashboard?id=alphaBookydou>

Après traitement par SonarQube, les problèmes sont visibles dans **Issues**, et les indicateurs dans **Overview**.

## Fin de session

Supprimer le jeton de la session PowerShell :

```powershell
Remove-Item Env:\SONAR_TOKEN
```

Le dossier `.sonarqube` créé temporairement par le scanner est ignoré par Git. Il ne doit pas être versionné.

## Points à surveiller

- Si le build échoue avec un fichier verrouillé, vérifier qu'aucun processus `Bookydou.Api` ou débogueur ne l'utilise.
- La couverture reste à `0 %` tant qu'aucun rapport de couverture n'est fourni à SonarQube.
- Une modification du code doit être suivie d'une nouvelle analyse pour actualiser le tableau de bord.
