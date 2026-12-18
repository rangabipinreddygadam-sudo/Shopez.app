# VYNZO

Premium e-commerce and inventory management platform.

Tagline: **Everything You Need. One Smart Destination.**

## Run locally

MongoDB must be running on `127.0.0.1:27017`.

Terminal 1 - start the API:

```powershell
npm --prefix server install
npm --prefix server run seed
npm --prefix server start
```

Terminal 2 - start the frontend:

```powershell
npm --prefix client install
npm --prefix client run dev -- --host 0.0.0.0
```

Open:

- Application: http://localhost:5173/
- Products: http://localhost:5173/products
- Cart: http://localhost:5173/cart
- Login: http://localhost:5173/login
- API health: http://localhost:5000/api/health

The existing `.env` files are ready for local development. To restore them from examples:

```powershell
Copy-Item .\server\.env.example .\server\.env
Copy-Item .\client\.env.example .\client\.env
```

## Marketplace routes

- Shopping catalogue: http://localhost:5173/products
- Automotive category store: http://localhost:5173/category/automotive-accessories
- Classified marketplace: http://localhost:5173/classifieds
- Create listing: http://localhost:5173/sell
- Account dashboard: http://localhost:5173/dashboard/customer

Classified listings support MongoDB filtering, seller ownership, pending approval, active/sold/expired status, image uploads and secure buyer inquiries.

## Google Maps

Set a browser-safe Google Maps JavaScript API key in `client/.env`:

```text
VITE_GOOGLE_MAPS_API_KEY=your_restricted_maps_key
```

Enable Maps JavaScript API and Places API, and restrict the key to `http://localhost:5173/*` and the deployed frontend origin.

## PIN code lookup

PIN code lookup uses the maintained public India Post lookup service at `api.postalpincode.in`. Responses are cached in MongoDB for 30 days. Indian PIN codes use a nationwide delivery rule by default; more specific PIN, district, or state `DeliveryRule` records can override the default. If postal lookup is temporarily unavailable, the app clearly marks a PIN as unverified and applies the nationwide rule. The current-location button saves GPS coordinates even when Google Maps is not configured; address and PIN resolution use Google Maps when available.

Refresh the seeded product catalogue without deleting existing product records, carts, or orders:

```powershell
npm --prefix server run refresh-catalogue
```

## Development accounts

The seed command creates:

| Role | Email | Password |
|---|---|---|
| Customer | `customer@vynzo.test` | `Customer123!` |
| Seller | `seller@vynzo.test` | `Seller123!` |
| Administrator | `admin@vynzo.test` | `Admin123!` |
| Delivery partner | `delivery@vynzo.test` | `Delivery123!` |

Administrator access is separate from public registration: use http://localhost:5173/admin/login. Public signup supports customer and seller accounts only. The development administrator credentials above are for local testing; replace them before deploying and never use development credentials in production.

The theme switch in the header toggles between light and dark mode, remembers the selected theme in the browser, and follows the operating-system preference until a theme is selected.

## Verification

```powershell
npm --prefix client run build
npm --prefix client run lint
```
