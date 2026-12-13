# Backend

## Product catalog

`GET /api/products` returns active new arrivals from MongoDB. Optional `search`
and `category` query parameters filter the results.

The starter catalog can be added with:

```powershell
npm run seed:products
```

This command writes the four sample products to the database selected by
`MONGODB_URI`, updating existing starter products by slug. Confirm the
configured database before running it. Sample products have no image URLs, so
the frontend displays image placeholders until images are added.
