# Guide de contribution

Merci de votre intérêt pour le **SDK SecureVault** !

## Prérequis

- Node.js 18 ou plus récent (20 LTS recommandé)
- Une API [Vault_backend](https://github.com/elomAglan/Vault_backend) si vous voulez tester en conditions réelles
  (les tests automatiques n'en ont pas besoin : `fetch` y est simulé)

## Démarrage

```bash
git clone https://github.com/VOTRE_PSEUDO/securevault-sdk.git
cd securevault-sdk
npm install
npm test
```

| Commande | Rôle |
|----------|------|
| `npm run typecheck` | Vérification TypeScript |
| `npm test` | Tests unitaires (Vitest) |
| `npm run coverage` | Couverture de code |
| `npm run build` | Génère `dist/` (ESM, CJS et types) |

## Règles

- **Aucune dépendance d'exécution** : le SDK repose uniquement sur `fetch` et les API standard.
- Toute méthode publique est typée, documentée (JSDoc) et couverte par des tests.
- Les erreurs sont levées sous forme de `VaultError`.
- Le code doit fonctionner dans le navigateur **et** côté serveur (pas d'accès à `window` sans vérification).
- `VaultAdmin` ne doit jamais devenir utilisable par défaut dans un navigateur.
- Un changement d'API publique est signalé dans le [CHANGELOG](CHANGELOG.md) ; une rupture de compatibilité
  impose une version majeure ([SemVer](https://semver.org/lang/fr/)).

## Convention de commits

[Conventional Commits](https://www.conventionalcommits.org/) : `feat`, `fix`, `docs`, `test`, `refactor`,
`chore`, `ci`. Exemple : `feat(admin): add searchUsers pagination`.

## Workflow

1. Créez une branche depuis `main` : `git checkout -b feat/ma-fonctionnalite`.
2. Codez, testez : `npm run typecheck && npm test`.
3. Ouvrez une Pull Request en remplissant le modèle.

Pour une **faille de sécurité**, n'ouvrez pas d'issue publique : suivez [SECURITY.md](SECURITY.md).

En contribuant, vous acceptez la publication de votre code sous [licence MIT](LICENSE) et le
[code de conduite](CODE_OF_CONDUCT.md).
