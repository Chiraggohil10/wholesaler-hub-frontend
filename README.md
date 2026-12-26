# Wholesaler Hub storefront

Responsive React catalogue for wholesale innerwear, built with Vite. The catalogue, product variants, local images, branches, WhatsApp destinations, brand and editorial content come from the Wholesaler Hub API.

Use Node.js 24 or later. Start the backend, then run:

```sh
cp .env.example .env
npm ci
npm run dev
```

Open http://localhost:5173. Set `VITE_API_URL` to the backend origin when building for hosting. Run `npm run build` and serve `dist/` with HTTPS. Hash-based product links work on static hosting. Shopping bags and wishlists persist on the device. Customer sign-in is optional.
