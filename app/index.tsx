import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  DemoOrder,
  DemoPhase,
  createDemoOrder,
  formatOrderTime,
  getConfirmedTotal,
  getHandedOverTotal,
  getRefundedTotal,
  getShopDecisionPhase,
} from '@/domain/demoOrder';
import { CartLine, formatMoney, getCartTotal, products, shops } from '@/domain/marketplace';
import { colors } from '@/theme/colors';
import { DemoAccount, authenticateDemoAccount } from '@/demo/accounts';

const phaseLabels: Record<DemoPhase, string> = {
  payment: 'Payment',
  shop_decisions: 'Shop confirmation',
  collecting: 'Driver pickup',
  delivering: 'On the way',
  delivered: 'Delivered',
  cancelled: 'No items available',
};

type UserRole = 'buyer' | 'seller' | 'driver';

export default function HomeScreen() {
  const [account, setAccount] = useState<DemoAccount | null>(null);
  const [loginEmail, setLoginEmail] = useState('buyer@localmarket.demo');
  const [loginPassword, setLoginPassword] = useState('buyer123');
  const [loginError, setLoginError] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [selectedShop, setSelectedShop] = useState<string | null>(null);
  const [showCart, setShowCart] = useState(false);
  const [order, setOrder] = useState<DemoOrder | null>(null);
  const visibleShops = selectedShop ? shops.filter((shop) => shop.id === selectedShop) : shops;
  const totalItems = useMemo(() => cart.reduce((sum, line) => sum + line.quantity, 0), [cart]);
  const total = getCartTotal(cart);
  const role = account?.role ?? null;
  const sellerShop = account?.shopId ? shops.find((shop) => shop.id === account.shopId) : undefined;

  function signIn() {
    const nextAccount = authenticateDemoAccount(loginEmail, loginPassword);
    if (!nextAccount) {
      setLoginError('Email or password does not match a demo account.');
      return;
    }
    setAccount(nextAccount);
    setLoginError('');
  }

  function signOut() {
    setAccount(null);
    setShowCart(false);
  }

  function addProduct(productId: string) {
    if (order) return;
    const product = products.find((item) => item.id === productId);
    if (!product) return;
    setCart((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      if (existing) return current.map((line) => line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line);
      return [...current, { product, quantity: 1 }];
    });
  }

  function changeQuantity(productId: string, change: number) {
    if (order) return;
    setCart((current) => current
      .map((line) => line.product.id === productId ? { ...line, quantity: line.quantity + change } : line)
      .filter((line) => line.quantity > 0));
  }

  function checkout() {
    if (!cart.length) return;
    setOrder(createDemoOrder(cart, shops));
    setCart([]);
    setShowCart(false);
  }

  function decideShop(shopId: string, decision: 'accepted' | 'rejected') {
    setOrder((current) => {
      if (!current || current.phase !== 'shop_decisions') return current;
      const updated = { ...current, shops: current.shops.map((entry) => entry.shop.id === shopId ? { ...entry, decision, ready: decision === 'accepted' } : entry) };
      return { ...updated, phase: getShopDecisionPhase(updated) };
    });
  }

  function markItemUnavailable(shopId: string, productId: string) {
    setOrder((current) => {
      if (!current || current.phase !== 'collecting') return current;
      return { ...current, shops: current.shops.map((entry) => entry.shop.id !== shopId || entry.unavailableProductIds.includes(productId) ? entry : { ...entry, unavailableProductIds: [...entry.unavailableProductIds, productId] }) };
    });
  }

  function simulatePayment() {
    setOrder((current) => {
      if (!current || current.phase !== 'payment') return current;
      return { ...current, simulatedPaidCents: current.quotedTotalCents, phase: 'shop_decisions' };
    });
  }

  function pickUpShop(shopId: string) {
    setOrder((current) => {
      if (!current || current.phase !== 'collecting' || account?.driverId !== current.driverId) return current;
      const pickedUpShopIds = current.pickedUpShopIds.includes(shopId) ? current.pickedUpShopIds : [...current.pickedUpShopIds, shopId];
      const acceptedShopIds = current.shops.filter((entry) => entry.decision === 'accepted').map((entry) => entry.shop.id);
      const allPickedUp = acceptedShopIds.every((id) => pickedUpShopIds.includes(id));
      const shops = current.shops.map((entry) => entry.shop.id === shopId ? { ...entry, handedOver: true } : entry);
      const hasDeliveredItems = shops.some((entry) => entry.handedOver && entry.lines.some((line) => !entry.unavailableProductIds.includes(line.product.id)));
      const nextPhase = !allPickedUp ? 'collecting' : hasDeliveredItems ? 'delivering' : 'cancelled';
      return {
        ...current,
        pickedUpShopIds,
        shops,
        phase: nextPhase,
      };
    });
  }

  function completeDelivery() {
    setOrder((current) => current?.phase === 'delivering' && account?.driverId === current.driverId ? { ...current, phase: 'delivered' } : current);
  }

  function resetDemo() {
    setOrder(null);
    setCart([]);
    setSelectedShop(null);
    setShowCart(false);
  }

  if (!account) {
    return <LoginScreen email={loginEmail} password={loginPassword} error={loginError} onEmailChange={setLoginEmail} onPasswordChange={setLoginPassword} onSignIn={signIn} />;
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.eyebrow}>YOUR NEIGHBORHOOD, DELIVERED</Text>
            <Text style={styles.title}>A little closer.</Text>
          </View>
          <Pressable onPress={signOut} style={styles.logoutButton}><Text style={styles.logoutText}>Log out</Text></Pressable>
        </View>

        {role === 'buyer' && <View style={styles.addressCard}>
          <View style={styles.pin}><Text style={styles.pinText}>⌖</Text></View>
          <View style={styles.addressCopy}><Text style={styles.addressLabel}>DELIVERING TO</Text><Text style={styles.address}>Home · 28 Maple Street</Text></View>
          <Text style={styles.chevron}>⌄</Text>
        </View>}

        {role === 'buyer' && <View style={styles.hero}>
          <View style={styles.heroTextBlock}>
            <Text style={styles.heroKicker}>GOOD THINGS, NEARBY</Text>
            <Text style={styles.heroTitle}>Your local{'\n'}favorites, together.</Text>
            <Text style={styles.heroDescription}>One easy order. One friendly delivery.</Text>
          </View>
          <View style={styles.heroArt}><Text style={styles.heroEmoji}>🥑</Text><Text style={styles.heroLeaf}>✦</Text></View>
        </View>}

        {role === 'seller' && sellerShop && <SellerDashboard order={order} selectedShop={sellerShop} onDecide={decideShop} onItemUnavailable={markItemUnavailable} />}
        {role === 'driver' && account.driverId && <DriverDashboard order={order?.driverId === account.driverId ? order : null} onPickup={pickUpShop} onDeliver={completeDelivery} />}
        {role === 'buyer' && order && <OrderDemo order={order} onPay={simulatePayment} onReset={resetDemo} />}

        {role === 'buyer' && <View style={styles.sectionHeading}>
          <View><Text style={styles.sectionTitle}>Shop nearby</Text><Text style={styles.sectionSub}>The good stuff around the corner</Text></View>
          <Text style={styles.sectionIcon}>↗</Text>
        </View>}

        {role === 'buyer' && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {[{ id: null, label: 'Everything' }, ...shops.map((shop) => ({ id: shop.id, label: shop.category }))].map((filter) => {
            const active = selectedShop === filter.id;
            return <Pressable key={filter.label} onPress={() => setSelectedShop(filter.id)} style={[styles.filter, active && styles.filterActive]}><Text style={[styles.filterText, active && styles.filterTextActive]}>{filter.label}</Text></Pressable>;
          })}
        </ScrollView>}

        {role === 'buyer' && visibleShops.map((shop) => (
          <View key={shop.id} style={styles.shopCard}>
            <View style={[styles.shopArtwork, { backgroundColor: shop.color }]}>
              <Text style={styles.shopEmoji}>{shop.id === 'green-basket' ? '🥬' : shop.id === 'wellness-pharmacy' ? '🧴' : '🐾'}</Text>
              <View style={styles.etaPill}><Text style={styles.etaText}>{shop.eta}</Text></View>
            </View>
            <View style={styles.shopInfo}>
              <View style={styles.shopTitleRow}><View><Text style={styles.shopName}>{shop.name}</Text><Text style={styles.shopDescription}>{shop.description}</Text></View><Text style={styles.shopArrow}>↗</Text></View>
              <View style={styles.productList}>
                {products.filter((product) => product.shopId === shop.id).map((product) => (
                  <View key={product.id} style={styles.productRow}>
                    <View style={styles.productCopy}><Text style={styles.productName}>{product.name}</Text><Text style={styles.productDetail}>{product.detail} · {product.unit}</Text></View>
                    <View style={styles.productAction}><Text style={styles.productPrice}>{formatMoney(product.priceCents)}</Text><Pressable disabled={Boolean(order)} onPress={() => addProduct(product.id)} style={[styles.addButton, order && styles.disabledButton]}><Text style={styles.addText}>+</Text></Pressable></View>
                  </View>
                ))}
              </View>
            </View>
          </View>
        ))}
        {role === 'buyer' && <Text style={styles.footer}>Thoughtfully picked by shops in your neighborhood.</Text>}
      </ScrollView>

      {role === 'buyer' && !order && cart.length > 0 && (
        <View style={styles.cartBar}>
          <View style={styles.cartCount}><Text style={styles.cartCountText}>{totalItems}</Text></View>
          <View style={styles.cartLabel}><Text style={styles.cartTitle}>Your basket</Text><Text style={styles.cartMeta}>From {new Set(cart.map((line) => line.product.shopId)).size} local shops</Text></View>
          <Pressable onPress={() => setShowCart((open) => !open)} style={styles.cartButton}><Text style={styles.cartButtonText}>{showCart ? 'Hide' : 'View basket'} · {formatMoney(total)}</Text></Pressable>
        </View>
      )}

      {role === 'buyer' && showCart && cart.length > 0 && !order && (
        <View style={styles.cartSheet}>
          <View style={styles.sheetHeading}><Text style={styles.sheetTitle}>Your basket</Text><Pressable onPress={() => setShowCart(false)}><Text style={styles.closeButton}>Done</Text></Pressable></View>
          {cart.map((line) => {
            const shopName = shops.find((shop) => shop.id === line.product.shopId)?.name;
            return <View key={line.product.id} style={styles.cartLine}><View style={styles.cartLineCopy}><Text style={styles.productName}>{line.product.name}</Text><Text style={styles.productDetail}>{shopName} · {formatMoney(line.product.priceCents)}</Text></View><View style={styles.quantityControl}><Pressable onPress={() => changeQuantity(line.product.id, -1)} style={styles.quantityButton}><Text style={styles.quantityText}>−</Text></Pressable><Text style={styles.quantity}>{line.quantity}</Text><Pressable onPress={() => changeQuantity(line.product.id, 1)} style={styles.quantityButton}><Text style={styles.quantityText}>+</Text></Pressable></View></View>;
          })}
          <View style={styles.totalRow}><Text style={styles.totalLabel}>Items total</Text><Text style={styles.totalValue}>{formatMoney(total)}</Text></View>
          <Text style={styles.checkoutNote}>Demo checkout — no card will be charged.</Text>
          <Pressable onPress={checkout} style={styles.primaryAction}><Text style={styles.primaryActionText}>Place demo order · {formatMoney(total)}</Text></Pressable>
        </View>
      )}
    </View>
  );
}

