import { CartLine, Shop, getCartTotal } from './marketplace';

export type ShopDecision = 'pending' | 'accepted' | 'rejected';
export type DemoPhase = 'payment' | 'shop_decisions' | 'collecting' | 'delivering' | 'delivered' | 'cancelled';

export type DemoShopOrder = {
  shop: Shop;
  lines: CartLine[];
  decision: ShopDecision;
  ready: boolean;
  handedOver: boolean;
  unavailableProductIds: string[];
};

export type DemoOrder = {
  id: string;
  driverId: string;
  phase: DemoPhase;
  shops: DemoShopOrder[];
  quotedTotalCents: number;
  simulatedPaidCents: number;
  pickedUpShopIds: string[];
  createdAt: string;
};

export function createDemoOrder(cart: CartLine[], shops: Shop[]): DemoOrder {
  const selectedShopIds = new Set(cart.map((line) => line.product.shopId));
  const shopOrders = shops
    .filter((shop) => selectedShopIds.has(shop.id))
    .map((shop) => ({
      shop,
      lines: cart.filter((line) => line.product.shopId === shop.id).map((line) => ({ ...line })),
      decision: 'pending' as const,
      ready: false,
      handedOver: false,
      unavailableProductIds: [],
    }));

  return {
    id: `LM-${Math.floor(1000 + Math.random() * 9000)}`,
    driverId: Math.random() < 0.5 ? 'driver-1' : 'driver-2',
    phase: 'payment',
    shops: shopOrders,
    quotedTotalCents: getCartTotal(cart),
    simulatedPaidCents: 0,
    pickedUpShopIds: [],
    createdAt: new Date().toISOString(),
  };
}

export function getConfirmedLines(order: DemoOrder): CartLine[] {
  return order.shops
    .filter((shopOrder) => shopOrder.decision === 'accepted')
    .flatMap((shopOrder) => shopOrder.lines);
}

export function getConfirmedTotal(order: DemoOrder): number {
  return getCartTotal(getConfirmedLines(order));
}

export function getHandedOverTotal(order: DemoOrder, shopId: string): number {
  const shopOrder = order.shops.find((entry) => entry.shop.id === shopId);
  if (!shopOrder?.handedOver) return 0;
  return getCartTotal(shopOrder.lines.filter((line) => !shopOrder.unavailableProductIds.includes(line.product.id)));
}

export function getRefundedTotal(order: DemoOrder): number {
  return order.shops.reduce((total, shopOrder) => {
    if (shopOrder.decision === 'rejected') return total + getCartTotal(shopOrder.lines);
    const undelivered = shopOrder.lines.filter((line) => shopOrder.unavailableProductIds.includes(line.product.id));
    return total + getCartTotal(undelivered);
  }, 0);
}

export function getShopDecisionPhase(order: DemoOrder): DemoPhase {
  if (order.shops.some((shopOrder) => shopOrder.decision === 'pending')) return 'shop_decisions';
  if (!order.shops.some((shopOrder) => shopOrder.decision === 'accepted')) return 'cancelled';
  return 'collecting';
}

export function formatOrderTime(isoDate: string): string {
  return new Date(isoDate).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
