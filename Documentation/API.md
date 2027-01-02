# API

Base URL in development: `http://localhost:4000`. Requests and responses are JSON unless noted.

- **CORS:** only `CORS_ORIGIN` is allowed (default `http://localhost:5173`).
- **Errors:** `{ "error": "message" }` with status 400, 401, 403, 404, 409, 413 (JSON body over 100 KB), 429 or 500.
- **Sign-in:** outfit endpoints need `Authorization: Bearer <Firebase ID token>` (see Sign-in below).
- **Admin:** `/api/admin/*` needs sign-in by a user with the `ADMIN` role, sent the same way. Other users get 403. See Admin below.
- **Prices** come back as strings (`"499"`), but are sent as numbers.
- `GET /health` returns `{ "status": "ok" }`.

## Link checks and click reports

All except `/api/me` need the admin role.

| Endpoint | Response |
|---|---|
| GET /api/me (signed in) | `{ "name": "Asha", "role": "ADMIN" }` |
| POST /api/admin/links/check | Checks the 20 links waiting longest: `{ "checked": 20, "ok": 17, "broken": 1, "unknown": 2 }` |
| GET /api/admin/links/broken | `[{ "id": 3, "affiliateUrl": "https://...", "linkHttpStatus": 404, "linkCheckedAt": "...", "product": { "id": 1, "title": "..." }, "retailer": { "name": "..." } }]` |
| GET /api/admin/reports/clicks?days=30 | `{ "days": 30, "total": 2, "byRetailer": [{ "name": "...", "clicks": 2 }], "byProduct": [{ "productId": 1, "name": "...", "clicks": 2 }], "byCampaign": [{ "name": "(none)", "clicks": 2 }] }` |

A link is `broken` for 404 or 410, an unknown host, a redirect loop or a non-public address. Stores often refuse automated visits, so other failures are `unknown`. Fix a link with `PATCH /api/admin/offers/:id`. Nothing runs checks on a schedule; use the Admin page or `npm run check-links`. Add `?campaign=name` to a shared `/api/out/:offerId` link to count it under that campaign.

## Rate limits

Counted per visitor IP. Over a limit returns 429 with `{ "error": "..." }`.

| What | Limit |
|---|---|
| All `/api` requests | 200 per minute |
| Buy button (`/api/out/:offerId`) | 30 per minute |
| Creating or editing outfits | 60 per 15 minutes |
| Try-on | 5 per hour |

When deploying behind a proxy or load balancer, set `TRUST_PROXY` to the number of proxies. Check your host's documentation; too high a number lets visitors fake their IP.

## Catalogue

### GET /api/products

All query parameters are optional: `q` (title or brand), `category`, `brand`, `retailer`, `minPrice`, `maxPrice`, `page` (default 1), `limit` (default 20, max 50). Newest first. `category` must match exactly (stored in lowercase).

```json
{
  "items": [
    { "id": 8, "title": "Canvas Tote Bag", "brand": "DemoCarry", "category": "accessories",
      "imageUrl": null, "hidden": false, "createdAt": "2027-01-01T06:17:56.250Z" }
  ],
  "page": 1, "limit": 1, "total": 5, "totalPages": 5
}
```

Search results have no price. Prices are in the product details.

### GET /api/products/:id

The product fields above, plus `offers`, cheapest first. Returns 404 if missing or hidden.

```json
"offers": [
  { "id": 10, "price": "399", "currency": "INR", "inStock": true,
    "updatedAt": "2027-01-01T06:17:56.259Z", "retailer": "Demo Store A" }
]
```

### Filter lists

| Endpoint | Response |
|---|---|
| GET /api/categories | `["accessories", "men"]` |
| GET /api/brands | `["DemoCarry", "DemoWear"]` |
| GET /api/retailers | `[{ "id": 3, "name": "Demo Store A" }]` |

### Buy button: GET /api/out/:offerId

Records the click and redirects (302) to the retailer. Use it as a normal link, not with `fetch`. Optional `campaign` (first 100 characters are kept).

## Sign-in