function LoginScreen({ email, password, error, onEmailChange, onPasswordChange, onSignIn }: {
  email: string;
  password: string;
  error: string;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSignIn: () => void;
}) {
  return (
    <View style={styles.loginScreen}>
      <ScrollView contentContainerStyle={styles.loginContent} keyboardShouldPersistTaps="handled">
        <View style={styles.loginMark}><Text style={styles.loginMarkText}>⌂</Text></View>
        <Text style={styles.loginEyebrow}>LOCAL MARKET</Text>
        <Text style={styles.loginTitle}>Good things,{ '\n' }close to home.</Text>
        <Text style={styles.loginDescription}>Sign in to shop your neighborhood or manage your store orders.</Text>

        <View style={styles.loginCard}>
          <Text style={styles.loginCardTitle}>Welcome back</Text>
          <Text style={styles.inputLabel}>EMAIL</Text>
          <TextInput autoCapitalize="none" autoCorrect={false} keyboardType="email-address" onChangeText={onEmailChange} value={email} placeholder="you@example.com" placeholderTextColor="#98a39b" style={styles.loginInput} />
          <Text style={[styles.inputLabel, styles.passwordLabel]}>PASSWORD</Text>
          <TextInput onChangeText={onPasswordChange} value={password} secureTextEntry placeholder="Enter your password" placeholderTextColor="#98a39b" style={styles.loginInput} />
          {error ? <Text style={styles.loginError}>{error}</Text> : null}
          <Pressable onPress={onSignIn} style={styles.loginAction}><Text style={styles.loginActionText}>Sign in</Text></Pressable>
          <View style={styles.demoAccounts}>
            <Text style={styles.demoAccountsTitle}>DEMO ACCOUNTS</Text>
            <Text style={styles.demoAccountText}>Buyer: buyer@localmarket.demo / buyer123</Text>
            <Text style={styles.demoAccountText}>Buyer 2: buyer2@localmarket.demo / buyer123</Text>
            <Text style={styles.demoAccountText}>Green Basket: seller@greenbasket.demo / seller123</Text>
            <Text style={styles.demoAccountText}>Pharmacy: seller@wellness.demo / seller123</Text>
            <Text style={styles.demoAccountText}>Pet shop: seller@happypaws.demo / seller123</Text>
            <Text style={styles.demoAccountText}>Driver 1: driver1@localmarket.demo / driver123</Text>
            <Text style={styles.demoAccountText}>Driver 2: driver2@localmarket.demo / driver123</Text>
          </View>
        </View>
        <Text style={styles.loginFooter}>Demo sign-in only · no account or password is sent to a server</Text>
      </ScrollView>
    </View>
  );
}

