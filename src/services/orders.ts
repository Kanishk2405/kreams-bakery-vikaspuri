import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type {
  CakeWeight,
  CartEntry,
  CheckoutFormState,
  FulfillmentMode,
  PaymentMethod,
} from '../types/store';

export type OrderStatus = 'NEW' | 'PREPARING' | 'READY' | 'COMPLETED';
export type FirestorePaymentStatus =
  | 'UPI_PAID'
  | 'UPI_PENDING'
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
  address: string | null;
  items: FirestoreOrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: FirestorePaymentStatus;
  paymentLabel: string;
  upiPaidConfirmed: boolean;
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
  deliveryFee: number;
  totalAmount: number;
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
    deliveryFee,
    totalAmount,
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

  const trimmedUtr =
    form.paymentMethod === 'upi_qr' && form.upiReference.trim()
      ? form.upiReference.trim()
      : null;
  const upiPaidConfirmed =
    form.paymentMethod === 'upi_qr' &&
    Boolean(form.upiPaidConfirmed || trimmedUtr);
  const paymentStatus: FirestorePaymentStatus =
    form.paymentMethod === 'upi_qr'
      ? upiPaidConfirmed
        ? 'UPI_PAID'
        : 'UPI_PENDING'
      : 'PAY_AT_COUNTER';
  const paymentLabel =
    paymentStatus === 'UPI_PAID'
      ? 'Paytm / UPI QR — PAID'
      : paymentStatus === 'UPI_PENDING'
        ? 'Paytm / UPI QR — Pending Verification'
        : 'Pay at Counter Pickup';

  try {
    const docRef = await addDoc(collection(db, ORDERS_COLLECTION), {
      orderId,
      customerName: form.customerName.trim(),
      customerPhone: form.customerPhone.trim(),
      orderType: form.fulfillment,
      pickupTime: form.fulfillment === 'pickup' ? form.pickupTime : null,
      address:
        form.fulfillment === 'delivery' ? form.deliveryAddress.trim() : null,
      items,
      subtotal,
      deliveryFee,
      totalAmount,
      paymentMethod: form.paymentMethod,
      paymentStatus,
      paymentLabel,
      upiPaidConfirmed,
      upiReference: trimmedUtr,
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

        const parsedPaymentMethod: PaymentMethod =
          data.paymentMethod === 'upi_qr' ? 'upi_qr' : 'upi_on_delivery';
        const parsedUtr =
          typeof data.upiReference === 'string' && data.upiReference.trim()
            ? data.upiReference.trim()
            : null;
        const parsedUpiConfirmed = Boolean(
          data.upiPaidConfirmed ||
            data.paymentStatus === 'UPI_PAID' ||
            (parsedPaymentMethod === 'upi_qr' && parsedUtr)
        );
        const parsedPaymentStatus: FirestorePaymentStatus =
          data.paymentStatus === 'UPI_PAID' ||
          data.paymentStatus === 'UPI_PENDING' ||
          data.paymentStatus === 'PAY_AT_COUNTER'
            ? data.paymentStatus
            : parsedPaymentMethod === 'upi_qr'
              ? parsedUpiConfirmed
                ? 'UPI_PAID'
                : 'UPI_PENDING'
              : 'PAY_AT_COUNTER';
        const parsedPaymentLabel =
          typeof data.paymentLabel === 'string' && data.paymentLabel.trim()
            ? data.paymentLabel
            : parsedPaymentStatus === 'UPI_PAID'
              ? 'Paytm / UPI QR — PAID'
              : parsedPaymentStatus === 'UPI_PENDING'
                ? 'Paytm / UPI QR — Pending Verification'
                : 'Pay at Counter Pickup';

        return {
          docId: docSnap.id,
          orderId: String(data.orderId ?? docSnap.id.slice(0, 6).toUpperCase()),
          customerName: String(data.customerName ?? 'Customer'),
          customerPhone: String(data.customerPhone ?? ''),
          orderType: data.orderType === 'delivery' ? 'delivery' : 'pickup',
          pickupTime:
            typeof data.pickupTime === 'string' ? data.pickupTime : null,
          address: typeof data.address === 'string' ? data.address : null,
          items,
          subtotal: Number(data.subtotal ?? data.totalAmount ?? 0),
          deliveryFee: Number(data.deliveryFee ?? 0),
          totalAmount: Number(data.totalAmount ?? 0),
          paymentMethod: parsedPaymentMethod,
          paymentStatus: parsedPaymentStatus,
          paymentLabel: parsedPaymentLabel,
          upiPaidConfirmed: parsedUpiConfirmed,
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
