# Local Market

<<<<<<< HEAD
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
=======
A React Native marketplace assessment project for ordering from multiple neighborhood shops in one basket. The planned backend is Supabase (Postgres, Auth, Realtime, and RLS) with Stripe test mode for a single customer payment.

## Current progress

The mobile demo includes buyer, shop seller, and driver dashboards; a sample grocer, pharmacy, and pet shop catalog; a shared order that can be followed across demo logins; and simulated payment and item refunds.

The app uses in-memory data and local demo login validation. Supabase schema files are included as a design baseline but are not connected to the app. Stripe, real refunds, persistent orders, and production authentication are not implemented. Do not use this demo to accept real payments or fulfill real orders.
>>>>>>> ad0fc33658495c53881c48aec1a3272f2829075e

## Requirements

- Node.js 20 or newer
- npm
<<<<<<< HEAD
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
=======
- Expo Go on a phone, or an iOS Simulator / Android emulator

## Run the app

```bash
cd LocalMarket
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `i` for iOS Simulator and `a` for Android emulator. To open the web preview, install the web dependencies with `npx expo install react-dom react-native-web` and run `npm run web`.

## Project layout

```text
LocalMarket/
├── app/                  # Expo Router screens and app layout
├── src/
│   ├── data/              # Sample catalog data (to be replaced by API access)
│   ├── domain/            # Marketplace types and money calculations
│   └── theme/             # Shared visual tokens
├── supabase/
│   ├── config.toml        # Local Supabase settings
│   ├── migrations/        # Schema, RLS policies, and seed catalog
│   └── functions/         # Trusted operation requirements
└── docs/                  # Product decisions
```

## Product rules

- One customer order can contain separate shop orders from multiple shops.
- Each shop must only access its own shop order and item rows.
- The customer makes one payment before shop decisions. Rejected or unhanded items are refunded individually, and successfully handed-over items continue to delivery.
- A shop's owed amount is derived from goods recorded at driver handover, with later corrections represented as auditable adjustments.
- A single assigned driver collects from participating shops and makes one delivery.
- Payment and order state must be driven by trusted backend transitions and verified Stripe webhooks, not mobile UI state.

## Run Supabase locally

Requirements: Docker Desktop and the Supabase CLI.

```bash
cd LocalMarket
>>>>>>> ad0fc33658495c53881c48aec1a3272f2829075e
npx supabase start
npx supabase db reset
```

<<<<<<< HEAD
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
=======
The reset applies the migration and inserts three demo shops and their products. Supabase prints local API and Studio URLs plus local keys when it starts. Keep local keys in a local `.env` file and do not commit them. The current app does not connect to Supabase yet.

The schema is in `supabase/migrations/202612090001_marketplace_schema.sql`. It is not connected to this demo app. Trusted server functions are still required before using real accounts, payments, or refunds.

## Demo roles

Sign-in determines the dashboard. Buyer sees the product catalog and their order. Each seller sees only their shop segment. The assigned driver sees pickup details for that delivery and can complete it.

The app opens at sign-in. Buyer, seller, and driver demo accounts open their matching dashboards. Seller accounts are tied to one shop, and driver accounts see only orders assigned to that driver. Login is local demo validation, not Supabase Auth, and is not a security boundary. One in-memory order is shared across logins so you can present the complete flow.

## Demo login accounts

| Role | Email | Password | Dashboard |
| --- | --- | --- | --- |
| Buyer | `buyer@localmarket.demo` | `buyer123` | Full catalog, basket, and order status |
| Buyer | `buyer2@localmarket.demo` | `buyer123` | Full catalog, basket, and order status |
| Green Basket seller | `seller@greenbasket.demo` | `seller123` | Green Basket order items only |
| Pharmacy seller | `seller@wellness.demo` | `seller123` | Pharmacy order items only |
| Pet shop seller | `seller@happypaws.demo` | `seller123` | Pet shop order items only |
| Driver 1 | `driver1@localmarket.demo` | `driver123` | Deliveries assigned to driver 1 |
| Driver 2 | `driver2@localmarket.demo` | `driver123` | Deliveries assigned to driver 2 |

The app starts signed out. Sign in with an account to open its dashboard. Use **Log out** in the dashboard header to return to sign-in. The shared in-memory cart and order remain available when switching demo accounts, and are cleared when the app reloads.

These credentials are public demo values stored in the app. Do not reuse this login flow or these passwords for a deployed app.

## Demo order walkthrough

1. Sign in as a buyer, add items from all three shops, then place the order and simulate one payment.
2. Log out and sign in to each participating seller account. Accept or reject that shop's items.
3. For accepted shops, mark any item that cannot be handed over, then return to the buyer account to show its refund notice and net paid amount.
4. Sign in as the assigned driver. The assigned driver is shown in the buyer order summary; use the matching driver account to collect from each accepted shop and complete one delivery.
5. Return to the buyer account to show delivered items, item refunds, and each shop's handover-based owed amount.
6. Start another order to reset the active demo flow.

Payment and refunds are simulated and never contact Stripe or move money. Demo order state is shared across role logins in the running app and resets when the app reloads. The driver is assigned randomly to one of the two demo drivers.

## Implementation progress

1. Connect demo login and marketplace data to Supabase Auth and Postgres.
2. Implement server-side order, seller decision, payment, refund, handover, and delivery operations.
3. Integrate Stripe test mode and signed webhook processing.
4. Verify role isolation, refund totals, and shop ledger amounts against failure cases.

## Configuration

No secrets or environment variables are required for the current sample-data screen. Later backend setup will be documented here, with public Supabase client settings separated from server-only Stripe secrets. Never put a Supabase service-role key or Stripe secret key in the mobile app.
>>>>>>> ad0fc33658495c53881c48aec1a3272f2829075e