function SellerDashboard({ order, selectedShop, onDecide, onItemUnavailable }: {
  order: DemoOrder | null;
  selectedShop: (typeof shops)[number];
  onDecide: (shopId: string, decision: 'accepted' | 'rejected') => void;
  onItemUnavailable: (shopId: string, productId: string) => void;
}) {
  const shopOrder = order?.shops.find((entry) => entry.shop.id === selectedShop.id);

  return (
    <View style={styles.sellerDashboard}>
      <Text style={styles.orderEyebrow}>SELLER DASHBOARD · DEMO ROLE</Text>
      <Text style={styles.sellerTitle}>Your shop orders</Text>
      <Text style={styles.orderDescription}>{selectedShop.name} orders and requested items.</Text>

      {!order && <View style={styles.emptyOrder}><Text style={styles.emptyOrderIcon}>▤</Text><Text style={styles.shopOrderName}>No new orders</Text><Text style={styles.orderDescription}>Buyer orders for {selectedShop.name} will appear here.</Text></View>}
      {order && !shopOrder && <View style={styles.emptyOrder}><Text style={styles.shopOrderName}>No items in this order</Text><Text style={styles.orderDescription}>This buyer ordered from other shops.</Text></View>}
      {order && shopOrder && (
        <View style={styles.shopOrderCard}>
          <View style={styles.shopOrderHeader}>
            <View><Text style={styles.orderEyebrow}>ORDER {order.id}</Text><Text style={styles.shopOrderStatus}>{shopOrder.decision === 'pending' ? 'Awaiting your decision' : shopOrder.decision === 'rejected' ? 'Rejected · item refund due' : shopOrder.handedOver ? 'Collected by driver' : 'Accepted · preparing'}</Text></View>
            <Text style={styles.sellerOrderTotal}>{formatMoney(getCartTotal(shopOrder.lines))}</Text>
          </View>
          {shopOrder.lines.map((line) => <View key={line.product.id} style={styles.orderItemRow}><Text style={styles.orderItemName}>{line.quantity} × {line.product.name}</Text><Text style={styles.orderItemPrice}>{formatMoney(line.product.priceCents * line.quantity)}</Text></View>)}
          {shopOrder.decision === 'pending' && order.phase === 'shop_decisions' && <View style={styles.decisionButtons}><Pressable onPress={() => onDecide(selectedShop.id, 'accepted')} style={styles.acceptButton}><Text style={styles.acceptButtonText}>Accept and prepare</Text></Pressable><Pressable onPress={() => onDecide(selectedShop.id, 'rejected')} style={styles.rejectButton}><Text style={styles.rejectButtonText}>Reject</Text></Pressable></View>}
          {order.phase === 'collecting' && shopOrder.decision === 'accepted' && !shopOrder.handedOver && <View style={styles.sellerPickupItems}>{shopOrder.lines.map((line) => <View key={line.product.id} style={styles.sellerPickupRow}><Text style={styles.orderItemName}>{line.product.name} · {formatMoney(line.product.priceCents * line.quantity)}</Text>{shopOrder.unavailableProductIds.includes(line.product.id) ? <Text style={styles.unavailableLabel}>Not handed over</Text> : <Pressable onPress={() => onItemUnavailable(selectedShop.id, line.product.id)}><Text style={styles.markUnavailable}>Mark unavailable</Text></Pressable>}</View>)}</View>}
          {shopOrder.handedOver && <View style={styles.ledgerRow}><Text style={styles.ledgerLabel}>Recorded as shop owed</Text><Text style={styles.ledgerValue}>{formatMoney(getHandedOverTotal(order, selectedShop.id))}</Text></View>}
          {shopOrder.decision !== 'pending' && <Text style={styles.sellerPrivacy}>This dashboard only shows {selectedShop.name} items.</Text>}
        </View>
      )}
      {order && <Text style={styles.sellerSharedStatus}>Buyer order status: {phaseLabels[order.phase]}</Text>}
    </View>
  );
}

