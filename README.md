# Local Market

A React Native marketplace assessment project for ordering from multiple neighborhood shops in one basket. The planned backend is Supabase (Postgres, Auth, Realtime, and RLS) with Stripe test mode for a single customer payment.

## Current progress

The mobile demo includes buyer, shop seller, and driver dashboards; a sample grocer, pharmacy, and pet shop catalog; a shared order that can be followed across demo logins; and simulated payment and item refunds.

The app uses in-memory data and local demo login validation. Supabase schema files are included as a design baseline but are not connected to the app. Stripe, real refunds, persistent orders, and production authentication are not implemented. Do not use this demo to accept real payments or fulfill real orders.

## Requirements

- Node.js 20 or newer
- npm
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
npx supabase start
npx supabase db reset
```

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
