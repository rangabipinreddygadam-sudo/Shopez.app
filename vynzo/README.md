# VYNZO

Premium e-commerce and inventory management platform.

Tagline: **Everything You Need. One Smart Destination.**

## Run locally

MongoDB must be running on `127.0.0.1:27017`.

Terminal 1 - start the API:

```powershell
cd D:\bipin\Shopez.app\vynzo\server
npm install
npm run seed
npm start
```

Terminal 2 - start the frontend:

```powershell
cd D:\bipin\Shopez.app\vynzo\client
npm install
npm run dev -- --host 0.0.0.0
```

Open:

- Application: http://localhost:5173/
- Products: http://localhost:5173/products
- Cart: http://localhost:5173/cart
- Login: http://localhost:5173/login
- API health: http://localhost:5000/api/health
- Network application: http://10.151.159.162:5173/

The existing `.env` files are ready for local development. To restore them from examples:

```powershell
Copy-Item D:\bipin\Shopez.app\vynzo\server\.env.example D:\bipin\Shopez.app\vynzo\server\.env
Copy-Item D:\bipin\Shopez.app\vynzo\client\.env.example D:\bipin\Shopez.app\vynzo\client\.env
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

PIN code lookup uses the maintained public India Post lookup service at `api.postalpincode.in`. Responses are cached in MongoDB for 30 days. This validates postal locations only; VYNZO delivery availability is controlled separately by `DeliveryRule` records. Add or manage rules through the admin delivery-rule APIs.

## Development accounts

The seed command creates:

| Role | Email | Password |
|---|---|---|
| Customer | `customer@vynzo.test` | `Customer123!` |
| Seller | `seller@vynzo.test` | `Seller123!` |
| Administrator | `admin@vynzo.test` | `Admin123!` |
| Delivery partner | `delivery@vynzo.test` | `Delivery123!` |

## Verification

```powershell
cd D:\bipin\Shopez.app\vynzo\client
npm run build
npm run lint
```