function DriverDashboard({ order, onPickup, onDeliver }: {
  order: DemoOrder | null;
  onPickup: (shopId: string) => void;
  onDeliver: () => void;
}) {
  return (
    <View style={styles.sellerDashboard}>
      <Text style={styles.orderEyebrow}>DRIVER DASHBOARD · DEMO ROLE</Text>
      <Text style={styles.sellerTitle}>My delivery</Text>
      {!order && <View style={styles.emptyOrder}><Text style={styles.emptyOrderIcon}>⌖</Text><Text style={styles.shopOrderName}>No assigned delivery</Text><Text style={styles.orderDescription}>New deliveries assigned to this driver will appear here.</Text></View>}
      {order && <>
        <Text style={styles.orderDescription}>Order {order.id} · 28 Maple Street</Text>
        {order.shops.filter((entry) => entry.decision === 'accepted').map((entry) => <View key={entry.shop.id} style={styles.shopOrderCard}>
          <View style={styles.shopOrderHeader}><View><Text style={styles.shopOrderName}>{entry.shop.name}</Text><Text style={styles.shopOrderStatus}>{entry.handedOver ? 'Collected' : 'Ready for collection'}</Text></View></View>
          {entry.lines.filter((line) => !entry.unavailableProductIds.includes(line.product.id)).map((line) => <View key={line.product.id} style={styles.orderItemRow}><Text style={styles.orderItemName}>{line.quantity} × {line.product.name}</Text><Text style={styles.orderItemPrice}>{line.product.unit}</Text></View>)}
          {order.phase === 'collecting' && !entry.handedOver && <Pressable onPress={() => onPickup(entry.shop.id)} style={styles.pickupButton}><Text style={styles.pickupButtonText}>Confirm pickup from {entry.shop.name}</Text></Pressable>}
        </View>)}
        {order.phase === 'delivering' && <View><Text style={styles.orderDescription}>All participating shop pickups are confirmed.</Text><Pressable onPress={onDeliver} style={styles.primaryAction}><Text style={styles.primaryActionText}>Confirm delivery</Text></Pressable></View>}
        {order.phase === 'delivered' && <View style={styles.deliveredNote}><Text style={styles.deliveredTitle}>Delivery completed</Text><Text style={styles.deliveredCopy}>The buyer has been notified in the demo order.</Text></View>}
      </>}
    </View>
  );
}

