# Relais Newday

Un petit serveur (Cloudflare Worker, plan gratuit) qui fait deux choses que le site ne peut pas faire seul :

- **Lire un agenda** (Google, Outlook, iCloud) pour le site : ces agendas refusent d'être lus par une page web. `GET /ics?u=<lien>` lit l'agenda et le renvoie. Rien n'est enregistré.
- **Envoyer les rappels page fermée** (Web Push). Le site envoie la liste de ses rappels à venir (`PUT /push`). Toutes les minutes, le relais envoie ceux qui arrivent à l'heure, puis les efface. Un appareil muet depuis 45 jours est oublié.

Seules les pages `https://olfins.github.io` et `http://localhost:8081` sont acceptées. Seuls les vrais services de notifications des navigateurs sont contactés.

## Fichiers

- `src/index.js` : les routes et l'envoi de chaque minute.
- `src/webpush.js` : le chiffrement des notifications (RFC 8291) et la signature VAPID (RFC 8292).
- `schema.sql` : les deux tables de la base D1 (`subs` : appareils, `rem` : rappels à venir).
- `wrangler.jsonc` : la configuration. La clé publique des notifications y est, et aussi dans `app/src/relay.js`.

## Déployer

```
cd relay
npx wrangler login         # une fois
npx wrangler deploy
```

La clé privée des notifications est un secret Cloudflare (`VAPID_JWK`) : elle n'est pas dans le dépôt. Si tu changes de clés :

1. Mets la nouvelle clé privée avec `npx wrangler secret put VAPID_JWK`.
2. Remplace la clé publique dans `wrangler.jsonc` et dans `app/src/relay.js`.

Chaque navigateur se réabonne alors tout seul à sa prochaine ouverture.

Pour voir les envois (seulement le code de réponse, jamais le texte des rappels) : `npx wrangler tail`.

Pour tester en local : mets la clé privée dans `.dev.vars` (ignoré par git), puis `npx wrangler dev --test-scheduled`.
