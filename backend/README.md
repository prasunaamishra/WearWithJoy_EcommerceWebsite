# Backend

## Product catalog

`GET /api/products` returns active products from the `FYP.WearWithJoy` collection.
Optional `search`, `category`, and `newArrivals=true` query parameters filter the results.

The customer API is authenticated with the HTTP-only session cookie. It supports
`/api/customer/account`, `/cart`, `/favorites`, and `/orders` for customer profile,
shopping, and order history. Checkout records cash-on-delivery orders; payment
processing is not configured.

The starter catalog can be added with:

```powershell
npm run seed:products
```

The database name defaults to `FYP` and can be set with `MONGODB_DB_NAME`.
This command writes six sample products to the `WearWithJoy` collection in the
configured database, updating existing starter products by slug. Run it when
you are ready to add demo catalog records. Sample products have no image URLs,
so the frontend displays image placeholders until images are added.
