# Backend

## Database and administrator setup

From the `backend` directory, create your private environment file:

```powershell
Copy-Item .env.example .env
```

Edit `backend/.env` and set:

- `MONGODB_URI` to your MongoDB connection string.
- `MONGODB_DB_NAME` to your database name (defaults to `FYP`).
- `JWT_SECRET` to a private, random value of at least 32 characters.
- `ADMIN_EMAIL` to `mishraprasuna2025@gmail.com`.
- `ADMIN_PASSWORD` to a private initial password between 8 and 72 bytes.

Never commit `.env` or put the administrator password in frontend code. Install
backend dependencies and run the seed command from the `backend` directory:

```powershell
npm install
npm run seed:admin
```

The script validates its configuration, connects to MongoDB, and creates the
administrator only if one does not already exist. It is safe to run again:
an existing admin is left unchanged. A unique MongoDB index permits at most
one admin account, and the user model hashes passwords with bcrypt before saving.
The seed also migrates existing user records from the former `name` field to
`fullName` and marks existing accounts active.

Customer registration rejects the administrator email after trimming and
lowercasing the submitted address. User emails are normalized and protected by
a MongoDB unique index.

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
