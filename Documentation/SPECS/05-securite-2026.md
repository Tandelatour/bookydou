# 05 - Spécification de sécurité 2026

## Objet et niveau cible

Cette spécification définit le socle de sécurité requis pour Bookydou avant une mise en production publique. Elle sert à la fois de liste de corrections et de critères d'acceptation pour les évolutions futures.

La cible est OWASP ASVS 5.0 niveau 1 pour l'ensemble de l'application, avec les contrôles du niveau 2 pertinents pour l'authentification, les données personnelles, les téléversements, les API et l'administration de l'hébergement. Les exigences légales applicables (notamment RGPD) restent à préciser avec le responsable de traitement ; ce document n'est pas un avis juridique.

## Périmètre et méthode de l'audit

Audit statique réalisé le 9 septembre 2026 sur le dépôt `alpha-bookydou` : API ASP.NET Core/.NET 10, client React/Vite, conteneurs Docker et fichiers de déploiement versionnés.

Contrôles effectués : revue des routes, des contrôles d'accès et des flux d'authentification ; recherche de secrets versionnés ; inspection des configurations HTTP, CORS, cookies, clés de protection des données et téléversements ; audit des dépendances.

- `dotnet list bookydou-api/Bookydou.Api.csproj package --vulnerable --include-transitive` : une vulnérabilité élevée confirmée.
- `yarn audit --groups dependencies --json` : une vulnérabilité élevée confirmée.
- Aucun test nouveau ni modification fonctionnelle n'a été réalisé dans cet audit.

Limites : les variables de l'hébergeur, la configuration Vercel/GitLab distante, le réseau, la base de production et les permissions d'exploitation n'étaient pas accessibles. Les exigences qui en dépendent sont donc à valider au moment du déploiement.

## Décisions d'architecture obligatoires

- L'API utilise une authentification par cookie : le client et l'API doivent être servis sous un même site contrôlé par Bookydou, en HTTPS uniquement. Les origines CORS autorisées doivent être nominatives et minimales.
- Aucun secret ne doit se trouver dans Git, une image Docker, une variable `VITE_*`, les journaux applicatifs ou une réponse HTTP. Les secrets de production sont injectés par l'hébergeur et font l'objet d'une rotation documentée.
- Les routes privées appliquent le principe du moindre privilège : l'authentification seule n'est jamais une justification suffisante lorsqu'une ressource appartient à une collection, un utilisateur ou un rôle.
- Les données reçues, notamment les fichiers et les URL d'images, sont non fiables jusqu'à validation côté serveur.
- Une mise à jour de dépendance corrigeant une vulnérabilité critique ou élevée est traitée avant la prochaine mise en production, sauf exception documentée avec mesure compensatoire et date d'expiration.

## Constats et plan de correction