The frontend signs people in with the [Firebase web SDK](https://firebase.google.com/docs/auth/web/start) (`npm install firebase`). Enable a provider under Authentication > Sign-in method in the Firebase console. The backend's `FIREBASE_PROJECT_ID` must be the same project.

```js
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';

const auth = getAuth(initializeApp(firebaseConfig)); // from Project settings > Your apps

export const signIn = () => signInWithPopup(auth, new GoogleAuthProvider());
export const logOut = () => signOut(auth);

// Use instead of fetch for endpoints that need sign-in
export async function apiFetch(path, options = {}) {
  await auth.authStateReady();
  if (!auth.currentUser) throw new Error('Sign in first');
  const token = await auth.currentUser.getIdToken(); // refreshed automatically
  const headers = { ...options.headers, Authorization: `Bearer ${token}` };
  return fetch(`http://localhost:4000${path}`, { ...options, headers });
}
```

A missing, invalid or expired token returns 401.

## Outfits

| Endpoint | Body | Success |
|---|---|---|
| GET /api/outfits | none | 200, a list of your outfits, newest first |
| POST /api/outfits | `{ "name": "Weekend", "productIds": [8, 7] }` | 201 |
| GET /api/outfits/:id | none | 200 |
| PATCH /api/outfits/:id | `name`, `productIds`, or both | 200 |

`name` is 1-100 characters. Send 1-10 different products; repeats are removed. On PATCH, `productIds` replaces the whole list, in order. All four need sign-in. You only see your own outfits; someone else's returns 404.

POST, GET by ID and PATCH return:

```json
{
  "id": "<uuid>", "userId": "<uuid>", "name": "Weekend", "createdAt": "<date>",
  "items": [
    { "outfitId": "<uuid>", "productId": 8, "position": 0, "product": { "id": 8, "title": "Canvas Tote Bag" } }
  ]
}
```

`product` holds all product fields (shortened here), without offers. Hidden products are left out.

## Try-on (placeholder)

`POST /api/try-on` takes `multipart/form-data`: `photo` (JPG or PNG, up to 5 MB), `productId`, and `consent` set to `true`. Limit: 5 requests per hour per IP address.

```json
{ "status": "mock", "productId": 1, "resultUrl": null,
  "note": "No AI provider connected yet. A real preview is an estimate, not a fit guarantee." }
```

## Admin

To make someone an admin, copy their User UID from Firebase console > Authentication > Users and run this on the server:

```bash
npm run set-admin -- <uid>            # add --remove to take the role away
```

| Endpoint | Required fields | Optional fields |
|---|---|---|
| POST /api/admin/retailers | `name` | `websiteUrl` |
| POST /api/admin/products | `title`, `category` | `brand`, `imageUrl`, `hidden` |
| POST /api/admin/offers | `productId`, `retailerId`, `price`, `affiliateUrl` | `inStock` |
| PATCH /api/admin/products/:id | at least one product field | |
| PATCH /api/admin/offers/:id | at least one of `price`, `inStock`, `affiliateUrl` | |
| GET /api/admin/products/hidden | none | |

URLs must start with `https://`. `price` is a number of at least 0.01. POST returns 201 with the new record; a repeated retailer name, or a second offer from one retailer for the same product, returns 409.

### Admin examples

Every request below needs an admin's ID token.

**POST /api/admin/retailers** → 201 (in each pair, the first object is the request and the second the response)

```json
{ "name": "Demo Store C", "websiteUrl": "https://example.com" }
{ "id": 5, "name": "Demo Store C", "websiteUrl": "https://example.com" }
```

**POST /api/admin/products** → 201

```json
{ "title": "Linen Shirt", "category": "Men", "brand": "DemoWear" }
{ "id": 9, "title": "Linen Shirt", "brand": "DemoWear", "category": "men",
  "imageUrl": null, "hidden": false, "createdAt": "2027-01-01T06:42:47.405Z" }
```

**POST /api/admin/offers** → 201

```json
{ "productId": 9, "retailerId": 5, "price": 899, "affiliateUrl": "https://example.com/shirt" }
{ "id": 12, "productId": 9, "retailerId": 5, "price": "899", "currency": "INR", "inStock": true,
  "affiliateUrl": "https://example.com/shirt", "updatedAt": "2027-01-01T06:42:47.604Z" }
```

**PATCH /api/admin/products/9** → 200

```json
{ "hidden": true }
{ "id": 9, "title": "Linen Shirt", "brand": "DemoWear", "category": "men",
  "imageUrl": null, "hidden": true, "createdAt": "2027-01-01T06:42:47.405Z" }
```

**PATCH /api/admin/offers/12** → 200

```json
{ "price": 799.5, "inStock": false }
{ "id": 12, "productId": 9, "retailerId": 5, "price": "799.5", "currency": "INR", "inStock": false,
  "affiliateUrl": "https://example.com/shirt", "updatedAt": "2027-01-01T06:42:47.647Z" }
```

**GET /api/admin/products/hidden** (no request body) → 200

```json
[ { "id": 9, "title": "Linen Shirt", "brand": "DemoWear", "category": "men",
    "imageUrl": null, "hidden": true, "createdAt": "2027-01-01T06:42:47.405Z" } ]
```
