# ReVelo Marketplace

The unified public ReVelo site brings the used-car marketplace and seller enquiry form together in one app.

## Run locally

1. Start the ReVelo backend on port `5000`.
2. From this folder, install dependencies with `npm install`.
3. Start the site with `npm run dev`.
4. Open `http://localhost:5174`.

The Vite development server proxies `/api` requests to `http://127.0.0.1:5000`. Set `VITE_DEV_API_TARGET` in `.env` if the backend runs elsewhere. Set `VITE_API_BASE_URL` only when the public API is hosted at a different URL.

## Public journeys

- Browse and filter cars on the home page.
- Select **Sell your car** in the navigation or selling section to open the seller form at `/#sell`.
- Submit a buyer enquiry on a published, non-demo listing.
- Save listings in the browser and open **My enquiries** from the saved-cars button to refresh dealer-updated enquiry statuses.
- Buyer enquiry tracking uses a private token stored in that browser. It is not shared across devices or recoverable after browser storage is cleared.
- The marketplace does not currently take orders or payments, or track vehicle delivery. Buyers contact the dealership to complete a purchase.
- The dealer admin remains available at `/admin`.

## Local storefront demo inventory

The backend API intentionally shows only cars explicitly published from a ready-for-sale state. To preview listing cards and filters when using the local development database, run this additive, development-only command from `ReVelo-Backend`:

```powershell
npm run seed:local-demo -- --confirm-local-demo
```

It creates or refreshes six sample cars under a dedicated local demo dealership; it does not delete or update other records. The storefront labels these listings, sample prices, and Unsplash images as local demo content, and buyer enquiries are disabled for them. The command refuses to run unless `NODE_ENV=development`. Do not use sample data as real inventory.

## Build

Run `npm run build` to create the production bundle in `dist`.
# revelo-ecommerce
