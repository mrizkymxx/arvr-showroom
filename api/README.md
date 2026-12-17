# arvr-api

Cloudflare Worker + D1 untuk analitik interaksi AR/VR dan permintaan penawaran.

```
npx wrangler d1 execute arvr-analytics --remote --file schema.sql
npx wrangler secret put OWNER_KEY
npx wrangler deploy
```
