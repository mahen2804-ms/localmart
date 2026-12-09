# Trusted marketplace operations

The mobile client has read-only access to order and payment tables. Implement these operations as authenticated Supabase Edge Functions or carefully reviewed `SECURITY DEFINER` database functions before connecting checkout:

- `create-checkout`: validate the cart and current prices, reserve availability, create an immutable order snapshot, and authorize one Stripe PaymentIntent with an idempotency key.
- `record-shop-decision`: enforce the shop membership and pending state, record accepted quantities, and recompute the payable total.
- `confirm-updated-total`: require the order's customer to accept a changed amount.
- `record-handover`: verify the assigned driver and shop, persist acknowledged quantities, append ledger credits, and update totals in one transaction.
- `capture-payment`: capture only the confirmed, handed-over amount before dispatch.
- `stripe-webhook`: verify Stripe signatures, deduplicate Stripe event IDs, and reconcile canonical PaymentIntent/refund state.
- `request-refund`: verify delivered/handover evidence, cap refunds at captured amount, and append linked ledger adjustments.

Never expose the Supabase service-role key or Stripe secret key to the app. The current migration intentionally grants authenticated clients no direct insert/update/delete rights on transactional tables. Add narrow function grants and state-transition validation with these operations.
