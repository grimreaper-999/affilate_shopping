CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  brand TEXT,
  category TEXT NOT NULL,
  image_url TEXT
);
-- One product can be sold by several retailers (price comparison)
CREATE TABLE offers (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  retailer TEXT NOT NULL,
  price NUMERIC(10,2) NOT NULL,
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  affiliate_url TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE outfits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  product_ids INT[] NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE clicks (
  id SERIAL PRIMARY KEY,
  offer_id INT NOT NULL REFERENCES offers(id) ON DELETE CASCADE,
  campaign TEXT,
  clicked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