| Priorité | Constat vérifié | Risque | Correction exigée |
|---|---|---|---|
| Élevée | `Microsoft.OpenApi` 2.0.0 est une dépendance transitive vulnérable (`GHSA-v5pm-xwqc-g5wc`). | Exposition via le composant OpenAPI, y compris si l'interface n'est active qu'en développement. | Mettre à jour le paquet parent qui l'apporte, ou référencer une version corrigée compatible ; relancer l'audit NuGet et ne livrer que sans alerte critique/élevée non justifiée. |
| Élevée | `react-router` 7.18.1 est vulnérable (`GHSA-qwww-vcr4-c8h2`), résolu via `react-router-dom`. Le correctif minimal est 7.18.2. | Contournement CSRF dans des chemins RSC instables. Le dépôt n'utilise pas les API RSC instables identifiées, ce qui réduit l'exploitabilité, sans supprimer l'obligation de mise à jour. | Mettre `react-router-dom` à au moins 7.18.2 (et conserver les paquets React Router alignés), régénérer le verrouillage puis relancer `yarn audit`. |
| Élevée | Aucun limiteur de débit n'est configuré pour l'inscription, la connexion, la recherche externe, les invitations ou les téléversements. | Brute force de mots de passe, création automatisée de comptes, saturation de l'API et consommation abusive des quotas Google Books/Open Library/BnF. | Ajouter `AddRateLimiter`/`UseRateLimiter`, avec des politiques distinctes par IP et compte : connexion/inscription strictes, recherche externe limitée, téléversement limité. Renvoyer `429` et `Retry-After`. Le proxy doit fournir une IP client fiable avant d'utiliser celle-ci comme clé. |
| Élevée | Les mots de passe acceptent 6 caractères au minimum et sont plafonnés à 50 caractères. | Mots de passe trop faciles à deviner et impossibilité d'utiliser certaines phrases de passe ou gestionnaires de mots de passe. | Exiger au moins 12 caractères, supprimer ou augmenter fortement la borne maximale, accepter Unicode et espaces, bloquer les mots de passe divulgués via un contrôle préservant la confidentialité (k-anonymity ou service interne). Conserver le hachage Identity et le re-hachage à la connexion. |
| Élevée | Les images de profil et de couverture sont validées avec le seul `Content-Type` transmis par le client. | Un fichier non image ou une image malveillante/volumineuse peut être stocké et resservi sous un type d'image déclaré. | Contrôler les octets et décoder réellement JPEG/PNG/WebP côté serveur ; imposer dimensions, nombre de pixels et mémoire maximale ; réencoder vers un format sûr avant stockage ; renvoyer `X-Content-Type-Options: nosniff`. |
| Élevée | `POST /api/livres/{livreId}/image` n'a pas de limite de taille au niveau de la requête, contrairement à l'image de profil. La limite de 5 Mo n'est vérifiée qu'après réception du fichier. | Déni de service par corps multipart très volumineux (mémoire, disque temporaire, bande passante). | Ajouter `RequestSizeLimit` et `RequestFormLimits` à 5 Mo, ainsi qu'une limite globale Kestrel/reverse proxy cohérente. Appliquer une limite de débit sur cette route. |
| Élevée | Les clés ASP.NET Data Protection qui protègent les cookies sont persistées en base (`PersistKeysToDbContext`) sans protection explicite au repos. | Une lecture de la table des clés permet potentiellement de déchiffrer ou forger des cookies protégés. | Protéger la clé de chiffrement des clés avec un KMS/coffre de secrets ou un certificat hors base ; isoler le compte SQL de l'application ; chiffrer les sauvegardes ; définir un `ApplicationName` stable et une procédure de rotation/révocation. |
| Élevée | La chaîne de connexion MySQL ne force pas TLS (`SslMode` et validation de certificat absents). | Identifiants et données peuvent être interceptés si la base est distante ou si le réseau est compromis. | Imposer `SslMode=VerifyFull` (ou l'équivalent fournisseur), déployer l'autorité de certification attendue et refuser un démarrage de production sans TLS base de données. |
| Moyenne | Aucun en-tête de sécurité n'est défini par l'API ou nginx : CSP, `frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS. | La surface d'attaque XSS, clickjacking, fuite de référent et abus des capacités navigateur est plus large que nécessaire. | Définir au reverse proxy une CSP restrictive compatible avec Vite construit, `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimal (caméra uniquement quand nécessaire) et HSTS sur le domaine final HTTPS. Valider d'abord en `Content-Security-Policy-Report-Only`. |
| Moyenne | `AllowedHosts` vaut `*`. Les en-têtes transférés sont activés par variable d'environnement, sans configuration versionnée des proxys connus. | Risques de Host-header injection et de mauvaise reconstruction de l'origine/HTTPS si le proxy est mal configuré. | Restreindre `AllowedHosts` aux domaines réellement publiés ; configurer explicitement les proxy/réseaux de confiance et appeler les en-têtes transférés avant redirection HTTPS, CORS et authentification. Vérifier ce comportement sur Vercel. |
| Moyenne | Les sessions « se souvenir de moi » durent 30 jours ; un changement de mot de passe ne révoque pas les autres cookies déjà émis et aucune réauthentification n'est imposée pour changer le mot de passe ou supprimer le compte. | Persistance d'une session volée et actions sensibles réalisées depuis une session ancienne. | Introduire un identifiant/version de session vérifié à chaque requête ou un mécanisme de révocation ; invalider toutes les sessions au changement de mot de passe ; exiger le mot de passe actuel ou une réauthentification récente pour suppression de compte et changement d'adresse e-mail. |
| Moyenne | Il n'existe pas de journal d'événements de sécurité. Le journal JSONL de recherches conserve les termes et résultats localement, sans rétention ni protection définies. | Détection et investigation insuffisantes ; conservation indéfinie de données potentiellement personnelles ou sensibles. | Journaliser de façon structurée les succès/échecs d'authentification, verrouillages, changements de mot de passe, invitations, modifications de rôles, suppressions et erreurs d'autorisation. Ne jamais journaliser mots de passe, cookies, secrets ou corps complets. Définir accès restreint, rotation, rétention et effacement. |
| Moyenne | L'accès aux livres et à leurs couvertures est accordé à tout utilisateur authentifié, sans contrôle de rattachement à une collection accessible. La modification d'une fiche livre est également globale. | Tout compte peut consulter, altérer ou téléverser une couverture pour une fiche partagée, si le catalogue n'est pas volontairement commun et modérable. | Décider explicitement le modèle : catalogue commun modéré (rôle de modération, traçabilité, révision) ou livres privés (vérification d'accès via collection). Dans les deux cas, centraliser la règle d'autorisation et l'appliquer à lecture, modification et image. |
| Moyenne | Les URL externes de couverture sont seulement limitées en longueur. | Chargement client de contenus tiers, fuite d'adresse IP/référent, traçage et disponibilité dépendante d'un tiers. | N'accepter que `https`, interdire hôtes privés et schémas non HTTP ; idéalement télécharger, valider et servir l'image via un stockage contrôlé, ou afficher les couvertures externes sans référent avec une liste d'hôtes autorisés. |
| Faible | `/api/health` est public et divulgue le nom du service. | Aide mineure à la reconnaissance de la cible. | Retourner un statut minimal, ne pas exposer version, dépendances, environnement ni erreur détaillée. Protéger la sonde détaillée par réseau interne ; le comportement développement actuel est acceptable seulement hors production. |
| Faible | L'inscription remonte des conflits d'unicité et les invitations signalent si un login existe. | Énumération limitée d'adresses e-mail/logins. | Conserver le message générique à la connexion ; choisir si l'inscription doit aussi être générique. Limiter fortement les invitations et ne pas exposer de recherche d'utilisateurs hors d'un flux autorisé. |

