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
| Fonts | [Fontsource](https://fontsource.org), self-hosted: Barlow. Neue Haas Grotesk Display is served from `src/fonts/` and needs a web licence | 5.3 |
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

The store admin is a separate site. Run it next to the shop with `npm run dev:admin` and open http://admin.localhost:5174.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the shop dev server with hot reload (http://localhost:5173) |
| `npm run dev:admin` | Starts the admin dev server (http://admin.localhost:5174) |
| `npm run build` | Type-checks, then builds the shop into `dist/` and the admin into `dist-admin/` |
| `npm run build:admin` | Builds the admin only, into `dist-admin/` |
| `npm run preview` | Serves the shop production build locally |
| `npm run preview:admin` | Serves the admin production build locally (port 4174) |
| `npm run typecheck` | Type-checks only (`tsc -b`) |
| `npm run lint` | Runs Oxlint; any warning fails |

Run type checks through `npm run typecheck`, not a global `tsc`: an older TypeScript on your PATH will report false errors.

Both dev servers proxy `/api` to the API on `http://127.0.0.1:3001`. To use an API on another address, start them with `API_TARGET=http://127.0.0.1:<port> npm run dev` (or `dev:admin`).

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
  main.tsx, routes.tsx  shop entry and route table (index.html, vite.config.ts)
  admin-main.tsx, admin-routes.tsx   admin entry and route table (admin.html, vite.admin.config.ts)
  index.css             design tokens and Tailwind theme
public/images/          logo, coffee label images, roastery photos, textures
scripts/label-sizes.sh  makes the small coffee labels
```

After adding or replacing a file in `public/images/coffees/`, run `scripts/label-sizes.sh` (macOS, needs `cwebp`) and commit the files it writes to `240/` and `560/`. Cards and thumbnails load those, so a label without them shows as a broken image. Photos uploaded in the admin need nothing.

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
| `/events`, `/events/:slug` | Events: upcoming and past, posted in the admin (menu links show once one is live) |
| `/about`, `/expertise` | Our story, our expertise |
| `/wholesale` | Wholesale and inquiry form |
| `/account` | Customer account: sign-up, sign-in, orders, wishlist, saved address (through the API) |
| `/help/:topic` | Shipping, returns, FAQ |

### Admin site (`admin.` subdomain)

| Route | Page |
| --- | --- |
| `/sign-in` | Admin sign-in and password reset |
| `/` | Roast day dashboard |
| `/roast-sheet` | Printable roast sheet |
| `/orders`, `/orders/:id` | Orders and order detail |
| `/products`, `/products/new`, `/products/:slug` | Products: list, add and edit coffee |
| `/inventory` | Stock by size: adjust, log a roast batch, stock history |
| `/categories` | Categories |
| `/wholesale` | Wholesale inquiries |
| `/settings` | Store settings |

The shop has no admin routes: `/admin` on the shop is a normal 404, and the shop bundle contains no admin code.

## Working on the code

- **Data goes through `src/api/`.** Components never import from `src/data/mock/` (the linter blocks it). To connect the backend, replace the function bodies in `src/api/index.ts` (shop) and `src/api/admin.ts` (store admin, kept separate so the shop bundle doesn't load it); the UI doesn't change.
- **No invented business facts.** Anything Gustavo hasn't confirmed (prices per size, policies, producers, recipes) shows as a visible `[placeholder]`.
- **Design tokens only.** Use the Tailwind theme names (`bg-stone`, `text-ink`, `bg-cherry`, `font-heading`, ...). No raw hex colours or new fonts in components.
- **Mobile first.** Build at 390 px, then enhance from 768 px. Touch targets are at least 44 px.
- **Accessible by default.** Semantic elements, real buttons and links, labelled inputs, visible focus, and `prefers-reduced-motion` respected.
- **Add UI components with** `npx shadcn@latest add <component>`.

## Deployment notes

- Step-by-step VPS setup (Caddy, systemd, Cloudflare) is in `deploy/README.md`.
- Production is two static sites plus the API: `dist/` for the shop (gustavocoffeeroastery.com) and `dist-admin/` for the admin (admin.gustavocoffeeroastery.com). Both are client-rendered single-page apps: each host must serve its own `index.html` for every path (SPA fallback), or deep links will 404.
- Text in `[brackets]` marks facts still missing. The dev server shows it; `npm run build` hides it. Build with `VITE_SHOW_PLACEHOLDERS=true` to show it (the client preview does).
- Both hosts must route `/api` to the same Express server. The admin session cookie is scoped to the host that set it, so the admin host needs its own `/api` route, not a call across to the shop host.
- Set `ADMIN_URL` on the API to the admin site's address. Admin password-reset links point there, and with `NODE_ENV=production` any `/api/admin/*` request whose `Origin` isn't `ADMIN_URL` is refused (403).
- Put an access gate in front of the whole admin host, so only staff ever load it: Cloudflare Access (one-time code to an approved email, free for small teams) is the first choice; an IP allowlist or host basic auth also work. Without it anyone who types the address sees the sign-in page (nothing past it, but the admin's JavaScript is public).
- On the shop host, block `/api/admin/*` at the proxy, so the admin API is only reachable through the gated admin host.
- The admin's "View storefront" and "Back to the shop" links use `VITE_SHOP_URL` at build time (default `https://gustavocoffeeroastery.com`; `http://localhost:5173` in dev).
- Unknown URLs show the site's 404 page, but the server still answers HTTP 200 until there is server rendering or a host rule.
- For search ranking, plan to move to server rendering or pre-rendering before launch.
- The API listens on 127.0.0.1 only, so it runs behind a proxy: set `TRUST_PROXY` (`loopback` for a proxy on the same machine, else its IP/subnet or a hop count) so rate limits see each visitor's address.
- With `NODE_ENV=production` the API refuses to start unless `TRUST_PROXY`, `LINK_SECRET`, `SITE_URL` (https), `ADMIN_URL` (https), `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_SIGNATURE_KEY`, `BREVO_API_KEY`, `MAIL_FROM`, `RAJAONGKIR_KEY` and `RAJAONGKIR_ORIGIN` are set.
- Shipping rates come from RajaOngkir (Komerce): `RAJAONGKIR_KEY` is the Shipping Cost API key, `RAJAONGKIR_ORIGIN` the roastery's area id from `GET /api/shipping/areas?q=<postal code>`. Without a key, outside production, checkout uses a labelled test area and test rate.
- The API sends its own security headers. The hosts serving `dist/` and `dist-admin/` must add `X-Frame-Options: DENY` (or CSP `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff` and `Strict-Transport-Security` to the pages.

## License

Private repository. Not licensed for reuse.
