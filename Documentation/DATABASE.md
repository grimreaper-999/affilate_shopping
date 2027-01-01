# Database

PostgreSQL, accessed through Prisma 7. The source of truth is `prisma/schema.prisma`; update this file when the schema changes.

## Diagram

```mermaid
erDiagram
    User |o--o{ Outfit : saves
    User |o--o{ TryOn : requests
    User |o--o{ Click : makes
    Retailer ||--o{ Offer : lists
    Product ||--o{ Offer : "sold as"
    Outfit ||--o{ OutfitItem : contains
    Product ||--o{ OutfitItem : "added to"
    Offer ||--o{ Click : receives
    Outfit |o--o{ TryOn : "previewed in"
```

## Tables

`?` means the field is optional.

| Table | Purpose | Fields |
|---|---|---|
| User | Accounts, created on first signed-in request | id (UUID), firebaseUid (unique), email?, name?, role, createdAt |
| Retailer | Stores that sell products | id, name (unique), websiteUrl? |
| Product | One item, independent of store | id, title, brand?, category, imageUrl?, hidden (default false), createdAt |
| Offer | A retailer's price for a product | id, productId, retailerId, price (10,2), currency (default INR), inStock (default true), affiliateUrl, updatedAt |
| Outfit | A saved set of products | id (UUID), userId?, name, createdAt |
| OutfitItem | Products inside an outfit | outfitId, productId, position (default 0) |
| TryOn | Virtual try-on requests (not used yet) | id (UUID), userId?, outfitId?, status, photoKey?, resultKey?, consentAt, expiresAt |
| Click | Outbound affiliate clicks | id, offerId, userId?, campaign?, clickedAt |

Enums: `Role` is USER or ADMIN. `TryOnStatus` is PENDING, PROCESSING, COMPLETED or FAILED.

## Rules

- A retailer can have only one offer per product.
- A product can appear only once in an outfit.
- UUIDs and `updatedAt` changes are handled by Prisma, so raw SQL must set them itself.

Indexes, besides primary and unique keys: Product.category, Offer.retailerId, Outfit.userId, OutfitItem.productId, TryOn.userId, TryOn.outfitId, TryOn.expiresAt, Click.offerId, Click.userId.

## What happens on delete

| Deleting | Effect |
|---|---|
| Product | Its offers, their clicks, and its outfit entries are deleted |
| Offer | Its clicks are deleted |
| Retailer | Blocked while it still has offers |
| Outfit | Its items are deleted; try-ons stay, with outfitId cleared |
| User | Their outfits and try-ons are deleted; clicks stay, with userId cleared |

Deleting a product therefore removes click history. To keep analytics, set `hidden` to true instead.

## Photos and privacy

The database stores only file keys for photos and results. Nothing deletes expired files yet, so a cleanup job is needed before real uploads are stored. It must also run when a user is deleted, before the TryOn rows holding the keys disappear.

## Commands

| Task | Command |
|---|---|
| Apply existing migrations | `npx prisma migrate deploy` |
| Create a migration after editing the schema | `npx prisma migrate dev --name <change>` |
| Regenerate the client | `npx prisma generate` |
| Add demo data | `npm run seed` |
| Run database tests (uses TEST_DATABASE_URL) | `npm run test:db` |

Set `DATABASE_URL` in `.env` first. The test database needs the migrations applied too.
