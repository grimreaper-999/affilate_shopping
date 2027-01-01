# Backend (Node.js, Express, PostgreSQL)

## Run
1. `npm install`
2. `cp .env.example .env` and edit the values, including `FIREBASE_PROJECT_ID`
3. `createdb outfit_db && npx prisma migrate deploy`
4. `npm run dev` (test with `npm test`)
5. For admin access, sign in once, then run `npm run set-admin -- <Firebase UID>`

## API
| Method | Path | Purpose |
|---|---|---|
| GET | /api/products?q=&category=&brand=&retailer=&minPrice=&maxPrice=&page=&limit= | Search; returns items, page, limit, total, totalPages (limit 20, max 50) |
| GET | /api/categories, /api/brands | Lists of names for filter menus |
| GET | /api/retailers | Retailers with id and name |
| GET | /api/products/:id | Details and price comparison |
| GET | /api/outfits | Your outfits (sign-in) |
| POST | /api/outfits | Save outfit: name, productIds (sign-in) |
| PATCH | /api/outfits/:id | Change name and/or productIds, in order (owner) |
| GET | /api/outfits/:id | View outfit (owner) |
| POST | /api/try-on | Form data: photo, productId, consent=true (mock) |
| GET | /api/out/:offerId | Track click and redirect |
| PATCH | /api/admin/products/:id | Edit title, brand, category, imageUrl, hidden (admin) |
| PATCH | /api/admin/offers/:id | Edit price, inStock, affiliateUrl (admin) |
| GET | /api/admin/products/hidden | List hidden products (admin) |
| POST | /api/admin/retailers, /api/admin/products, /api/admin/offers | Admin sign-in |

## Backups
See [Documentation/BACKUPS.md](Documentation/BACKUPS.md).

## Monitoring
See [Documentation/MONITORING.md](Documentation/MONITORING.md).

## Deploy
See [Documentation/DEPLOY.md](Documentation/DEPLOY.md).

## Not built yet
Real AI provider, image storage, retailer feed import, deleting products.

## Sample data and tests
- `npm run seed` adds demo products to the database in `DATABASE_URL`.
- `npm test` skips the database tests.
- `npm run test:db` runs all tests. First create the test database:
  `createdb outfit_test`, then run `npx prisma migrate deploy` with `DATABASE_URL` set to it.