function OrderDemo({ order, onPay, onReset }: {
  order: DemoOrder;
  onPay: () => void;
  onReset: () => void;
}) {
  const refundedTotal = getRefundedTotal(order);
  const phaseCopy: Record<DemoPhase, string> = {
    payment: 'Review and simulate one payment before shops receive the request.',
    shop_decisions: 'Payment completed. Each shop is reviewing its part of the order.',
    collecting: 'One driver is collecting from every participating shop.',
    delivering: 'All shop orders are collected. Your driver is on the way.',
    delivered: 'Your handed-over items have been delivered.',
    cancelled: 'No items were delivered. The full demo payment is refunded.',
  };

  return (
    <View style={styles.orderCard}>
      <View style={styles.orderHeader}>
        <View><Text style={styles.orderEyebrow}>DEMO ORDER · {order.id}</Text><Text style={styles.orderTitle}>{phaseLabels[order.phase]}</Text></View>
        <View style={styles.demoBadge}><Text style={styles.demoBadgeText}>SIMULATED</Text></View>
      </View>
      <Text style={styles.orderDescription}>{phaseCopy[order.phase]}</Text>
      <Text style={styles.orderMeta}>Created at {formatOrderTime(order.createdAt)} · Assigned to {order.driverId === 'driver-1' ? 'Alex' : 'Riley'} · One delivery</Text>

      {order.shops.map((shopOrder) => (
        <View key={shopOrder.shop.id} style={styles.shopOrderCard}>
          <View style={styles.shopOrderHeader}>
            <View style={styles.shopOrderIdentity}><View style={[styles.shopDot, { backgroundColor: shopOrder.shop.color }]}><Text>{shopOrder.shop.id === 'green-basket' ? '🥬' : shopOrder.shop.id === 'wellness-pharmacy' ? '🧴' : '🐾'}</Text></View><View><Text style={styles.shopOrderName}>{shopOrder.shop.name}</Text><Text style={styles.shopOrderStatus}>{shopOrder.decision === 'pending' ? 'Waiting for shop' : shopOrder.decision === 'rejected' ? 'Unavailable · refund recorded' : shopOrder.handedOver ? 'Collected by driver' : shopOrder.ready ? 'Accepted · preparing' : 'Accepted'}</Text></View></View>
            {shopOrder.decision === 'pending' && order.phase === 'shop_decisions' && <Text style={styles.pendingLabel}>PENDING</Text>}
          </View>
          {shopOrder.lines.map((line) => {
            const unavailable = shopOrder.decision === 'rejected' || shopOrder.unavailableProductIds.includes(line.product.id);
            return <View key={line.product.id} style={styles.orderItemRow}><Text style={styles.orderItemName}>{line.quantity} × {line.product.name}</Text><Text style={[styles.orderItemPrice, unavailable && styles.unavailableLabel]}>{unavailable ? `Not delivered · refund ${formatMoney(line.product.priceCents * line.quantity)}` : formatMoney(line.product.priceCents * line.quantity)}</Text></View>;
          })}
          {shopOrder.handedOver && <View style={styles.ledgerRow}><Text style={styles.ledgerLabel}>Shop owed from handover</Text><Text style={styles.ledgerValue}>{formatMoney(getHandedOverTotal(order, shopOrder.shop.id))}</Text></View>}
        </View>
      ))}

      <View style={styles.summaryBox}>
        <SummaryRow label="Original basket" value={formatMoney(order.quotedTotalCents)} />
        {order.simulatedPaidCents > 0 && <SummaryRow label="One payment" value={formatMoney(order.simulatedPaidCents)} strong />}
        {refundedTotal > 0 && <SummaryRow label="Item refunds" value={`−${formatMoney(refundedTotal)}`} />}
        {order.simulatedPaidCents > 0 && <SummaryRow label="Net paid" value={formatMoney(order.simulatedPaidCents - refundedTotal)} strong />}
        <Text style={styles.paymentHint}>Payment is simulated for this demo. No card or real money is involved.</Text>
      </View>

      {order.phase === 'payment' && <Pressable onPress={onPay} style={styles.primaryAction}><Text style={styles.primaryActionText}>Pay once · {formatMoney(order.quotedTotalCents)} (demo)</Text></Pressable>}
      {order.phase === 'delivered' && <View style={styles.deliveredNote}><Text style={styles.deliveredTitle}>Order complete</Text><Text style={styles.deliveredCopy}>Delivered items and each item refund are listed above.</Text></View>}
      {refundedTotal > 0 && order.phase !== 'payment' && <View style={styles.refundNotice}><Text style={styles.refundNoticeTitle}>Customer notification</Text><Text style={styles.refundNoticeCopy}>Some items were not delivered. A refund of {formatMoney(refundedTotal)} is recorded for those items.</Text></View>}
      {['delivered', 'cancelled'].includes(order.phase) && <Pressable onPress={onReset} style={styles.resetButton}><Text style={styles.resetButtonText}>Start another demo order</Text></Pressable>}
    </View>
  );
}

