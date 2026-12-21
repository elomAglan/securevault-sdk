# Politique de sécurité

## Versions supportées

| Version | Correctifs de sécurité |
|---------|------------------------|
| 2.x | ✅ |
| 1.x | ❌ (mettez à jour vers la 2.x) |

## Signaler une vulnérabilité

**N'ouvrez pas d'issue publique.** Écrivez à **aglanelom00@gmail.com** en précisant :

- la version du SDK et l'environnement (navigateur, Node.js…) ;
- les étapes de reproduction ;
- l'impact estimé.

Vous recevrez un accusé de réception sous 72 heures.

## Bonnes pratiques

- La clé **publique** (`pk_…`) peut être exposée côté client ; la clé **secrète** (`sk_…`) jamais.
- Vérifiez les jetons côté serveur avec `VaultAdmin.verifyToken`.
- Servez votre application et l'API en HTTPS.
