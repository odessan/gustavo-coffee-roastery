# Gustavo Coffee Roastery — website

Front end for the redesigned [gustavocoffeeroastery.com](https://gustavocoffeeroastery.com), an Indonesian specialty coffee roaster. Shop, product pages, coffee finder, subscriptions, brewing guides, journal, wholesale inquiries and customer accounts.

**Status:** every page is built and runs on mock data. There is no backend yet. Checkout stops at the review step, and payment stays disabled until a payment provider is connected.

## Tech stack

| Area | Tool | Version |
| --- | --- | --- |
| UI | [React](https://react.dev) | 19.3 |
| Language | [TypeScript](https://www.typescriptlang.org) | 6.0 |
| Build and dev server | [Vite](https://vite.dev) | 8.3 |
| Routing | [React Router](https://reactrouter.com) (data mode, `createBrowserRouter`) | 8.4 |
| Styling | [Tailwind CSS](https://tailwindcss.com) (config in CSS, `src/index.css`) | 4.3 |
| Components | [shadcn/ui](https://ui.shadcn.com) on [Radix UI](https://www.radix-ui.com) | Radix 1.7 |
| Icons | [Lucide](https://lucide.dev) | 1.55 |
| Toasts | [Sonner](https://sonner.emilkowal.ski) | 2.0 |
| Fonts | [Fontsource](https://fontsource.org), self-hosted: Bricolage Grotesque, Instrument Sans, IBM Plex Mono | 5.3 |
| Linting | [Oxlint](https://oxc.rs/docs/guide/usage/linter) | 1.87 |

Versions are the ones installed from `package-lock.json`.

Planned backend: Express + MongoDB, with Midtrans for payments and RajaOngkir for shipping rates. None of it is built yet.

## Requirements

- Node.js 20.19+ or 22.12+ (Vite 8 needs one of these; developed on Node 24)
- npm

## Getting started

```bash
npm install
npm run dev
```

The dev server prints the local URL (by default http://localhost:5173).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the Vite dev server with hot reload |
| `npm run build` | Type-checks, then builds for production into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run typecheck` | Type-checks only (`tsc -b`) |
| `npm run lint` | Runs Oxlint; any warning fails |

Run type checks through `npm run typecheck`, not a global `tsc`: an older TypeScript on your PATH will report false errors.

The dev server proxies `/api` to the API on `http://127.0.0.1:3001`. To use an API on another address, start it with `API_TARGET=http://127.0.0.1:<port> npm run dev`.

## Project structure

```
src/
  api/index.ts          the only place the UI gets data from (mock today, real API later)
  data/mock/            mock coffees, articles, brew guides, help topics, sample subscriptions
  types.ts              domain types the UI depends on
  cart/                 cart state, kept in localStorage until a backend owns carts
  components/
    ui/                 shadcn/ui components (generated, restyled through tokens)
    layout/             site layout: header, footer, mobile menu, tab bar, cart drawer
    coffee/             product card, label stage
    common/             shared form fields, photo hero, placeholders, origin map
    journal/            article card
    order/              order status and receipt (confirmation and tracking)
    subscription/       subscription builder pieces and coffee picker
    admin/              store admin layout, orders and products state, shared parts
  pages/                one file per route (admin pages in pages/admin/)
  lib/                  navigation, formatting, shared lists (flavours, processes, grinds)
  routes.tsx            route table
  index.css             design tokens and Tailwind theme
public/images/          logo, coffee label images, roastery photos, textures
```

## Pages

| Route | Page |
| --- | --- |
| `/` | Home |
| `/shop`, `/coffee/:slug` | Shop and product page |
| `/find` | Find your coffee (quiz) |
| `/search` | Site search |
| `/subscribe`, `/subscribe/build`, `/subscribe/checkout`, `/subscribe/manage` | Coffee subscription |
| `/checkout` | Checkout (stops at review) |
| `/order/:id/thanks` | Order confirmation, readable only by the account or browser that placed the order (anything else shows "Order not found") |
| `/order/track` | Guest order tracking by order number + email or phone (server lookup, rate-limited) |
| `/learn/brew/:method` | Brewing guide |
| `/journal`, `/journal/:slug` | Journal |
| `/about`, `/expertise` | Our story, our expertise |
| `/wholesale` | Wholesale and inquiry form |
| `/account` | Customer account: sign-up, sign-in, orders, wishlist, saved address (through the API) |
| `/help/:topic` | Shipping, returns, FAQ |
| `/admin/sign-in` | Store admin sign-in (mock: any email and password, not secure) |
| `/admin/orders`, `/admin/orders/:id` | Store admin orders (sample data) |
| `/admin/products`, `/admin/products/new`, `/admin/products/:slug` | Store admin products: list, add and edit coffee (edits stay in this browser tab until a backend exists) |
| `/admin/inventory` | Store admin stock by size: adjust, log a roast batch, stock history (sample stock; packing an order takes its bags out) |
| `/admin/categories` | Store admin categories: rename, shop pill label, web address, description, show on shop, reorder, add, delete when empty (edits stay in this browser tab until a backend exists) |
| `/admin/settings` | Store admin settings: store details, price format, shipping (live rates or flat zones, cut-off, free-shipping threshold), payment methods, staff, notification emails. Shipping and payment are not connected; edits stay in this browser tab until a backend exists |

## Working on the code

- **Data goes through `src/api/`.** Components never import from `src/data/mock/` (the linter blocks it). To connect the backend, replace the function bodies in `src/api/index.ts` (shop) and `src/api/admin.ts` (store admin, kept separate so the shop bundle doesn't load it); the UI doesn't change.
- **No invented business facts.** Anything Gustavo hasn't confirmed (prices per size, policies, producers, recipes) shows as a visible `[placeholder]`.
- **Design tokens only.** Use the Tailwind theme names (`bg-stone`, `text-ink`, `bg-cherry`, `font-heading`, ...). No raw hex colours or new fonts in components.
- **Mobile first.** Build at 390 px, then enhance from 768 px. Touch targets are at least 44 px.
- **Accessible by default.** Semantic elements, real buttons and links, labelled inputs, visible focus, and `prefers-reduced-motion` respected.
- **Add UI components with** `npx shadcn@latest add <component>`.

## Deployment notes

- This is a client-rendered single-page app. The host must serve `index.html` for every path (SPA fallback), or deep links will 404.
- Unknown URLs show the site's 404 page, but the server still answers HTTP 200 until there is server rendering or a host rule.
- For search ranking, plan to move to server rendering or pre-rendering before launch.
- The API listens on 127.0.0.1 only, so it runs behind a proxy: set `TRUST_PROXY` (`loopback` for a proxy on the same machine, else its IP/subnet or a hop count) so rate limits see each visitor's address.
- With `NODE_ENV=production` the API refuses to start unless `TRUST_PROXY`, `LINK_SECRET`, `SITE_URL` (https), `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_SIGNATURE_KEY`, `BREVO_API_KEY` and `MAIL_FROM` are set.
- The API sends its own security headers. The host serving `dist/` must add `X-Frame-Options: DENY` (or CSP `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff` and `Strict-Transport-Security` to the pages.

## License

Private repository. Not licensed for reuse.
