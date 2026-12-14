import {
  addDoc,
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { normalizePhone10 } from '../data/couponsConfig';
import type {
  CakeWeight,
  CartEntry,
  CheckoutFormState,
  FulfillmentMode,
  PaymentMethod,
} from '../types/store';

export type OrderStatus = 'NEW' | 'PREPARING' | 'READY' | 'COMPLETED';
export type FirestorePaymentStatus =
  | 'BANK_VERIFIED_PAID'
  | 'PAY_AT_COUNTER';

export interface FirestoreOrderItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  weight: CakeWeight | null;
  cakeMessage: string | null;
}

export interface FirestoreOrder {
  docId: string;
  orderId: string;
  customerName: string;
  customerPhone: string;
  orderType: FulfillmentMode;
  pickupTime: string | null;
  isScheduled: boolean;
  scheduledSlot: string | null;
  address: string | null;
  items: FirestoreOrderItem[];
  subtotal: number;
  couponCode: string | null;
  couponDiscount: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: FirestorePaymentStatus;
  paymentLabel: string;
  razorpayPaymentId: string | null;
  upiReference: string | null;
  orderNote: string | null;
  shadowfaxTrackingId: string | null;
  status: OrderStatus;
  createdAt: Date | null;
}

export interface SaveOrderInput {
  orderId: string;
  entries: CartEntry[];
  form: CheckoutFormState;
  subtotal: number;
  couponCode?: string | null;
  couponDiscount?: number;
  deliveryFee: number;
  totalAmount: number;
  razorpayPaymentId?: string | null;
  shadowfaxTrackingId?: string | null;
}

const ORDERS_COLLECTION = 'orders';

export async function saveOrderToFirestore(
  input: SaveOrderInput
): Promise<string | null> {
  const {
    orderId,
    entries,
    form,
    subtotal,
    couponCode = null,
    couponDiscount = 0,
    deliveryFee,
    totalAmount,
    razorpayPaymentId = null,
    shadowfaxTrackingId = null,
  } = input;

  const items: FirestoreOrderItem[] = entries.map((entry) => ({
    id: entry.item.id,
    name: entry.item.name,
    quantity: entry.quantity,
    unitPrice: entry.unitPriceInr,
    lineTotal: entry.unitPriceInr * entry.quantity,
    weight: entry.selectedWeight ?? null,
    cakeMessage: entry.cakeMessage?.trim() ? entry.cakeMessage.trim() : null,
  }));

  const cleanRazorpayId = razorpayPaymentId?.trim() || null;
  const isRazorpayPaid = Boolean(
    form.paymentMethod === 'RAZORPAY' && cleanRazorpayId
  );
  const paymentMethod: PaymentMethod = isRazorpayPaid
    ? 'RAZORPAY'
    : 'PAY_AT_COUNTER';
  const paymentStatus: FirestorePaymentStatus = isRazorpayPaid
    ? 'BANK_VERIFIED_PAID'
    : 'PAY_AT_COUNTER';
  const paymentLabel = isRazorpayPaid
    ? `AUTO-VERIFIED PAID ONLINE (Txn ID: ${cleanRazorpayId})`
    : 'Pay at Counter Pickup';

  try {
    const docRef = await addDoc(collection(db, ORDERS_COLLECTION), {
      orderId,
      customerName: form.customerName.trim(),
      customerPhone: form.customerPhone.trim(),
      orderType: form.fulfillment,
      pickupTime:
        form.fulfillment === 'pickup' && !form.isScheduled
          ? form.pickupTime
          : null,
      isScheduled: Boolean(form.isScheduled),
      scheduledSlot:
        form.isScheduled && form.scheduledSlot.trim()
          ? form.scheduledSlot.trim()
          : null,
      address:
        form.fulfillment === 'delivery' ? form.deliveryAddress.trim() : null,
      items,
      subtotal,
      couponCode: couponCode ?? null,
      couponDiscount: couponDiscount ?? 0,
      deliveryFee,
      totalAmount,
      paymentMethod,
      paymentStatus,
      paymentLabel,
      razorpayPaymentId: cleanRazorpayId,
      orderNote: form.orderNote.trim() ? form.orderNote.trim() : null,
      shadowfaxTrackingId,
      createdAt: serverTimestamp(),
      status: 'NEW' as OrderStatus,
    });
    return docRef.id;
  } catch (error) {
    console.error('Failed to save order to Firestore:', error);
    return null;
  }
}

/**
 * Checks Firestore 'orders' collection to verify whether a customer's phone
 * number already has any previous order (used for NEWUSER15 anti-abuse).
 */
export async function hasPreviousOrderForPhone(
  rawPhone: string
): Promise<boolean> {
  const trimmed = rawPhone.trim();
  const phone10 = normalizePhone10(trimmed);
  if (!phone10) return false;

  const variants = Array.from(
    new Set(
      [
        trimmed,
        phone10,
        `+91${phone10}`,
        `+91 ${phone10}`,
        `91${phone10}`,
        `0${phone10}`,
      ].filter(Boolean)
    )
  );

  try {
    const multiQuery = query(
      collection(db, ORDERS_COLLECTION),
      where('customerPhone', 'in', variants),
      limit(1)
    );
    const snap = await getDocs(multiQuery);
    return !snap.empty;
  } catch {
    // Fallback to exact equality check if 'in' query is restricted
    try {
      const exactQuery = query(
        collection(db, ORDERS_COLLECTION),
        where('customerPhone', '==', phone10),
        limit(1)
      );
      const snap = await getDocs(exactQuery);
      return !snap.empty;
    } catch (error) {
      console.error('Failed to verify phone order history:', error);
      return false;
    }
  }
}

