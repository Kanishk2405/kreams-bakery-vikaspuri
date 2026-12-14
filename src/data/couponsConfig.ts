import type { CartEntry, MenuItem } from '../types/store';

export type CouponDiscountType = 'percentage' | 'flat';

export interface CouponRule {
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscount?: number;
  minOrderAmount: number;
  description: string;
  newUserOnly?: boolean;
  requiresCake?: boolean;
  badge?: string;
}

export interface AppliedCoupon {
  code: string;
  discountAmount: number;
  description: string;
}

/**
 * Editable Promo / Coupon Code Rules for Kream's Bakery.
 * Adjust percentages, flat amounts, caps, or minimum order thresholds here.
 */
export const couponsConfig: CouponRule[] = [
  {
    code: 'NEWUSER15',
    discountType: 'percentage',
    discountValue: 15,
    maxDiscount: 75,
    minOrderAmount: 249,
    newUserOnly: true,
    badge: 'NEW USER',
    description: 'First Order Special: 15% OFF for new customers (min ₹249)',
  },
  {
    code: 'KREAMS10',
    discountType: 'percentage',
    discountValue: 10,
    maxDiscount: 80,
    minOrderAmount: 300,
    description: '10% OFF on orders above ₹300',
  },
  {
    code: 'CAKE50',
    discountType: 'flat',
    discountValue: 50,
    minOrderAmount: 500,
    requiresCake: true,
    description: 'Flat ₹50 OFF on Birthday Cakes above ₹500',
  },
];

const ORDERED_PHONES_STORAGE_KEY = 'kreams_ordered_phones_v1';

export function normalizePhone10(rawPhone: string): string | null {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  return null;
}

export function hasLocalPreviousOrder(phone10: string): boolean {
  try {
    const raw = localStorage.getItem(ORDERED_PHONES_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return false;
    return parsed.includes(phone10);
  } catch {
    return false;
  }
}

export function recordLocalPhoneOrder(rawPhone: string): void {
  const phone10 = normalizePhone10(rawPhone);
  if (!phone10) return;
  try {
    const raw = localStorage.getItem(ORDERED_PHONES_STORAGE_KEY);
    const existing = raw ? (JSON.parse(raw) as unknown) : [];
    const list = Array.isArray(existing)
      ? existing.filter((v): v is string => typeof v === 'string')
      : [];
    if (!list.includes(phone10)) {
      list.push(phone10);
      localStorage.setItem(ORDERED_PHONES_STORAGE_KEY, JSON.stringify(list));
    }
  } catch {
    // Storage unavailable
  }
}

export function cartContainsCake(entries: CartEntry[]): boolean {
  return entries.some((entry) => {
    const item: MenuItem = entry.item;
    return Boolean(
      item.isCustomizableCake ||
        item.category === 'Cakes' ||
        item.category === 'Special Cakes'
    );
  });
}

export function findCouponByCode(rawCode: string): CouponRule | undefined {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) return undefined;
  return couponsConfig.find((c) => c.code.toUpperCase() === normalized);
}

export function calculateCouponDiscount(
  coupon: CouponRule,
  subtotal: number
): number {
  if (subtotal <= 0) return 0;
  if (coupon.discountType === 'flat') {
    return Math.min(coupon.discountValue, subtotal);
  }
  const rawDiscount = Math.round((subtotal * coupon.discountValue) / 100);
  const capped =
    typeof coupon.maxDiscount === 'number'
      ? Math.min(rawDiscount, coupon.maxDiscount)
      : rawDiscount;
  return Math.min(capped, subtotal);
}

export interface CouponCartEligibility {
  eligible: boolean;
  reason?: string;
}

export function checkCouponCartEligibility(
  coupon: CouponRule,
  entries: CartEntry[],
  subtotal: number
): CouponCartEligibility {
  if (coupon.requiresCake && !cartContainsCake(entries)) {
    return {
      eligible: false,
      reason: `${coupon.code} is valid only when your cart contains at least 1 Cake.`,
    };
  }
  if (subtotal < coupon.minOrderAmount) {
    const remaining = coupon.minOrderAmount - subtotal;
    return {
      eligible: false,
      reason: `Add ₹${remaining} more (min ₹${coupon.minOrderAmount}) to unlock ${coupon.code}.`,
    };
  }
  return { eligible: true };
}
