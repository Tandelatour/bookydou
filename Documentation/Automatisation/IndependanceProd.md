# Bookydou autonome : équipe d’agents, maintenance et déploiement

## Résumé

Transformer Bookydou en système autonome pilotable depuis une PWA mobile privée :

```text
PWA mobile
  ↓
API agent Vercel
  ↓
Orchestrateur
  ↓
Vercel Sandbox isolé
  ↓
GitLab : branche + Merge Request + CI
  ↓
Analyse, tests, réparation automatique
  ↓
Déploiement staging puis production selon les règles
```

Vercel hébergera l’application Bookydou, l’interface d’administration et l’API d’orchestration. Les travaux longs seront exécutés dans Vercel Sandbox, conçu pour les environnements isolés et les workflows prolongés. Les fonctions Vercel classiques ne seront utilisées que pour recevoir les commandes, suivre les jobs et traiter les webhooks, car elles ont une durée maximale limitée.

## Composants à ajouter

### Service `bookydou-agent`

Créer un service TypeScript indépendant déployé sur Vercel avec :

- orchestrateur de tâches ;
- connecteur GitLab ;
- connecteur Vercel ;
- connecteur Vercel Sandbox ;
- gestionnaire de permissions ;
- journalisation complète ;
- stockage des jobs, événements et décisions.

API privée prévue :

- `POST /api/agent/commandes` : recevoir une demande mobile ;
- `GET /api/agent/jobs/:id` : suivre l’exécution ;
- `POST /api/agent/jobs/:id/approve` : approuver une étape sensible ;
- `POST /api/agent/jobs/:id/cancel` : arrêter un job ;
- `POST /api/agent/stop` : arrêt d’urgence global ;
- `POST /api/webhooks/gitlab` : recevoir les résultats des pipelines ;
- `POST /api/webhooks/vercel` : recevoir les événements de déploiement.

Stockage séparé du domaine Bookydou, avec notamment :

- `AgentJob` ;
- `AgentEvent` ;
- `AgentApproval` ;
- `AgentExecution` ;
- `AgentPolicy`.

### PWA d’administration mobile

Ajouter une vue privée dans le client :

- conversation avec l’agent ;
- liste des tâches en cours ;
- affichage des logs, diffs, résultats et erreurs ;
- bouton d’approbation ;
- bouton d’arrêt d’urgence ;
- historique des déploiements ;
- statut staging/production ;
- accès au rollback.

L’accès sera séparé de l’espace utilisateur public. L’authentification recommandée est GitLab OAuth avec liste blanche d’administrateurs et session sécurisée. Aucun token GitLab, Vercel ou OpenAI ne sera envoyé au navigateur.

## Agents et automatisations

### Agents spécialisés

- **Analyseur** : comprend la demande et évalue le risque.
- **Mainteneur** : modifie les dépendances et le code sur une branche dédiée.
- **Testeur** : lance lint, builds, tests API, tests client et tests de parcours.
- **Réparateur** : analyse un échec, corrige sur la même branche et relance la batterie.
- **Relecteur sécurité** : recherche secrets, vulnérabilités, permissions excessives et changements dangereux.
- **Déployeur** : déclenche uniquement les jobs GitLab autorisés.
- **Surveillant** : vérifie staging/production après livraison et déclenche le rollback si nécessaire.

Les agents ne travailleront jamais directement dans `main`.

### Maintenance planifiée

Mettre en place un job planifié hebdomadaire :

- détection des mises à jour ;
- patch et minor autorisés automatiquement ;
- major interdites automatiquement ;
- création d’une Merge Request ;
- exécution de la batterie de contrôles ;
- réparation automatique avec maximum deux tentatives ;
- abandon et notification si le problème persiste.

Les changements touchant l’authentification, les migrations, Docker, la CI, les variables d’environnement, les routes publiques ou la configuration Vercel seront classés sensibles et nécessiteront une approbation mobile.

## Politique de déploiement automatique

### Autorisé automatiquement

Après fusion d’une Merge Request :

