# Local Market

Local Market is a React Native / Expo demo of a neighborhood marketplace. A customer can order products from several local shops in one basket, while shop sellers and a delivery driver manage their parts of the same demo order.

The project is intended to demonstrate the product experience and outline a backend architecture for a multi-shop marketplace. It is not a production-ready commerce application: authentication, order state, payment, and refunds are currently simulated in the mobile app.

## What is included

- Buyer experience with a sample catalog for a grocery shop, pharmacy, and pet shop.
- A shared basket and a single order containing separate shop orders.
- Demo sign-in and role-specific buyer, seller, and driver dashboards.
- Seller accept/reject decisions and item-level unavailable-item handling.
- Driver assignment, shop pickups, and delivery completion.
- Simulated payment and refund totals, plus a shop handover amount.
- A Supabase schema and local seed catalog as a starting point for backend development.
- Written requirements for trusted payment and order operations in `supabase/functions/README.md`.

The buyer can place one order from multiple shops. Each seller sees only its segment in the demo UI; the assigned driver handles pickups from accepted shops and makes one delivery. The demo models rejected or unavailable items as refunds and calculates the shop amount from items handed over.

## Technology

- React Native 0.81 and React 19
- Expo SDK 54 with Expo Router 6
- TypeScript
- Supabase schema/migrations for the planned backend (not currently connected to the app)
- Stripe is part of the planned payment architecture only; no Stripe integration exists yet

## Requirements

- Node.js 20 or newer
- npm
- Expo Go on a compatible phone, or Xcode and an iOS Simulator / Android Studio and an Android emulator
- For local Supabase development: Docker Desktop and the Supabase CLI (see [Local Supabase](#local-supabase))

## Install and run

From the repository root:

```bash
npm install
npm start
```

The Expo development server displays a QR code and keyboard shortcuts:

- Scan the QR code with Expo Go to open the app on a phone.
- Press `i` to launch the iOS Simulator (requires Xcode).
- Press `a` to launch an Android emulator (requires Android Studio and a running emulator).

Convenience scripts are also available:

```bash
npm run ios
npm run android
npm run web
npm run typecheck
```

The web script requires Expo's web dependencies. Install the compatible versions with:

```bash
npx expo install react-dom react-native-web
```

If Expo Go cannot connect to the development server, make sure the phone and computer are on the same network, or start Expo in tunnel mode with `npx expo start --tunnel`.

## Demo accounts

Sign in from the app's initial screen using one of these public demo accounts:

| Role | Email | Password | Access |
| --- | --- | --- | --- |
| Buyer | `buyer@localmarket.demo` | `buyer123` | Browse the catalog, manage a basket, and view the order |
| Buyer | `buyer2@localmarket.demo` | `buyer123` | Same buyer experience |
| Green Basket seller | `seller@greenbasket.demo` | `seller123` | Green Basket order segment |
| Wellness Pharmacy seller | `seller@wellness.demo` | `seller123` | Pharmacy order segment |
| Happy Paws seller | `seller@happypaws.demo` | `seller123` | Pet shop order segment |
| Driver 1 | `driver1@localmarket.demo` | `driver123` | Orders assigned to driver 1 |
| Driver 2 | `driver2@localmarket.demo` | `driver123` | Orders assigned to driver 2 |

These credentials are stored in the app source and are for demonstrations only. Login is local validation, not Supabase Auth or a security boundary. Do not reuse the credentials or this login flow in a deployed application.

## Demo walkthrough

1. Sign in as a buyer, add products from one or more shops, open the basket, and place a demo order.
2. Select the simulated payment action on the order. No card details are requested and no payment is made.
3. Log out and sign in to each seller for a shop included in the order. Accept or reject the shop's items.
4. For accepted shops, mark any unavailable products to show the corresponding demo refund.
5. Check the assigned driver in the buyer's order, then sign in with that driver account. Collect from each accepted shop and complete delivery.
6. Return to the buyer account to review delivery status, refunds, and each shop's handover-based amount.
7. Start another order to reset the active demo flow.

The driver is randomly assigned to driver 1 or driver 2. Cart and order state are held in memory, shared between demo role logins while the app remains running, and cleared when the app reloads.

## Project structure

```text
app/
  _layout.tsx                 Expo Router layout
  index.tsx                   Sign-in, buyer catalog, and role dashboards
src/
  demo/accounts.ts            Public demo accounts and local validation
  domain/marketplace.ts       Sample shops/products and money calculations
  domain/demoOrder.ts         In-memory order model and totals
  theme/colors.ts             Shared color tokens
supabase/
  config.toml                 Local Supabase project configuration
  migrations/                 Marketplace schema, policies, and catalog seed
  seed.sql                    Seed entry point (catalog seed is in the migration)
  functions/README.md         Requirements for trusted backend operations
package.json                  Run scripts and JavaScript dependencies
app.json                      Expo app configuration
```

## Local Supabase

The Supabase project is a backend foundation only. The mobile app currently uses local sample data and does not connect to Supabase.

With Docker Desktop and the Supabase CLI installed, start the local services and apply the schema:

```bash
npx supabase start
npx supabase db reset
```

The reset applies `supabase/migrations/202612090001_marketplace_schema.sql`; the migration includes the local demo catalog. The CLI prints local API, Studio, and key information after startup. Stop local services when finished with:

```bash
npx supabase stop
```

Use only local development keys for local work. Do not commit credentials, Supabase service-role keys, or Stripe secret keys. The service-role key and Stripe secrets must never be embedded in the mobile app.

## Product and backend rules

- One customer order may contain separate shop orders for multiple shops.
- Shop access must be restricted to that shop's own order and item rows.
- The customer flow is designed around one payment; rejected or unavailable items are refunded individually.
- A shop's payable amount is based on goods recorded at driver handover. Corrections should be auditable ledger adjustments.
- One assigned driver collects from participating shops and completes one delivery.
- Order/payment state must be controlled by trusted backend operations and verified Stripe webhooks, not client-side state.

See `supabase/functions/README.md` for the proposed trusted operations, including checkout, seller decisions, handover, payment capture, webhooks, and refunds.

## Current limitations and next steps

Not implemented or connected yet:

- Supabase Auth, persistent catalog, profiles, orders, and realtime updates.
- Server-enforced role authorization and row-level access for real users.
- Trusted server-side checkout and order state transitions.
- Stripe authorization/capture, verified webhooks, and real refunds.
- Persistent delivery assignment and order state.
- Automated product tests or end-to-end tests.

Suggested implementation sequence:

1. Connect the app to Supabase Auth and read catalog data from Postgres.
2. Implement trusted, authenticated order and seller-decision operations with validated state transitions.
3. Add Stripe test-mode payments and signature-verified, idempotent webhook handling.
4. Implement handover, delivery, refunds, and auditable shop ledger operations.
5. Test role isolation, payment/refund totals, duplicate requests, and failure cases before any production use.

**Safety note:** This repository is a demo and backend design baseline only. Payment and refunds are simulated; do not use it to accept real payments, store real customer data, or fulfill real orders.
