# Backend (Node.js, Express, PostgreSQL)

## Run
1. `npm install`
2. `cp .env.example .env` and edit the values
3. `createdb outfit_db && psql -d outfit_db -f db/schema.sql`
4. `npm run dev` (test with `npm test`)

## API
| Method | Path | Purpose |
|---|---|---|
| GET | /api/products?q=&category= | Search |
| GET | /api/products/:id | Details and price comparison |
| POST | /api/outfits | Save outfit: name, productIds |
| GET | /api/outfits/:id | View outfit |
| POST | /api/try-on | Form data: photo, productId, consent=true (mock) |
| GET | /api/out/:offerId | Track click and redirect |
| POST | /api/admin/products, /api/admin/offers | Needs x-admin-key header |

## Not built yet
User accounts, real AI provider, image storage, retailer feed import, editing and deleting products.