- build client réussi ;
- build API réussi ;
- lint réussi ;
- tests automatisés réussis ;
- analyse SAST et dépendances sans blocage ;
- scan Trivy sans vulnérabilité bloquante ;
- absence de secret détecté ;
- vérification staging réussie ;
- changement classé faible risque.

Le déploiement production sera alors déclenché automatiquement par GitLab.

### Toujours soumis à approbation

- migration de base de données ;
- modification de l’authentification ou des cookies ;
- changement de permissions ;
- modification du pipeline ;
- modification de Docker ou de l’infrastructure ;
- dépendance majeure ;
- changement de schéma API ;
- échec réparé automatiquement ;
- deuxième tentative de réparation ;
- rollback suivi d’un nouveau déploiement.

L’agent pourra demander l’approbation depuis la PWA mobile. Pour les actions sensibles, le système utilisera une interruption explicite et une approbation humaine.

## Sécurité

- GitLab protégé : `main` et `dev` sans push direct.
- Compte bot distinct avec droits limités à branche, commit et Merge Request.
- Token GitLab sans droit d’administration.
- Token Vercel de production uniquement disponible au job GitLab protégé.
- Aucun secret de production dans Vercel Sandbox.
- Aucun secret dans les prompts, logs, diffs ou artefacts.
- Validation HMAC des webhooks GitLab/Vercel.
- Authentification forte de la PWA.
- Liste blanche d’administrateurs.
- Limitation du nombre de jobs concurrents.
- Limitation du nombre de réparations.
- Expiration automatique des Sandboxes.
- Journal d’audit non modifiable par l’agent.
- Quotas et arrêt d’urgence.
- Blocage automatique si une commande tente de contourner une règle.
- Conservation des artefacts et logs pendant une durée définie.
- Rollback Vercel disponible automatiquement ou manuellement.

## Évolution du pipeline existant

Modifier le pipeline actuel pour :

- ajouter une vraie batterie de tests ;
- ajouter un contrôle déterministe du niveau de risque ;
- produire un rapport exploitable par l’orchestrateur ;
- déclencher automatiquement la production uniquement si la politique l’autorise ;
- conserver un job manuel de secours ;
- transmettre les URLs staging/production et les logs à l’API agent ;
- créer une étape de rollback vérifiée par healthcheck.

Le déploiement production ne dépendra pas uniquement du jugement d’un modèle : une règle CI déterministe devra confirmer que le changement est autorisé.

## Scénarios couverts

- Demande mobile : « mets à jour les dépendances ».
- Mise à jour patch réussie.
- Mise à jour minor nécessitant une correction.
- Test échoué puis réparation réussie.
- Deux réparations échouées : arrêt et demande humaine.
- Vulnérabilité critique détectée : blocage.
- Secret détecté : blocage immédiat.
- Migration détectée : approbation obligatoire.
- Staging indisponible : aucun déploiement production.
- Production déployée puis healthcheck échoué : rollback.
- Commande mobile non autorisée : refus et journalisation.
- Token expiré ou webhook invalide : arrêt sécurisé.

## Hypothèses et limites

- L’interface mobile sera une PWA privée Bookydou, pas Telegram ou WhatsApp.
- Vercel hébergera l’API agent et les Sandboxes, mais les secrets de production resteront dans GitLab/Vercel.
- GitLab restera la source de vérité du code et des pipelines.
- Les mises à jour patch/minor seront automatiques ; les mises à jour major resteront contrôlées.
- La production sera automatique uniquement pour les changements faibles risques ayant franchi tous les contrôles.
- Aucun agent ne recevra une capacité générale d’exécuter n’importe quelle commande.
- L’expérience native « Codex depuis le téléphone » concerne un Codex exécuté dans un environnement distant connecté ; pour une architecture 100 % Vercel, la PWA Bookydou sera l’interface de pilotage.
- La mise en œuvre nécessitera une base de stockage agent, des identifiants GitLab/Vercel et la configuration des domaines et webhooks.
