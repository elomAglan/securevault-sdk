# Changelog

Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), versionnage [SemVer](https://semver.org/lang/fr/).

## [2.0.0] — non publié

### ⚠️ Changements incompatibles
- **`baseUrl` est obligatoire.** L'ancienne valeur par défaut (`https://api.securevault.com`) pointait vers
  un domaine qui n'appartient pas au projet : sans `baseUrl`, les identifiants des utilisateurs auraient été
  envoyés à un tiers. Si vous passiez déjà `baseUrl`, rien ne change.
- **`VaultAdmin` refuse de s'exécuter dans un navigateur** (la clé secrète y serait publique).
  Option `dangerouslyAllowBrowser: true` pour forcer, déconseillée.
- Les erreurs sont des `VaultError` (`status`, `message`, `errors`) au lieu d'erreurs axios.

### Ajouté
- `getAccessToken()`, `onAuthStateChange()`, `getOAuthUrl()`.
- `VaultAdmin` : `searchUsers()`, `getSessions()`, `revokeSession()`.
- Options `storage`, `storageKey`, `timeoutMs`, `fetch` ; export `memoryStorage()`.
- `isVaultError()`.
- Tests (Vitest, 42 tests, ~99 % de couverture), CI, fichiers de contribution.

### Modifié
- Plus aucune dépendance : axios remplacé par `fetch`. Taille du paquet : ~450 Ko → ~12 Ko.
- Une session dont le jeton a expiré est fermée automatiquement.
- `handleOAuthCallback()` retire le jeton de l'URL après lecture.
- Emails et clé publique encodés dans les URLs (`a+b@example.com` fonctionnait mal).
- Session corrompue ou stockage indisponible gérés sans erreur.
- `package.json` : exports ESM/CJS avec leurs types, `engines`, métadonnées du dépôt.

## [1.0.3]

Dernière version 1.x publiée sur npm.