Les statuts « élevée » et « moyenne » sont des constats de code ou de configuration versionnée. La priorité finale peut augmenter selon la nature des données stockées, le nombre d'utilisateurs et l'exposition réelle de la base de données.

## Exigences de sécurité à intégrer au produit

### Authentification et sessions

- Tous les cookies d'authentification sont `HttpOnly`, `Secure`, avec un chemin minimal, sans attribut `Domain` partagé, et `SameSite=Lax` ou `Strict` selon la compatibilité OAuth validée.
- Toute route qui modifie l'état et repose sur un cookie vérifie la provenance : politique CORS nominative, contrôle `Origin`/`Sec-Fetch-Site` et, si des formulaires multipart restent utilisés, protection antiforgery adaptée à la SPA.
- La connexion renvoie exactement le même message pour un compte inconnu, supprimé ou un mot de passe erroné. Les délais de réponse ne doivent pas révéler l'existence d'un compte de manière exploitable.
- Après cinq échecs rapprochés par compte et IP, appliquer un ralentissement progressif ; ne pas verrouiller indéfiniment un compte de façon attaquable.
- Prévoir, avant toute fonction de récupération, un jeton aléatoire à usage unique, stocké haché, expirant rapidement, avec réponse générique et limitation de débit.
- Google et Microsoft utilisent les flux OAuth/OIDC autorisés, un état anti-CSRF, des URI de retour exactes HTTPS et des secrets séparés par environnement. Les redirections applicatives restent sur liste blanche ; c'est déjà le cas du paramètre `retour` actuel.

### Autorisation et données

