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
  fulfillment: CheckoutFormState['fulfillment'] = 'pickup'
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
  const totalItems = entries.reduce((sum, entry) => sum + entry.quantity, 0);
  const deliveryFee =
    fulfillment === 'delivery' && subtotal > 0 ? SHADOWFAX_DELIVERY_FEE : 0;
  const grandTotal = subtotal + deliveryFee;

  return {
    subtotal,
    zomatoSubtotal,
    totalSavings,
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
  shadowfaxTrackingId?: string
): string {
  const { subtotal, deliveryFee, grandTotal, totalSavings } = calculateTotals(
    entries,
    form.fulfillment
  );

  const ICON_CAKE = '\uD83C\uDF82';
  const ICON_CHECK = '\u2705';
  const ICON_TRUCK = '\uD83D\uDE9A';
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

  const orderTypeLines =
    form.fulfillment === 'pickup'
      ? [
          `*Order Type:* Counter Self-Pickup (Skip the Line)`,
          `*Pickup Time:* ${form.pickupTime}`,
          `*Counter:* ${profile.address}`,
        ]
      : [
          `${ICON_TRUCK} *Order Type:* Local Vikaspuri Delivery (Express Shadowfax Bike)`,
          `*Delivery Address:* ${form.deliveryAddress.trim()}`,
        ];

  const cleanUtr = form.upiReference.replace(/\D/g, '').trim();
  const hasUpiConfirmation =
    form.upiPaidConfirmed || cleanUtr.length === 12;

  const lines: string[] = [
    `${ICON_CAKE} *NEW ORDER - ${profile.name.toUpperCase()}*`,
    `*Order Ref:* #${orderRef}`,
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
  lines.push(`Subtotal: ${formatINR(subtotal)}`);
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

  // Prominent, unmissable Payment & UTR Verification Block
  lines.push(``);
  lines.push(DIVIDER);
  if (form.paymentMethod === 'upi_qr') {
    lines.push(
      hasUpiConfirmation
        ? `${ICON_CHECK} *PAYMENT STATUS: UPI PAID (VERIFY)*`
        : `*PAYMENT STATUS: UPI QR (PENDING VERIFICATION)*`
    );
    if (cleanUtr) {
      lines.push(`*UTR / REF NO: #${cleanUtr}*`);
      lines.push(`*(STAFF: MATCH THIS 12-DIGIT UTR ON PAYTM)*`);
    }
    lines.push(`*UPI ID:* ${profile.upiId}`);
  } else {
    lines.push(`*PAYMENT STATUS: PAY AT COUNTER PICKUP*`);
  }
  lines.push(DIVIDER);

  if (form.fulfillment === 'delivery') {
    const pickupPoint = `${profile.name}, ${profile.address.replace(/,\s*New Delhi$/i, '')}`;
    const paymentStatus =
      form.paymentMethod === 'upi_qr'
        ? hasUpiConfirmation
          ? 'Prepaid - UPI Paid (Verify UTR)'
          : 'Prepaid - UPI QR (Verify)'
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