function SummaryRow({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return <View style={styles.summaryRow}><Text style={[styles.summaryLabel, strong && styles.summaryStrong]}>{label}</Text><Text style={[styles.summaryValue, strong && styles.summaryStrong]}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: 20, paddingTop: 58, paddingBottom: 130 },
  loginScreen: { flex: 1, backgroundColor: '#edf2ea' },
  loginContent: { flexGrow: 1, justifyContent: 'center', padding: 24, paddingTop: 60, paddingBottom: 40 },
  loginMark: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  loginMarkText: { color: '#fff', fontSize: 29, fontWeight: '600' },
  loginEyebrow: { color: colors.primary, fontSize: 10, letterSpacing: 1.5, fontWeight: '800' },
  loginTitle: { color: colors.ink, fontSize: 34, lineHeight: 38, letterSpacing: -1, fontWeight: '700', marginTop: 9 },
  loginDescription: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 10, marginBottom: 26 },
  loginCard: { backgroundColor: colors.surface, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: colors.border },
  loginCardTitle: { color: colors.ink, fontSize: 18, fontWeight: '700', marginBottom: 20 },
  inputLabel: { color: colors.muted, fontSize: 8, letterSpacing: 1, fontWeight: '800', marginBottom: 7 },
  loginInput: { height: 46, borderWidth: 1, borderColor: colors.border, borderRadius: 11, paddingHorizontal: 12, color: colors.ink, fontSize: 12, backgroundColor: '#fbfcfa' },
  passwordLabel: { marginTop: 15 },
  loginError: { color: '#a34d3c', fontSize: 10, marginTop: 9 },
  loginAction: { minHeight: 47, backgroundColor: colors.primary, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 17 },
  loginActionText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  demoAccounts: { backgroundColor: '#f5f7f3', borderRadius: 11, padding: 11, marginTop: 18 },
  demoAccountsTitle: { color: colors.primary, fontSize: 8, fontWeight: '800', letterSpacing: 0.8, marginBottom: 7 },
  demoAccountText: { color: '#59685e', fontSize: 9, lineHeight: 16 },
  loginFooter: { color: colors.muted, textAlign: 'center', fontSize: 9, marginTop: 16 },
  logoutButton: { backgroundColor: colors.primarySoft, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10 },
  logoutText: { color: colors.primary, fontSize: 10, fontWeight: '700' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 },
  eyebrow: { color: colors.primary, fontSize: 9, fontWeight: '800', letterSpacing: 1.3 },
  title: { color: colors.ink, fontSize: 29, fontWeight: '700', letterSpacing: -0.8, marginTop: 5 },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#ead9c7', justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: colors.ink, fontWeight: '700', fontSize: 16 },
  sellerDashboard: { backgroundColor: colors.surface, borderRadius: 19, borderWidth: 1, borderColor: colors.border, padding: 15, marginBottom: 23 },
  sellerTitle: { color: colors.ink, fontSize: 20, fontWeight: '700', marginTop: 5 },
  emptyOrder: { alignItems: 'center', backgroundColor: '#f8faf7', borderRadius: 12, padding: 20, marginTop: 5 },
  emptyOrderIcon: { fontSize: 24, color: colors.primary, marginBottom: 7 },
  sellerOrderTotal: { color: colors.primary, fontSize: 12, fontWeight: '800' },
  sellerPickupItems: { marginTop: 8 },
  sellerPickupRow: { minHeight: 32, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderColor: '#e9ede8' },
  markUnavailable: { color: '#a34d3c', fontSize: 8, fontWeight: '700' },
  unavailableLabel: { color: '#a34d3c', fontSize: 8, fontWeight: '700' },
  sellerPrivacy: { color: colors.muted, fontSize: 8, textAlign: 'center', marginTop: 10 },
  sellerSharedStatus: { color: colors.muted, fontSize: 9, marginTop: 10, textAlign: 'center' },
  addressCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 15, padding: 13, marginBottom: 19, borderWidth: 1, borderColor: colors.border },
  pin: { height: 35, width: 35, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  pinText: { color: colors.primary, fontSize: 22 },
  addressCopy: { flex: 1, marginLeft: 11 },
  addressLabel: { color: colors.muted, fontSize: 8, letterSpacing: 1, fontWeight: '700' },
  address: { color: colors.ink, fontSize: 12, fontWeight: '600', marginTop: 4 },
  chevron: { color: colors.muted, fontSize: 19, marginRight: 4 },
  hero: { minHeight: 172, borderRadius: 21, backgroundColor: '#e6efe1', padding: 20, overflow: 'hidden', flexDirection: 'row', marginBottom: 29 },
  heroTextBlock: { flex: 1, zIndex: 1 },
  heroKicker: { color: colors.primary, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: colors.ink, fontSize: 24, lineHeight: 27, fontWeight: '700', letterSpacing: -0.6, marginTop: 11 },
  heroDescription: { color: '#607265', fontSize: 11, marginTop: 9 },
  heroArt: { width: 116, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  heroEmoji: { fontSize: 81, transform: [{ rotate: '-12deg' }] },
  heroLeaf: { position: 'absolute', top: 4, right: 8, color: '#86a675', fontSize: 27 },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { color: colors.ink, fontSize: 20, fontWeight: '700', letterSpacing: -0.4 },
  sectionSub: { color: colors.muted, fontSize: 11, marginTop: 4 },
  sectionIcon: { color: colors.primary, fontSize: 20 },
  filters: { gap: 8, paddingBottom: 15 },
  filter: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
  filterActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { color: '#68766d', fontSize: 10, fontWeight: '600' },
  filterTextActive: { color: '#fff' },
  shopCard: { borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', marginBottom: 13 },
  shopArtwork: { height: 105, alignItems: 'center', justifyContent: 'center' },
  shopEmoji: { fontSize: 47 },
  etaPill: { position: 'absolute', top: 11, right: 11, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: '#ffffffdc' },
  etaText: { color: colors.ink, fontSize: 9, fontWeight: '700' },
  shopInfo: { paddingHorizontal: 14, paddingTop: 13, paddingBottom: 4 },
  shopTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 },
  shopName: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  shopDescription: { color: colors.muted, fontSize: 10, marginTop: 3 },
  shopArrow: { color: colors.primary, fontSize: 18 },
  productList: { borderTopWidth: 1, borderColor: '#eef1ec' },
  productRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: '#f0f2ef' },
  productCopy: { flex: 1 },
  productName: { color: colors.ink, fontSize: 11, fontWeight: '600' },
  productDetail: { color: colors.muted, fontSize: 9, marginTop: 4 },
  productAction: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  productPrice: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  addButton: { height: 28, width: 28, borderRadius: 10, backgroundColor: colors.primarySoft, justifyContent: 'center', alignItems: 'center' },
  disabledButton: { opacity: 0.45 },
  addText: { color: colors.primary, fontWeight: '600', fontSize: 19, lineHeight: 21 },
  footer: { color: colors.muted, textAlign: 'center', fontSize: 10, marginTop: 8 },
  cartBar: { position: 'absolute', bottom: 18, left: 16, right: 16, backgroundColor: colors.ink, borderRadius: 17, minHeight: 63, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', shadowColor: '#17281f', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 8 },
  cartCount: { width: 32, height: 32, borderRadius: 11, backgroundColor: '#496856', alignItems: 'center', justifyContent: 'center' },
  cartCountText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  cartLabel: { flex: 1, marginLeft: 10 },
  cartTitle: { color: '#fff', fontSize: 12, fontWeight: '700' },
  cartMeta: { color: '#c2cec5', fontSize: 9, marginTop: 3 },
  cartButton: { backgroundColor: colors.accent, paddingHorizontal: 13, paddingVertical: 11, borderRadius: 12 },
  cartButtonText: { color: colors.ink, fontWeight: '700', fontSize: 10 },
  cartSheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 100, borderWidth: 1, borderColor: colors.border, elevation: 10 },
  sheetHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  sheetTitle: { color: colors.ink, fontSize: 20, fontWeight: '700' },
  closeButton: { color: colors.primary, fontWeight: '700', fontSize: 12 },
  cartLine: { minHeight: 58, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: '#edf0eb' },
  cartLineCopy: { flex: 1 },
  quantityControl: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  quantityButton: { width: 27, height: 27, borderRadius: 9, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  quantityText: { color: colors.primary, fontSize: 17, fontWeight: '600', lineHeight: 19 },
  quantity: { color: colors.ink, fontWeight: '700', fontSize: 12, minWidth: 12, textAlign: 'center' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  totalLabel: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  totalValue: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  checkoutNote: { color: colors.muted, fontSize: 10, marginTop: 7 },
  primaryAction: { backgroundColor: colors.primary, borderRadius: 12, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, marginTop: 13 },
  primaryActionText: { color: '#fff', fontSize: 11, fontWeight: '700', textAlign: 'center' },
  orderCard: { backgroundColor: colors.surface, borderRadius: 20, padding: 15, marginBottom: 25, borderWidth: 1, borderColor: colors.border },
  orderHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  orderEyebrow: { color: colors.primary, fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  orderTitle: { color: colors.ink, fontSize: 17, fontWeight: '700', marginTop: 4 },
  demoBadge: { backgroundColor: '#fff4db', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 },
  demoBadgeText: { color: '#8a5b0a', fontSize: 7, fontWeight: '800', letterSpacing: 0.6 },
  orderDescription: { color: colors.muted, fontSize: 11, marginTop: 9 },
  orderMeta: { color: colors.muted, fontSize: 9, marginTop: 5, marginBottom: 12 },
  shopOrderCard: { backgroundColor: '#fbfcfa', borderRadius: 13, borderWidth: 1, borderColor: '#edf0eb', padding: 11, marginTop: 8 },
  shopOrderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  shopOrderIdentity: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  shopDot: { width: 31, height: 31, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  shopOrderName: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  shopOrderStatus: { color: colors.muted, fontSize: 9, marginTop: 2 },
  pendingLabel: { color: '#a8751b', fontSize: 7, fontWeight: '800', letterSpacing: 0.5 },
  orderItemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 23 },
  orderItemName: { color: '#46564b', fontSize: 9, flex: 1 },
  orderItemPrice: { color: colors.ink, fontSize: 9, fontWeight: '600', marginLeft: 8 },
  decisionButtons: { flexDirection: 'row', gap: 7, marginTop: 9 },
  acceptButton: { flex: 1, backgroundColor: colors.primarySoft, borderRadius: 9, minHeight: 34, justifyContent: 'center', alignItems: 'center' },
  acceptButtonText: { color: colors.primary, fontSize: 9, fontWeight: '700' },
  rejectButton: { flex: 1, backgroundColor: '#f7e9e5', borderRadius: 9, minHeight: 34, justifyContent: 'center', alignItems: 'center' },
  rejectButtonText: { color: '#a34d3c', fontSize: 9, fontWeight: '700' },
  rejectAfterAccept: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 7, marginTop: 5 },
  pickupButton: { backgroundColor: '#eef2fb', borderRadius: 9, minHeight: 34, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  pickupButtonText: { color: '#3d5d91', fontSize: 9, fontWeight: '700' },
  ledgerRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, borderTopWidth: 1, borderColor: '#e6ece5', paddingTop: 8 },
  ledgerLabel: { color: colors.muted, fontSize: 9 },
  ledgerValue: { color: colors.primary, fontSize: 10, fontWeight: '800' },
  refundNotice: { backgroundColor: '#fff4e6', borderRadius: 11, padding: 10, marginTop: 10 },
  refundNoticeTitle: { color: '#8a5b0a', fontSize: 9, fontWeight: '800' },
  refundNoticeCopy: { color: '#715a32', fontSize: 8, lineHeight: 12, marginTop: 4 },
  summaryBox: { backgroundColor: colors.primarySoft, borderRadius: 12, padding: 11, marginTop: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  summaryLabel: { color: '#596a5d', fontSize: 10 },
  summaryValue: { color: colors.ink, fontSize: 10, fontWeight: '600' },
  summaryStrong: { fontWeight: '800', color: colors.primary },
  paymentHint: { color: '#68766d', fontSize: 8, lineHeight: 12, marginTop: 6 },
  deliveredNote: { marginTop: 12, backgroundColor: '#e8f4e9', padding: 11, borderRadius: 11 },
  deliveredTitle: { color: colors.primary, fontSize: 11, fontWeight: '800' },
  deliveredCopy: { color: '#607265', fontSize: 9, marginTop: 4 },
  resetButton: { alignItems: 'center', paddingVertical: 12 },
  resetButtonText: { color: colors.primary, fontSize: 10, fontWeight: '700' },
});