- Chaque accès par identifiant vérifie l'appartenance, le rôle et l'état non supprimé de la ressource côté serveur. Le contrôle de route côté client ne constitue pas une barrière de sécurité.
- Les rôles de collection sont contrôlés sur chaque action ; un gestionnaire ne peut pas retirer le propriétaire ni élever des privilèges au-delà de la politique décidée.
- Les requêtes EF Core restent paramétrées ; tout SQL brut futur doit utiliser paramètres, comptes SQL au moindre privilège et revue dédiée.
- Les données de profil, de lecture et de partage ne sont accessibles qu'aux personnes concernées. Toute nouvelle donnée personnelle documente finalité, base légale, durée de conservation et procédure d'effacement/export.

### API, entrées et fichiers

- Toutes les entrées disposent de limites de taille, de nombre d'éléments, de pagination et de délais. Les listes ne doivent jamais devenir non bornées.
- Les chaînes affichées sont rendues comme texte par défaut ; l'usage de `dangerouslySetInnerHTML`, HTML riche ou URL navigable issue d'un tiers nécessite une revue de sécurité et une neutralisation contextuelle.
- Les téléversements sont limités par requête, type réel, dimensions et taux ; ils sont stockés hors chemin exécutable/public si le stockage sort de la base. Les fichiers et miniatures sont servis avec type strict et sans exécution.
- Les appels sortants utilisent des URL de base figées dans la configuration, des délais, des limites de taille de réponse, et ne doivent jamais recevoir une URL arbitraire de l'utilisateur (prévention SSRF).

### Exploitation et chaîne de livraison

- HTTPS est obligatoire de l'utilisateur au proxy et du proxy à la cible lorsque l'infrastructure le permet. Redirection HTTP, HSTS et certificats sont vérifiés sur le domaine réel.
- La base, les sauvegardes, journaux et stockage d'images sont chiffrés au repos ; les accès sont nominaux, au moindre privilège et revus périodiquement.
- Les conteneurs sont mis à jour régulièrement, exécutés sans privilège/root si l'image cible le permet, et scannés avant livraison. Les versions d'images de base sont épinglées et renouvelées.
- La CI bloque les secrets détectés, les vulnérabilités critiques/élevées non acceptées, et produit un inventaire SBOM. Les alertes de dépendances sont suivies avec propriétaire et échéance.
- Les branches de production sont protégées, les déploiements sont tracés, les secrets ne sont visibles que par les jobs nécessaires et les droits Vercel/GitLab font l'objet d'une revue semestrielle.
- Une sauvegarde chiffrée, restaurable et testée est disponible ; définir RPO/RTO, procédure d'incident, contacts et révocation immédiate des secrets/cookies en cas de compromission.

## Ordre de mise en œuvre

1. Corriger les deux dépendances vulnérables, les limites multipart de couverture, la validation binaire des images et le chiffrement/TLS de la base et des clés de protection.
2. Ajouter le rate limiting, le durcissement des mots de passe, la révocation de session et la protection de provenance/antiforgery des écritures par cookie.
3. Déployer les en-têtes HTTP, l'hébergement durci, la journalisation de sécurité et la stratégie de rétention.
4. Arbitrer le modèle de propriété du catalogue de livres et mettre en œuvre les autorisations correspondantes.
5. Mettre en place les contrôles continus CI, le plan de réponse à incident et une revue de sécurité avant ouverture publique.

Une mesure est considérée comme validée uniquement après vérification sur l'environnement de préproduction : tentative de brute force bloquée, requête inter-origine refusée, fichier falsifié refusé, accès inter-utilisateur refusé, cookie invalide après révocation, en-têtes présents et audits de dépendances sans alerte bloquante.

## Références 2026

- [OWASP Application Security Verification Standard 5.0](https://owasp.org/www-project-application-security-verification-standard/)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [Microsoft Learn — protection CSRF/XSRF dans ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/security/anti-request-forgery?view=aspnetcore-10.0)
- [Microsoft Learn — ordre des middlewares ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/middleware/?view=aspnetcore-10.0)
- [Avis GitHub : Microsoft.OpenApi GHSA-v5pm-xwqc-g5wc](https://github.com/advisories/GHSA-v5pm-xwqc-g5wc)
- [Avis GitHub : React Router GHSA-qwww-vcr4-c8h2](https://github.com/advisories/GHSA-qwww-vcr4-c8h2)
