export interface StoreConfig {
  name: string;
  tagline: string;
  address: string;
  hours: string;
  isOpen: boolean;
  primaryWhatsApp: string;
  secondaryWhatsApp: string;
  upiId: string;
  razorpayKeyId: string;
  fssaiLicense: string;
}

export type BusinessProfile = StoreConfig;

export type ZomatoCategory =
  | "Today's Exclusive Dishes"
  | 'Special Cakes'
  | "Combo's"
  | 'Bread'
  | 'Burgers and Sandwiches'
  | 'Pizza'
  | 'Snacks'
  | 'Cakes'
  | 'Pastries'
  | 'Desserts';

export type MenuCategory = ZomatoCategory | 'All Menu';

export type CakeWeight = '500g' | '1kg';

export type CardMotif =
  | 'cake'
  | 'combo'
  | 'pizza'
  | 'sandwich'
  | 'burger'
  | 'patties'
  | 'hotdog'
  | 'bread'
  | 'pastry'
  | 'dessert';

export interface MenuItem {
  id: string;
  name: string;
  category: ZomatoCategory;
  categories: ZomatoCategory[];
  description: string;
  zomatoPriceInr: number;
  priceInr: number;
  portion: string;
  eggless: boolean;
  bestseller?: boolean;
  tag?: string;
  isCustomizableCake?: boolean;
  image: string;
  fallbackEmoji: string;
}

export interface CartEntry {
  cartKey: string;
  item: MenuItem;
  quantity: number;
  unitPriceInr: number;
  unitZomatoPriceInr: number;
  selectedWeight?: CakeWeight;
  cakeMessage?: string;
}

export type FulfillmentMode = 'pickup' | 'delivery';

export type PaymentMethod = 'RAZORPAY' | 'PAY_AT_COUNTER';

export interface CheckoutFormState {
  customerName: string;
  customerPhone: string;
  fulfillment: FulfillmentMode;
  isScheduled: boolean;
  scheduledDate: string;
  scheduledTimeMinutes: number;
  scheduledSlot: string;
  deliveryAddress: string;
  pickupTime: string;
  paymentMethod: PaymentMethod;
  orderNote: string;
}
