# Deploying to Render

## First deploy
1. Sign in at https://dashboard.render.com and connect GitHub.
2. Choose New > Blueprint and pick this repository. Render reads `render.yaml`.
3. Enter the two values it asks for:
   - `FIREBASE_PROJECT_ID`: your Firebase project ID
   - `CORS_ORIGIN`: the frontend's address with no trailing slash, `http://localhost:5173` until the frontend is deployed
4. When it finishes, open `https://<your-service>.onrender.com/health`. It returns `{"status":"ok"}`.

## Frontend
`render.yaml` also defines `outfit-web`, a free static site built from `web/`.

1. In Render, open the Blueprint and choose Manual Sync, then apply the new service.
2. Copy the site's address from the `outfit-web` page.
3. On `outfit-api` > Environment, set `CORS_ORIGIN` to that address, with no trailing slash.
4. In Firebase console > Authentication > Settings > Authorized domains, add the site's host name (without `https://`).

Only one `CORS_ORIGIN` is allowed, so a frontend run on your computer can no longer call the live API. Point it at a local API with `VITE_API_URL`.

## Demo data and your admin account
Free services have no shell, so run these on your computer. Copy the **External Database URL** from the database page and add `?sslmode=require`. Treat it like a password.

```bash
DATABASE_URL="<external url>?sslmode=require" npm run seed
DATABASE_URL="<external url>?sslmode=require" npm run set-admin -- <your Firebase UID>
```

Both need a local `.env` file to exist; the `DATABASE_URL` above takes priority over it.

## Check the proxy setting
Rate limits must see each visitor's own IP. Run this twice, quickly:

```bash
curl -si https://<your-service>.onrender.com/api/categories | grep -i ratelimit-remaining
```

- The number should drop by one each time.
- Run it from a second network, such as phone data. That network should start near 199. If it continues your count, increase `TRUST_PROXY` by one.
- Add `-H "X-Forwarded-For: 1.2.3.4"`. The count should keep dropping. If it restarts at 199, `TRUST_PROXY` is too high.

## Free plan limits
- The database expires 30 days after creation and has no backups. Upgrade before storing real data.
- The service sleeps after 15 minutes without traffic, and the next request takes about a minute.