export function subscribeToOrders(
  onOrders: (orders: FirestoreOrder[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const ordersQuery = query(
    collection(db, ORDERS_COLLECTION),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(
    ordersQuery,
    (snapshot) => {
      const mapped: FirestoreOrder[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const rawCreatedAt = data.createdAt;
        const createdAt =
          rawCreatedAt instanceof Timestamp
            ? rawCreatedAt.toDate()
            : rawCreatedAt && typeof rawCreatedAt.toDate === 'function'
              ? (rawCreatedAt.toDate() as Date)
              : null;

        const rawStatus = String(data.status ?? 'NEW').toUpperCase();
        const status: OrderStatus =
          rawStatus === 'PREPARING' ||
          rawStatus === 'READY' ||
          rawStatus === 'COMPLETED'
            ? rawStatus
            : 'NEW';

        const rawItems = Array.isArray(data.items) ? data.items : [];
        const items: FirestoreOrderItem[] = rawItems.map(
          (item: Record<string, unknown>) => ({
            id: String(item.id ?? ''),
            name: String(item.name ?? 'Item'),
            quantity: Number(item.quantity ?? 1),
            unitPrice: Number(item.unitPrice ?? 0),
            lineTotal: Number(item.lineTotal ?? 0),
            weight:
              item.weight === '500g' || item.weight === '1kg'
                ? item.weight
                : null,
            cakeMessage:
              typeof item.cakeMessage === 'string' && item.cakeMessage.trim()
                ? item.cakeMessage.trim()
                : null,
          })
        );

        const parsedRazorpayId =
          typeof data.razorpayPaymentId === 'string' &&
          data.razorpayPaymentId.trim()
            ? data.razorpayPaymentId.trim()
            : null;
        const parsedUtr =
          typeof data.upiReference === 'string' && data.upiReference.trim()
            ? data.upiReference.trim()
            : null;
        const isBankVerified =
          data.paymentStatus === 'BANK_VERIFIED_PAID' ||
          data.paymentMethod === 'RAZORPAY' ||
          Boolean(parsedRazorpayId);
        const parsedPaymentMethod: PaymentMethod = isBankVerified
          ? 'RAZORPAY'
          : 'PAY_AT_COUNTER';
        const parsedPaymentStatus: FirestorePaymentStatus = isBankVerified
          ? 'BANK_VERIFIED_PAID'
          : 'PAY_AT_COUNTER';
        const parsedPaymentLabel =
          typeof data.paymentLabel === 'string' && data.paymentLabel.trim()
            ? data.paymentLabel
            : isBankVerified
              ? `AUTO-VERIFIED PAID ONLINE${parsedRazorpayId ? ` (Txn ID: ${parsedRazorpayId})` : ''}`
              : 'Pay at Counter Pickup';

        return {
          docId: docSnap.id,
          orderId: String(data.orderId ?? docSnap.id.slice(0, 6).toUpperCase()),
          customerName: String(data.customerName ?? 'Customer'),
          customerPhone: String(data.customerPhone ?? ''),
          orderType: data.orderType === 'delivery' ? 'delivery' : 'pickup',
          pickupTime:
            typeof data.pickupTime === 'string' ? data.pickupTime : null,
          isScheduled: Boolean(data.isScheduled),
          scheduledSlot:
            typeof data.scheduledSlot === 'string' && data.scheduledSlot.trim()
              ? data.scheduledSlot.trim()
              : null,
          address: typeof data.address === 'string' ? data.address : null,
          items,
          subtotal: Number(data.subtotal ?? data.totalAmount ?? 0),
          couponCode:
            typeof data.couponCode === 'string' && data.couponCode.trim()
              ? data.couponCode.trim()
              : null,
          couponDiscount: Number(data.couponDiscount ?? 0),
          deliveryFee: Number(data.deliveryFee ?? 0),
          totalAmount: Number(data.totalAmount ?? 0),
          paymentMethod: parsedPaymentMethod,
          paymentStatus: parsedPaymentStatus,
          paymentLabel: parsedPaymentLabel,
          razorpayPaymentId: parsedRazorpayId,
          upiReference: parsedUtr,
          orderNote: typeof data.orderNote === 'string' ? data.orderNote : null,
          shadowfaxTrackingId:
            typeof data.shadowfaxTrackingId === 'string'
              ? data.shadowfaxTrackingId
              : null,
          status,
          createdAt,
        };
      });

      onOrders(mapped);
    },
    (error) => {
      console.error('Firestore orders listener error:', error);
      onError?.(error);
    }
  );
}

export async function updateOrderStatus(
  docId: string,
  status: OrderStatus
): Promise<void> {
  await updateDoc(doc(db, ORDERS_COLLECTION, docId), { status });
}
