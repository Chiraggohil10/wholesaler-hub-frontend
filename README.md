# Wholesaler Hub storefront

Responsive React catalogue for wholesale innerwear, built with Vite. The catalogue, product variants, local images, branches, WhatsApp destinations, brand and editorial content come from the Wholesaler Hub API.

Use Node.js 24 or later. Start the backend, then run:

```sh
cp .env.example .env
npm ci
npm run dev
```

Open http://localhost:5173. Set `VITE_API_URL` to the backend origin when building for hosting. Run `npm run build` and serve `dist/` with HTTPS. Hash-based product links work on static hosting. Shopping bags and wishlists persist on the device. Customer sign-in is optional.

### Language and content
Gujarati is the default. English and Hindi can be selected in the top navigation; the preference persists on-device. All static interface strings and seeded content are localized. Admin-entered content uses its selected-language translation, falling back to the built-in glossary or canonical English if not supplied. Product options remain stable under language changes and checkout sends IDs only. The catalogue price list and 3×5 inch bill use canonical order data. The reference content sections are CMS-managed; only the sample products are seeded.

### Sales demo
The storefront is designed for local wholesalers: browse a catalogue, select variants and quantities, authenticate before checkout, submit an order, optionally continue to WhatsApp, then view pickup status and reorder from the account page. Color tokens and feature modules are CMS-configurable. Guest carts survive sign-in; the order reference and server-side snapshot are shown after successful submission. The default payment/delivery process is coordinated by the merchant, not processed online.
