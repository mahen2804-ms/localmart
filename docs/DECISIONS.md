# Product decisions

## Version 1 — 9 December 2026

These are the product decisions confirmed by the engineer for the assessment. The demo uses simulated money and local state; production behavior still requires trusted backend enforcement.

### Checkout and payment

- The customer makes one payment before sellers accept or reject their shop requests.
- The demo payment amount is the full basket total at checkout. This initial payment occurs before shop decisions.
- If a seller rejects its shop order, refund the amount for those items. If an accepted shop cannot hand an item over to the driver, refund that item's amount to the customer.
- Continue delivering items that were handed to the driver. Tell the customer which items were not delivered and refund their particular amount.
- The customer must be able to see the original payment, each refund, and the resulting net paid amount.

### Shop and delivery visibility

- A buyer can put items from one or several shops in one basket and follows one order and one delivery.
- Each shop sees only its own requested items and can accept or reject its own part.
- One assigned driver collects from participating shops and completes one delivery of the goods handed over. The buyer is notified about undelivered items.
- A shop's owed amount is only the value of goods it handed over to the driver. Real payouts are outside this assessment.

### Demo boundaries

- Buyer, seller, and driver demo logins select dashboards for demonstration. Each seller login is tied to one shop and each driver login to assigned demo deliveries. These are not production authentication or access-control boundaries.
- The demo has one shared in-memory order and simulated payment/refund records. Reloading the app clears that state.

## Decisions still needed before production

- How long a seller has to respond and what happens after the response deadline.
- What happens if no driver can be assigned, or a driver cannot complete the delivery.
- How to handle a customer cancelling at each point in the order.
- How to resolve a disagreement about what was handed over or delivered.
- Which proof and customer-notification channels are required.

These decisions are intentionally not guessed in the demo. Production payment, orders, identity, notifications, and access controls must be implemented in a trusted backend and verified before use with real customers.
