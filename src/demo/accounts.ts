import { Shop } from '@/domain/marketplace';

export type DemoAccount = {
  email: string;
  password: string;
  displayName: string;
  role: 'buyer' | 'seller' | 'driver';
  shopId?: string;
  driverId?: string;
};

export const demoAccounts: DemoAccount[] = [
  { email: 'buyer@localmarket.demo', password: 'buyer123', displayName: 'Jamie Buyer', role: 'buyer' },
  { email: 'buyer2@localmarket.demo', password: 'buyer123', displayName: 'Taylor Buyer', role: 'buyer' },
  { email: 'seller@greenbasket.demo', password: 'seller123', displayName: 'Green Basket Seller', role: 'seller', shopId: 'green-basket' },
  { email: 'seller@wellness.demo', password: 'seller123', displayName: 'Wellness Pharmacy Seller', role: 'seller', shopId: 'wellness-pharmacy' },
  { email: 'seller@happypaws.demo', password: 'seller123', displayName: 'Happy Paws Seller', role: 'seller', shopId: 'happy-paws' },
  { email: 'driver1@localmarket.demo', password: 'driver123', displayName: 'Alex Driver', role: 'driver', driverId: 'driver-1' },
  { email: 'driver2@localmarket.demo', password: 'driver123', displayName: 'Riley Driver', role: 'driver', driverId: 'driver-2' },
];

export function authenticateDemoAccount(email: string, password: string): DemoAccount | undefined {
  return demoAccounts.find((account) => account.email.toLowerCase() === email.trim().toLowerCase() && account.password === password);
}

export function getAccountShop(account: DemoAccount, shops: Shop[]): Shop | undefined {
  return shops.find((shop) => shop.id === account.shopId);
}
