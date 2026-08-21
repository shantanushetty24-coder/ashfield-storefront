# ASHFIELD — Headless Storefront

Premium contemporary menswear headless storefront, built against the Shopify Storefront API.

## Tech Stack

- **Framework**: Vanilla HTML/CSS/JS (ES Modules) — static site, zero build step required
- **Commerce**: Shopify Storefront API (GraphQL, 2024-01)
- **Hosting**: Vercel (static site)
- **Fonts**: Google Fonts — Inter

## Environment Variables

Configure these in Vercel (Project → Settings → Environment Variables):

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN` | `ashfield-sdtkgk2b.myshopify.com` |
| `NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN` | Your public Storefront API token |
| `NEXT_PUBLIC_SHOPIFY_STOREFRONT_API_VERSION` | `2024-01` |

> **Note:** This is a static HTML project. Environment variables are referenced in `js/api.js` but since there is no build step, the token is currently inlined as a fallback. For full security, migrate to a serverless function (e.g., Vercel Edge Function) as a proxy for Storefront API calls. The Storefront token is a **public** token (not your Admin API key) and is safe to include in client-side code as per Shopify's design.

## Project Structure

```
ashfield-storefront/
├── index.html          # Homepage — hero + featured collection
├── collections.html    # Catalog — latest-drop collection, 4-col grid
├── product.html        # Product detail — gallery, variants, cart
├── about.html          # About page
├── contact.html        # Contact page
├── 404.html            # 404 not found page
├── shipping.html       # Shipping policy (placeholder)
├── returns.html        # Returns policy (placeholder)
├── privacy.html        # Privacy policy (placeholder)
├── terms.html          # Terms of service (placeholder)
├── css/
│   ├── tokens.css      # Design tokens (CSS custom properties)
│   └── main.css        # Full stylesheet
└── js/
    ├── api.js          # Shopify Storefront API client + GraphQL queries
    └── app.js          # Page logic, cart state, UI interactions
```

## Routes

| File | Route | Purpose |
|---|---|---|
| `index.html` | `/` | Homepage |
| `collections.html` | `/collections/latest-drop` | Full catalog |
| `product.html?handle=<handle>` | `/products/<handle>` | Product detail |
| `about.html` | `/about` | Brand story |
| `contact.html` | `/contact` | Contact info |
| `shipping.html` | `/shipping` | Shipping policy |
| `returns.html` | `/returns` | Returns policy |
| `privacy.html` | `/privacy` | Privacy policy |
| `terms.html` | `/terms` | Terms of service |
| `404.html` | `404` | Not found |

## Shopify Collection

The catalog pulls from the `latest-drop` collection handle. Products:
- `burgundy-stripe-shirt`
- `ivory-knit-polo`
- `forest-check-overshirt`
- `olive-stripe-shirt`

## Merchant TODO (before launch)

1. **Contact emails** — Replace `support@ashfield.com` and `press@ashfield.com` in `contact.html`
2. **Policy pages** — Replace placeholder content in `shipping.html`, `returns.html`, `privacy.html`, `terms.html` with legally approved copy
3. **Fit & Sizing / Fabric & Care** — Add actual garment-specific information to each product in Shopify's product description or via metafields
4. **Instagram** — Add your Instagram URL to the footer if desired
5. **Custom domain** — Connect via Vercel → Domains
6. **Analytics** — Add your preferred analytics snippet (e.g. GA4, Plausible) to each HTML file

## Cart Behaviour

- Cart ID is stored in `localStorage` (`ashfield_cart_id`)
- Cart persists across page refreshes
- Checkout routes to Shopify-hosted checkout (secure, native)
- Quantity updates and removal work inline in the cart drawer

## Deployment

Deployed via Vercel with automatic GitHub integration — any push to `main` triggers a redeploy.
