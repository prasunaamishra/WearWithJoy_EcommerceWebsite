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

## Products, categories, and images

Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`
in `backend/.env` to enable product image uploads. These credentials are only
used by the backend. Image uploads accept JPG, PNG, and WebP files up to 5 MB
each, with at most five images per product.

Public catalog endpoints:

- `GET /api/products` lists active products; optional `search`, `category`, and
  `newArrivals=true` query parameters filter results.
- `GET /api/products/:productId` returns one active product.
- `GET /api/categories` lists active categories.

Admin endpoints require an authenticated admin session:

- `GET`, `POST /api/admin/products` list and create products.
- `PATCH`, `DELETE /api/admin/products/:productId` update or deactivate products.
- `GET`, `POST /api/admin/categories` list and create categories.
- `PATCH /api/admin/categories/:categoryId` update a category's name,
  description, or active status. A category with products cannot be renamed,
  and one with active products cannot be deactivated.

The backend validates prices, discounts, stock, category selection, sizes, and
product IDs. It calculates `discountedPrice` from the original `price` and
`discountPercentage`; the client cannot set the calculated value. There is no
automatic sample product or category seed. Add catalog data through the admin
screens.

The customer API is authenticated with the HTTP-only session cookie. It supports
`/api/customer/account`, `/cart`, `/favorites`, and `/orders` for customer profile,
shopping, and order history. Checkout records cash-on-delivery orders; payment
processing is not configured.
