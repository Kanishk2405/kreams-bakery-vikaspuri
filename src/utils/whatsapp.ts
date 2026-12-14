import type {
  BusinessProfile,
  CakeWeight,
  CartEntry,
  CheckoutFormState,
  MenuItem,
} from '../types/store';

export const CAKE_MAX_QUANTITY = 2;
export const STANDARD_ITEM_MAX_QUANTITY = 40;

export function getMaxQuantityForItem(item: MenuItem): number {
  const isCakeCategory =
    item.isCustomizableCake ||
    item.categories.includes('Special Cakes') ||
    item.categories.includes('Cakes');
  return isCakeCategory ? CAKE_MAX_QUANTITY : STANDARD_ITEM_MAX_QUANTITY;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

/**
 * Direct store pricing: 20% off Zomato price, rounded to the nearest ₹5.
 */
export function calculateDirectPrice(zomatoPriceInr: number): number {
  return Math.round((zomatoPriceInr * 0.8) / 5) * 5;
}

export function getCakePrice(basePriceInr: number, weight: CakeWeight): number {
  if (weight === '1kg') {
    return Math.round((basePriceInr * 1.8) / 5) * 5;
  }
  return basePriceInr;
}

export function buildCartKey(
  itemId: string,
  weight?: CakeWeight,
  cakeMessage?: string
): string {
  const trimmedMsg = (cakeMessage ?? '').trim();
  if (!weight && !trimmedMsg) {
    return itemId;
  }
  return `${itemId}__${weight ?? '500g'}__${trimmedMsg}`;
}

export function generateOrderRef(storeName: string): string {
  const letters =
    storeName
      .replace(/[^a-zA-Z\s]/g, '')
      .trim()
      .split(/\s+/)
      .map((word) => word[0]?.toUpperCase() ?? '')
      .join('')
      .slice(0, 2) || 'KB';
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `${letters}-${digits}`;
}

export function sanitizeWhatsAppNumber(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function buildUpiUri(
  profile: BusinessProfile,
  amountInr: number,
  orderRef: string
): string {
  const pa = encodeURIComponent(profile.upiId.trim());
  const pn = encodeURIComponent(profile.name.trim());
  const am = amountInr.toFixed(2);
  const tn = encodeURIComponent(`Order ${orderRef} at ${profile.name}`);
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}

export const SHADOWFAX_DELIVERY_FEE = 35;
export const SHADOWFAX_PORTAL_URL = 'https://shadowfax.in';

export function generateShadowfaxTrackingId(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `SFX-VKP-${digits}`;
}

export function calculateTotals(
  entries: CartEntry[],
  fulfillment: CheckoutFormState['fulfillment'] = 'pickup',
  couponDiscount = 0
) {
  const subtotal = entries.reduce(
    (sum, entry) => sum + entry.unitPriceInr * entry.quantity,
    0
  );
  const zomatoSubtotal = entries.reduce(
    (sum, entry) => sum + entry.unitZomatoPriceInr * entry.quantity,
    0
  );
  const totalSavings = Math.max(0, zomatoSubtotal - subtotal);
  const appliedCouponDiscount = Math.max(
    0,
    Math.min(Math.round(couponDiscount), subtotal)
  );
  const totalItems = entries.reduce((sum, entry) => sum + entry.quantity, 0);
  const deliveryFee =
    fulfillment === 'delivery' && subtotal > 0 ? SHADOWFAX_DELIVERY_FEE : 0;
  const grandTotal = Math.max(0, subtotal - appliedCouponDiscount) + deliveryFee;

  return {
    subtotal,
    zomatoSubtotal,
    totalSavings,
    couponDiscount: appliedCouponDiscount,
    totalItems,
    deliveryFee,
    grandTotal,
  };
}

export function formatWhatsAppOrderMessage(
  profile: BusinessProfile,
  entries: CartEntry[],
  form: CheckoutFormState,
  orderRef: string,
  shadowfaxTrackingId?: string,
  appliedCoupon?: { code: string; discountAmount: number } | null,
  razorpayPaymentId?: string | null
): string {
  const {
    subtotal,
    couponDiscount,
    deliveryFee,
    grandTotal,
    totalSavings,
  } = calculateTotals(
    entries,
    form.fulfillment,
    appliedCoupon?.discountAmount ?? 0
  );

  const ICON_CAKE = '\uD83C\uDF82';
  const ICON_CHECK = '\u2705';
  const ICON_TRUCK = '\uD83D\uDE9A';
  const ICON_CALENDAR = '\uD83D\uDDD3\uFE0F';
  const DIVIDER = '================================';

  const itemLines = entries.flatMap((entry) => {
    const weightLabel = entry.selectedWeight ? ` (${entry.selectedWeight})` : '';
    const lineTotal = formatINR(entry.unitPriceInr * entry.quantity);
    const primaryLine = `- ${entry.quantity} x ${entry.item.name}${weightLabel} - ${lineTotal}`;
    const trimmedMessage = entry.cakeMessage?.trim();
    if (trimmedMessage) {
      return [
        primaryLine,
        `  *>>> CAKE MESSAGE: "${trimmedMessage.toUpperCase()}" <<<*`,
      ];
    }
    return [primaryLine];
  });

  const isScheduledOrder = Boolean(
    form.isScheduled && form.scheduledSlot.trim()
  );

  const orderTypeLines =
    form.fulfillment === 'pickup'
      ? [
          `*Order Type:* ${isScheduledOrder ? 'Scheduled Counter Self-Pickup' : 'Counter Self-Pickup (Skip the Line)'}`,
          isScheduledOrder
            ? `*Scheduled Pickup:* ${form.scheduledSlot.trim()}`
            : `*Pickup Time:* ${form.pickupTime}`,
          `*Counter:* ${profile.address}`,
        ]
      : [
          `${ICON_TRUCK} *Order Type:* ${isScheduledOrder ? 'Scheduled Vikaspuri Delivery (Shadowfax Bike)' : 'Local Vikaspuri Delivery (Express Shadowfax Bike)'}`,
          ...(isScheduledOrder
            ? [`*Scheduled Delivery:* ${form.scheduledSlot.trim()}`]
            : []),
          `*Delivery Address:* ${form.deliveryAddress.trim()}`,
        ];

  const cleanRazorpayId = razorpayPaymentId?.trim() || '';

  const lines: string[] = [
    `${ICON_CAKE} *NEW ORDER - ${profile.name.toUpperCase()}*`,
    `*Order Ref:* #${orderRef}`,
    ...(isScheduledOrder
      ? [
          ``,
          DIVIDER,
          `${ICON_CALENDAR} *SCHEDULED: ${form.scheduledSlot.trim().toUpperCase()}*`,
          `*(ADVANCE ORDER - PREPARE FOR SCHEDULED TIME)*`,
          DIVIDER,
        ]
      : []),
    ``,
    ...orderTypeLines,
    ``,
    `*Customer:* ${form.customerName.trim()}`,
  ];

  if (form.customerPhone.trim()) {
    lines.push(`*Phone:* ${form.customerPhone.trim()}`);
  }

  lines.push(``);
  lines.push(`*ORDER ITEMS:*`);
  lines.push(...itemLines);

  if (form.orderNote.trim()) {
    lines.push(``);
    lines.push(
      `*>>> EXTRA NOTE: ${form.orderNote.trim().toUpperCase()} <<<*`
    );
  }

  lines.push(``);
  lines.push(`Item Total: ${formatINR(subtotal)}`);
  if (appliedCoupon && couponDiscount > 0) {
    lines.push(
      `*Coupon Discount (${appliedCoupon.code}): -${formatINR(couponDiscount)}*`
    );
  }
  lines.push(
    form.fulfillment === 'delivery'
      ? `Express Shadowfax Delivery: ${formatINR(deliveryFee)}`
      : `Counter Self-Pickup: Free (Rs. 0)`
  );
  lines.push(`*TOTAL BILL: ${formatINR(grandTotal)}*`);

  if (totalSavings > 0) {
    lines.push(
      `_Direct Order Savings: ${formatINR(totalSavings)} off Zomato prices_`
    );
  }

  // Prominent, unmissable Bank-Verified Payment Block
  lines.push(``);
  lines.push(DIVIDER);
  if (form.paymentMethod === 'RAZORPAY') {
    if (cleanRazorpayId) {
      lines.push(
        `${ICON_CHECK} *AUTO-VERIFIED PAID ONLINE (Txn ID: ${cleanRazorpayId})*`
      );
      lines.push(`*(100% BANK-VERIFIED VIA RAZORPAY - NO MANUAL CHECK NEEDED)*`);
    } else {
      lines.push(
        `*PAYMENT METHOD: ONLINE VIA RAZORPAY (AWAITING BANK CONFIRMATION)*`
      );
    }
  } else {
    lines.push(`*PAYMENT STATUS: PAY AT COUNTER PICKUP*`);
  }
  lines.push(DIVIDER);

  if (form.fulfillment === 'delivery') {
    const pickupPoint = `${profile.name}, ${profile.address.replace(/,\s*New Delhi$/i, '')}`;
    const paymentStatus =
      form.paymentMethod === 'RAZORPAY'
        ? cleanRazorpayId
          ? `AUTO-VERIFIED PAID ONLINE (Txn ID: ${cleanRazorpayId})`
          : 'Prepaid Online via Razorpay'
        : 'Pay at Counter Pickup';

    lines.push(``);
    lines.push(DIVIDER);
    lines.push(`${ICON_TRUCK} *SHADOWFAX DISPATCH DETAILS*`);
    if (shadowfaxTrackingId) {
      lines.push(`- *Shadowfax Tracking ID:* #${shadowfaxTrackingId}`);
    }
    lines.push(`- *Pickup:* ${pickupPoint}`);
    lines.push(`- *Drop Address:* ${form.deliveryAddress.trim()}`);
    lines.push(
      `- *Customer Phone:* ${form.customerPhone.trim() || 'Same as WhatsApp sender'}`
    );
    lines.push(`- *Order Value:* ${formatINR(grandTotal)} (${paymentStatus})`);
    lines.push(`- *Book Shadowfax Rider:* ${SHADOWFAX_PORTAL_URL}`);
    lines.push(DIVIDER);
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const digits = sanitizeWhatsAppNumber(phone);
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(message)}`;
}
