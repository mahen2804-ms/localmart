export type ShopCategory = 'Grocery' | 'Pharmacy' | 'Pet supplies';

export type Shop = {
  id: string;
  name: string;
  category: ShopCategory;
  description: string;
  color: string;
  eta: string;
};

export type Product = {
  id: string;
  shopId: string;
  name: string;
  detail: string;
  priceCents: number;
  unit: string;
};

export type CartLine = {
  product: Product;
  quantity: number;
};

export const shops: Shop[] = [
  { id: 'green-basket', name: 'Green Basket', category: 'Grocery', description: 'Fresh produce and daily essentials', color: '#dcebd7', eta: '20–30 min' },
  { id: 'wellness-pharmacy', name: 'Wellness Pharmacy', category: 'Pharmacy', description: 'Everyday health and personal care', color: '#dce9f4', eta: '25–35 min' },
  { id: 'happy-paws', name: 'Happy Paws', category: 'Pet supplies', description: 'Good things for furry friends', color: '#f2e2d6', eta: '25–35 min' },
];

export const products: Product[] = [
  { id: 'apples', shopId: 'green-basket', name: 'Gala apples', detail: 'Crisp and naturally sweet', priceCents: 349, unit: '4 pack' },
  { id: 'avocado', shopId: 'green-basket', name: 'Ripe avocados', detail: 'Ready to enjoy today', priceCents: 299, unit: 'each' },
  { id: 'sourdough', shopId: 'green-basket', name: 'Country sourdough', detail: 'Baked fresh this morning', priceCents: 525, unit: 'loaf' },
  { id: 'vitamin-c', shopId: 'wellness-pharmacy', name: 'Vitamin C tablets', detail: 'Daily wellness, 30 count', priceCents: 799, unit: 'bottle' },
  { id: 'hand-cream', shopId: 'wellness-pharmacy', name: 'Nourishing hand cream', detail: 'Gentle, fragrance-free care', priceCents: 649, unit: 'tube' },
  { id: 'dog-treats', shopId: 'happy-paws', name: 'Salmon dog treats', detail: 'Simple ingredients, 100 g', priceCents: 599, unit: 'bag' },
  { id: 'cat-toy', shopId: 'happy-paws', name: 'Felt mouse toy', detail: 'A little playtime favorite', priceCents: 425, unit: 'each' },
];

export function formatMoney(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function getCartTotal(lines: CartLine[]): number {
  return lines.reduce((total, line) => total + line.product.priceCents * line.quantity, 0);
}
