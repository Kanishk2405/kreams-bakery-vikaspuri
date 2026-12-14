import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bike,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Loader2,
  Lock,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Store,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PICKUP_TIME_SLOTS } from '../data/bakeryMenu';
import type {
  BusinessProfile,
  CartEntry,
  CheckoutFormState,
  MenuItem,
} from '../types/store';
import {
  buildWhatsAppUrl,
  calculateTotals,
  formatINR,
  formatWhatsAppOrderMessage,
  generateOrderRef,
  generateShadowfaxTrackingId,
  getMaxQuantityForItem,
} from '../utils/whatsapp';
import {
  hasPreviousOrderForPhone,
  saveOrderToFirestore,
} from '../services/orders';
import {
  calculateCouponDiscount,
  checkCouponCartEligibility,
  findCouponByCode,
  hasLocalPreviousOrder,
  normalizePhone10,
  recordLocalPhoneOrder,
  type AppliedCoupon,
} from '../data/couponsConfig';
import { getDefaultScheduleSelection } from '../utils/scheduling';
import {
  createRazorpayInstance,
  loadRazorpayCheckoutScript,
  verifyRazorpayPaymentOnServer,
} from '../utils/razorpay';
import { BulkOrderNotice } from './BulkOrderNotice';
import { CheckoutAddOnsCarousel } from './CheckoutAddOnsCarousel';
import { CheckoutCouponSection } from './CheckoutCouponSection';
import { CheckoutScheduleSelector } from './CheckoutScheduleSelector';
import {
  ShadowfaxTrackingModal,
  type ShadowfaxDispatchSession,
} from './ShadowfaxTrackingModal';

const ONLINE_PAYMENT_BADGES = [
  'UPI',
  'GPay',
  'PhonePe',
  'Paytm',
  'Cards',
  'NetBanking',
  'Wallets',
] as const;

interface CheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  profile: BusinessProfile;
  entries: CartEntry[];
  onAddItem: (item: MenuItem) => void;
  onUpdateQuantity: (cartKey: string, delta: number) => void;
  onClearCart: () => void;
}

function createInitialForm(): CheckoutFormState {
  const defaultSchedule = getDefaultScheduleSelection();
  return {
    customerName: '',
    customerPhone: '',
    fulfillment: 'pickup',
    isScheduled: false,
    scheduledDate: defaultSchedule.isoDate,
    scheduledTimeMinutes: defaultSchedule.minutes,
    scheduledSlot: defaultSchedule.slotLabel,
    deliveryAddress: '',
    pickupTime: PICKUP_TIME_SLOTS[0],
    paymentMethod: 'RAZORPAY',
    orderNote: '',
  };
}

export function CheckoutDrawer({
  isOpen,
  onClose,
  profile,
  entries,
  onAddItem,
  onUpdateQuantity,
  onClearCart,
}: CheckoutDrawerProps) {
  const [form, setForm] = useState<CheckoutFormState>(createInitialForm);
  const [orderRef, setOrderRef] = useState<string>(() =>
    generateOrderRef(profile.name)
  );
  const [showErrors, setShowErrors] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [isOpeningRazorpay, setIsOpeningRazorpay] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [orderDispatched, setOrderDispatched] = useState<{
    ref: string;
    message: string;
    url: string;
    secondaryUrl: string;
    total: number;
    razorpayPaymentId?: string | null;
  } | null>(null);
  const [isBookingShadowfax, setIsBookingShadowfax] = useState(false);
  const [shadowfaxSession, setShadowfaxSession] =
    useState<ShadowfaxDispatchSession | null>(null);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(
    null
  );
  const [verifiedNewUserPhone, setVerifiedNewUserPhone] = useState<
    string | null
  >(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [needsPhoneFocus, setNeedsPhoneFocus] = useState(false);
  const [isVerifyingCoupon, setIsVerifyingCoupon] = useState(false);
  const phoneInputRef = useRef<HTMLInputElement | null>(null);
  const bookingTimerRef = useRef<number | null>(null);
  const savedOrderRefsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    return () => {
      if (bookingTimerRef.current !== null) {
        window.clearTimeout(bookingTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      if (bookingTimerRef.current !== null) {
        window.clearTimeout(bookingTimerRef.current);
        bookingTimerRef.current = null;
      }
      setIsBookingShadowfax(false);
      return;
    }
    setOrderRef(generateOrderRef(profile.name));
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !shadowfaxSession && !isBookingShadowfax) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, profile.name, shadowfaxSession, isBookingShadowfax]);

  const rawSubtotal = useMemo(
    () =>
      entries.reduce(
        (sum, entry) => sum + entry.unitPriceInr * entry.quantity,
        0
      ),
    [entries]
  );

  const appliedCoupon: AppliedCoupon | null = useMemo(() => {
    if (!appliedCouponCode) return null;
    const rule = findCouponByCode(appliedCouponCode);
    if (!rule) return null;
    const eligibility = checkCouponCartEligibility(rule, entries, rawSubtotal);
    if (!eligibility.eligible) return null;
    const discountAmount = calculateCouponDiscount(rule, rawSubtotal);
    if (discountAmount <= 0) return null;
    return {
      code: rule.code,
      discountAmount,
      description: rule.description,
    };
  }, [appliedCouponCode, entries, rawSubtotal]);

  // Automatically remove active coupon if cart changes break its rules
  useEffect(() => {
    if (!appliedCouponCode) return;
    const rule = findCouponByCode(appliedCouponCode);
    if (!rule) {
      setAppliedCouponCode(null);
      return;
    }
    const eligibility = checkCouponCartEligibility(rule, entries, rawSubtotal);
    if (!eligibility.eligible) {
      setAppliedCouponCode(null);
      setVerifiedNewUserPhone(null);
      setNeedsPhoneFocus(false);
      setCouponError(
        `${rule.code} removed: ${eligibility.reason ?? 'Cart no longer qualifies.'}`
      );
    }
  }, [appliedCouponCode, entries, rawSubtotal]);

  // Anti-abuse: if NEWUSER15 is active and customer edits their phone number, require re-verification
  useEffect(() => {
    if (appliedCouponCode !== 'NEWUSER15' || !verifiedNewUserPhone) return;
    const currentPhone10 = normalizePhone10(form.customerPhone);
    if (currentPhone10 !== verifiedNewUserPhone) {
      setAppliedCouponCode(null);
      setVerifiedNewUserPhone(null);
      setNeedsPhoneFocus(false);
      setCouponError(
        'Mobile number changed — please tap Apply on NEWUSER15 again to verify.'
      );
    }
  }, [appliedCouponCode, verifiedNewUserPhone, form.customerPhone]);

  const totals = useMemo(
    () =>
      calculateTotals(
        entries,
        form.fulfillment,
        appliedCoupon?.discountAmount ?? 0
      ),
    [entries, form.fulfillment, appliedCoupon?.discountAmount]
  );

  const totalQtyByItemId = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of entries) {
      map.set(entry.item.id, (map.get(entry.item.id) ?? 0) + entry.quantity);
    }
    return map;
  }, [entries]);

  const hasItemAtMaxLimit = useMemo(
    () =>
      entries.some(
        (entry) =>
          (totalQtyByItemId.get(entry.item.id) ?? 0) >=
          getMaxQuantityForItem(entry.item)
      ),
    [entries, totalQtyByItemId]
  );

  const formattedMessage = useMemo(
    () =>
      formatWhatsAppOrderMessage(
        profile,
        entries,
        form,
        orderRef,
        undefined,
        appliedCoupon
      ),
    [profile, entries, form, orderRef, appliedCoupon]
  );

  const whatsappUrl = useMemo(
    () => buildWhatsAppUrl(profile.primaryWhatsApp, formattedMessage),
    [profile.primaryWhatsApp, formattedMessage]
  );

  const secondaryWhatsappUrl = useMemo(
    () => buildWhatsAppUrl(profile.secondaryWhatsApp, formattedMessage),
    [profile.secondaryWhatsApp, formattedMessage]
  );

  const isOnlineRazorpay = form.paymentMethod === 'RAZORPAY';

  const nameError =
    form.customerName.trim().length < 2 ? 'Enter your name for the order' : '';
  const addressError =
    form.fulfillment === 'delivery' && form.deliveryAddress.trim().length < 6
      ? 'Enter your Vikaspuri delivery address & landmark'
      : '';
  const phoneError =
    form.fulfillment === 'delivery' &&
    form.customerPhone.replace(/\D/g, '').length < 10
      ? 'Enter a 10-digit phone number for the Shadowfax rider'
      : '';
  const scheduleError =
    form.isScheduled && !form.scheduledSlot.trim()
      ? 'Please select a valid upcoming date and time slot (10:30 AM – 11:00 PM)'
      : '';

  const isFormValid =
    entries.length > 0 &&
    !nameError &&
    !addressError &&
    !phoneError &&
    !scheduleError;

  const handleCopyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleInvalidClick = () => {
    setShowErrors(true);
  };

  const handleFocusPhoneField = () => {
    const el = phoneInputRef.current;
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      el.focus();
    }, 180);
  };

  const handleApplyCoupon = async (rawCode: string): Promise<boolean> => {
    const trimmed = rawCode.trim().toUpperCase();
    setCouponError(null);
    setNeedsPhoneFocus(false);

    if (!trimmed) {
      setCouponError('Please enter a promo code.');
      return false;
    }

    const rule = findCouponByCode(trimmed);
    if (!rule) {
      setCouponError(
        `Promo code "${trimmed}" is invalid. View available coupons below.`
      );
      return false;
    }

    // Check first-time user phone requirement for NEWUSER15 first
    if (rule.newUserOnly) {
      const phone10 = normalizePhone10(form.customerPhone);
      if (!phone10) {
        setNeedsPhoneFocus(true);
        setCouponError(
          'Enter your 10-digit mobile number above first to unlock New User offer'
        );
        return false;
      }

      const cartCheck = checkCouponCartEligibility(rule, entries, rawSubtotal);
      if (!cartCheck.eligible) {
        setCouponError(cartCheck.reason ?? 'Order does not qualify for this coupon.');
        return false;
      }

      // Instant localStorage anti-abuse check
      if (hasLocalPreviousOrder(phone10)) {
        setCouponError(
          'This coupon is valid only for first-time customers. Try KREAMS10 instead!'
        );
        return false;
      }

      // Verify against Firestore 'orders' collection
      setIsVerifyingCoupon(true);
      try {
        const hasOrderedBefore = await hasPreviousOrderForPhone(
          form.customerPhone
        );
        if (hasOrderedBefore) {
          recordLocalPhoneOrder(form.customerPhone);
          setCouponError(
            'This coupon is valid only for first-time customers. Try KREAMS10 instead!'
          );
          return false;
        }
      } finally {
        setIsVerifyingCoupon(false);
      }

      // Strictly replace any existing active coupon (never stack)
      setVerifiedNewUserPhone(phone10);
      setAppliedCouponCode(rule.code);
      return true;
    }

    const cartCheck = checkCouponCartEligibility(rule, entries, rawSubtotal);
    if (!cartCheck.eligible) {
      setCouponError(
        cartCheck.reason ?? 'Order does not qualify for this coupon.'
      );
      return false;
    }

    // Strictly replace any existing active coupon (never stack)
    setVerifiedNewUserPhone(null);
    setAppliedCouponCode(rule.code);
    return true;
  };

  const handleRemoveCoupon = () => {
    setAppliedCouponCode(null);
    setVerifiedNewUserPhone(null);
    setCouponError(null);
    setNeedsPhoneFocus(false);
  };

  const persistOrderOnce = (
    refId: string,
    shadowfaxTrackingId?: string | null,
    razorpayPaymentId?: string | null
  ) => {
    if (savedOrderRefsRef.current.has(refId)) return;
    savedOrderRefsRef.current.add(refId);
    recordLocalPhoneOrder(form.customerPhone);
    void saveOrderToFirestore({
      orderId: refId,
      entries,
      form,
      subtotal: totals.subtotal,
      couponCode: appliedCoupon?.code ?? null,
      couponDiscount: totals.couponDiscount,
      deliveryFee: totals.deliveryFee,
      totalAmount: totals.grandTotal,
      razorpayPaymentId: razorpayPaymentId ?? null,
      shadowfaxTrackingId: shadowfaxTrackingId ?? null,
    });
  };

  const handleCounterPickupWhatsAppClick = () => {
    setShowErrors(false);
    setPaymentError(null);
    persistOrderOnce(orderRef, null, null);
    setOrderDispatched({
      ref: orderRef,
      message: formattedMessage,
      url: whatsappUrl,
      secondaryUrl: secondaryWhatsappUrl,
      total: totals.grandTotal,
      razorpayPaymentId: null,
    });
  };

  const finalizeVerifiedDeliveryOrder = (razorpayPaymentId: string) => {
    setShowErrors(false);
    setIsBookingShadowfax(true);

    const trackingId = generateShadowfaxTrackingId();
    persistOrderOnce(orderRef, trackingId, razorpayPaymentId);

    if (bookingTimerRef.current !== null) {
      window.clearTimeout(bookingTimerRef.current);
    }

    bookingTimerRef.current = window.setTimeout(() => {
      bookingTimerRef.current = null;
      const messageWithTracking = formatWhatsAppOrderMessage(
        profile,
        entries,
        form,
        orderRef,
        trackingId,
        appliedCoupon,
        razorpayPaymentId
      );
      const urlWithTracking = buildWhatsAppUrl(
        profile.primaryWhatsApp,
        messageWithTracking
      );
      const secondaryUrlWithTracking = buildWhatsAppUrl(
        profile.secondaryWhatsApp,
        messageWithTracking
      );
      const pickupAddress = `${profile.name}, ${profile.address.replace(/,\s*New Delhi$/i, '')}`;

      setIsBookingShadowfax(false);
      setShadowfaxSession({
        trackingId,
        orderRef,
        pickupAddress,
        dropAddress: form.deliveryAddress.trim(),
        customerName: form.customerName.trim(),
        customerPhone: form.customerPhone.trim(),
        totalItems: totals.totalItems,
        grandTotal: totals.grandTotal,
        paymentStatus: `✅ AUTO-VERIFIED PAID ONLINE (Txn ID: ${razorpayPaymentId})`,
        whatsappMessage: messageWithTracking,
        whatsappUrl: urlWithTracking,
        secondaryWhatsappUrl: secondaryUrlWithTracking,
      });
    }, 1500);
  };

  const finalizeVerifiedPickupOrder = (razorpayPaymentId: string) => {
    persistOrderOnce(orderRef, null, razorpayPaymentId);
    const verifiedMessage = formatWhatsAppOrderMessage(
      profile,
      entries,
      form,
      orderRef,
      undefined,
      appliedCoupon,
      razorpayPaymentId
    );
    const verifiedUrl = buildWhatsAppUrl(
      profile.primaryWhatsApp,
      verifiedMessage
    );
    const verifiedSecondaryUrl = buildWhatsAppUrl(
      profile.secondaryWhatsApp,
      verifiedMessage
    );

    setOrderDispatched({
      ref: orderRef,
      message: verifiedMessage,
      url: verifiedUrl,
      secondaryUrl: verifiedSecondaryUrl,
      total: totals.grandTotal,
      razorpayPaymentId,
    });
  };

  const handleRazorpayCheckout = async () => {
    if (!isFormValid) {
      setShowErrors(true);
      return;
    }
    if (isOpeningRazorpay || isBookingShadowfax) return;

    setShowErrors(false);
    setPaymentError(null);
    setIsOpeningRazorpay(true);

    const sdkReady = await loadRazorpayCheckoutScript();
    if (!sdkReady) {
      setIsOpeningRazorpay(false);
      setPaymentError(
        'Payment not completed — order was not placed (could not load Razorpay checkout).'
      );
      return;
    }

    let handlerCompleted = false;
    const amountInPaise = Math.round(totals.grandTotal * 100);

    const rzp = createRazorpayInstance({
      key: profile.razorpayKeyId,
      amount: amountInPaise,
      currency: 'INR',
      name: profile.name,
      description: `Order #${orderRef} · ${
        form.fulfillment === 'delivery'
          ? 'Vikaspuri Delivery'
          : 'Counter Self-Pickup'
      }`,
      image: '/favicon.png',
      prefill: {
        name: form.customerName.trim(),
        contact: form.customerPhone.trim(),
      },
      notes: {
        orderRef,
        fulfillment: form.fulfillment,
        scheduledSlot: form.isScheduled ? form.scheduledSlot : 'Instant',
      },
      theme: {
        color: '#D32F2F',
      },
      modal: {
        ondismiss: () => {
          if (!handlerCompleted) {
            setIsOpeningRazorpay(false);
            setPaymentError('Payment not completed — order was not placed');
          }
        },
      },
      handler: async (response) => {
        const paymentId = response?.razorpay_payment_id?.trim();
        if (!paymentId) {
          setIsOpeningRazorpay(false);
          setPaymentError('Payment not completed — order was not placed');
          return;
        }

        const verification = await verifyRazorpayPaymentOnServer(response);
        if (!verification.ok) {
          setIsOpeningRazorpay(false);
          setPaymentError(
            'Payment verification failed — order was not placed'
          );
          return;
        }

        handlerCompleted = true;
        setIsOpeningRazorpay(false);
        setPaymentError(null);

        if (form.fulfillment === 'delivery') {
          finalizeVerifiedDeliveryOrder(paymentId);
        } else {
          finalizeVerifiedPickupOrder(paymentId);
        }
      },
    });

    if (!rzp) {
      setIsOpeningRazorpay(false);
      setPaymentError('Payment not completed — order was not placed');
      return;
    }

    rzp.on('payment.failed', () => {
      if (!handlerCompleted) {
        setIsOpeningRazorpay(false);
        setPaymentError('Payment not completed — order was not placed');
      }
    });

    try {
      rzp.open();
    } catch {
      setIsOpeningRazorpay(false);
      setPaymentError('Payment not completed — order was not placed');
    }
  };

  const handleStartFresh = () => {
    onClearCart();
    setOrderDispatched(null);
    setShadowfaxSession(null);
    setIsBookingShadowfax(false);
    setIsOpeningRazorpay(false);
    setPaymentError(null);
    setShowErrors(false);
    setAppliedCouponCode(null);
    setVerifiedNewUserPhone(null);
    setCouponError(null);
    setNeedsPhoneFocus(false);
    setForm((prev) => ({
      ...createInitialForm(),
      customerName: prev.customerName,
      customerPhone: prev.customerPhone,
    }));
    onClose();
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch"
          role="dialog"
          aria-modal="true"
          aria-label="Checkout drawer"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#3E2723]/45 backdrop-blur-[2px]"
          />

          {/* Slide-over sheet */}
          <motion.div
            initial={{ y: '100%', x: 0 }}
            animate={{ y: 0, x: 0 }}
            exit={{ y: '100%', x: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-[#FFFDF9] shadow-2xl sm:max-h-full sm:max-w-[476px] sm:rounded-none sm:border-l sm:border-[#EADFD4]"
          >
            {/* Mobile drag handle */}
            <div
              className="flex justify-center pt-3 pb-1 sm:hidden"
              aria-hidden="true"
            >
              <div className="h-1.5 w-10 rounded-full bg-[#DECFC1]" />
            </div>

            {/* Drawer Header */}
            <div className="flex items-center justify-between gap-4 border-b border-[#EADFD4] bg-white px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#3E2723]">
                  {orderDispatched ? 'Order Ready on WhatsApp' : 'Your Bakery Order'}
                </h2>
                <p className="mt-0.5 text-xs text-[#6D544C]">
                  {orderDispatched
                    ? `Reference #${orderDispatched.ref} · ${profile.name}`
                    : `${profile.name} · Ref #${orderRef}`}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close checkout drawer"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#6D544C] hover:bg-[#F7F1E8] hover:text-[#3E2723] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D32F2F]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {orderDispatched ? (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-[#166534]/20 bg-[#166534]/5 p-5">
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#166534] text-white shrink-0">
                        <Check className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[#3E2723]">
                          {orderDispatched.razorpayPaymentId
                            ? `Payment Confirmed — ${formatINR(orderDispatched.total)}`
                            : `WhatsApp order ready — ${formatINR(orderDispatched.total)}`}
                        </p>
                        {orderDispatched.razorpayPaymentId && (
                          <p className="mt-1 inline-flex items-center rounded-md bg-[#166534]/10 px-2 py-0.5 font-mono text-[11px] font-bold text-[#166534]">
                            ✅ AUTO-VERIFIED PAID ONLINE (Txn ID:{' '}
                            {orderDispatched.razorpayPaymentId})
                          </p>
                        )}
                        <p className="mt-1 text-xs leading-relaxed text-[#6D544C]">
                          Tap send inside WhatsApp so our counter at D-Block Market can confirm your
                          order immediately. You can also copy the message below.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#EADFD4] bg-white p-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EADFD4]">
                      <span className="text-xs font-medium text-[#6D544C]">
                        Formatted WhatsApp Message
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(orderDispatched.message)}
                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#D32F2F] hover:bg-[#D32F2F]/10 transition-colors cursor-pointer"
                      >
                        {copiedMsg ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Copy text</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="mt-3 whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#3E2723]">
                      {orderDispatched.message}
                    </pre>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <a
                      href={orderDispatched.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-3 text-sm font-semibold text-white hover:bg-[#15803D] transition-colors"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Confirm &amp; Send Order Details on WhatsApp</span>
                      <ExternalLink
                        className="h-3.5 w-3.5 opacity-80"
                        aria-hidden="true"
                      />
                    </a>
                    <div className="py-1 text-center">
                      <a
                        href={orderDispatched.secondaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#6D544C] underline decoration-[#D8C9BC] underline-offset-4 hover:text-[#3E2723] hover:decoration-[#3E2723] transition-colors"
                      >
                        <span>Counter busy? Send to Owner Backup WhatsApp</span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    </div>
                    <button
                      type="button"
                      onClick={handleStartFresh}
                      className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#EADFD4] bg-white px-4 py-2.5 text-sm font-medium text-[#3E2723] hover:bg-[#F7F1E8] transition-colors cursor-pointer"
                    >
                      Clear Cart &amp; Start New Order
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderDispatched(null)}
                      className="py-2 text-xs font-medium text-[#6D544C] hover:text-[#3E2723] transition-colors cursor-pointer"
                    >
                      Edit Order Details
                    </button>
                  </div>
                </div>
              ) : entries.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7F1E8] text-[#6D544C]">
                    <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="mt-4 text-base font-semibold text-[#3E2723]">
                    Your cart is empty
                  </p>
                  <p className="mt-1 max-w-xs text-sm text-[#6D544C]">
                    Add custom birthday cakes, pastries, or hot Vikaspuri snacks to skip the
                    counter queue.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#3E2723] px-5 py-2.5 text-sm font-medium text-[#FFFDF9] hover:bg-[#D32F2F] transition-colors cursor-pointer"
                  >
                    Browse Menu
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {!profile.isOpen && (
                    <div className="rounded-xl border border-[#D32F2F]/25 bg-[#D32F2F]/5 px-4 py-3 text-xs leading-relaxed text-[#8C1D1D]">
                      {profile.name} is currently marked closed. You can still send a WhatsApp
                      pre-order for our next baking window ({profile.hours}).
                    </div>
                  )}

                  {/* Section 1: Itemized Cart */}
                  <section aria-label="Order items">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6D544C]">
                        Items ({totals.totalItems})
                      </h3>
                      <button
                        type="button"
                        onClick={onClearCart}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#6D544C] hover:text-[#D32F2F] transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Clear</span>
                      </button>
                    </div>

                    <div className="mt-2.5 divide-y divide-[#EADFD4] rounded-2xl border border-[#EADFD4] bg-white">
                      {entries.map((entry) => {
                        const maxQty = getMaxQuantityForItem(entry.item);
                        const isAtMaxLimit =
                          (totalQtyByItemId.get(entry.item.id) ?? 0) >= maxQty;

                        return (
                          <div
                            key={entry.cartKey}
                            className="flex items-start justify-between gap-3 px-4 py-3.5"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-[#3E2723] leading-snug">
                                {entry.item.name}
                                {entry.selectedWeight && (
                                  <span className="ml-1.5 font-medium text-[#D32F2F]">
                                    ({entry.selectedWeight})
                                  </span>
                                )}
                              </p>
                              {entry.cakeMessage && entry.cakeMessage.trim() && (
                                <p className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-[#EADFD4] bg-[#FFF5E8] px-2 py-0.5 text-xs font-medium text-[#3E2723] leading-snug">
                                  <span aria-hidden="true">🎂</span>
                                  <span>
                                    Msg: &ldquo;{entry.cakeMessage.trim()}&rdquo;
                                  </span>
                                </p>
                              )}
                              <p className="mt-0.5 flex items-center gap-1.5 text-xs tabular-nums text-[#6D544C]">
                                <span>{formatINR(entry.unitPriceInr)} each</span>
                                {entry.unitZomatoPriceInr > entry.unitPriceInr && (
                                  <span className="line-through text-[#9A847C]">
                                    {formatINR(entry.unitZomatoPriceInr)}
                                  </span>
                                )}
                                {isAtMaxLimit && (
                                  <span className="font-medium text-[#D32F2F]">
                                    · Max {maxQty}
                                  </span>
                                )}
                              </p>
                            </div>

                            <div className="flex items-center gap-3 shrink-0 pt-0.5">
                              <div className="inline-flex items-center rounded-lg border border-[#EADFD4] bg-[#FFFDF9]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateQuantity(entry.cartKey, -1)
                                  }
                                  aria-label={`Decrease quantity of ${entry.item.name}`}
                                  className="flex h-8 w-8 items-center justify-center text-[#3E2723] hover:bg-[#F7F1E8] rounded-l-lg transition-colors cursor-pointer"
                                >
                                  <Minus
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </button>
                                <span className="min-w-[24px] text-center text-xs font-semibold tabular-nums text-[#3E2723]">
                                  {entry.quantity}
                                </span>
                                <button
                                  type="button"
                                  disabled={isAtMaxLimit}
                                  onClick={() =>
                                    onUpdateQuantity(entry.cartKey, 1)
                                  }
                                  aria-label={
                                    isAtMaxLimit
                                      ? `Maximum limit of ${maxQty} reached for ${entry.item.name}`
                                      : `Increase quantity of ${entry.item.name}`
                                  }
                                  title={
                                    isAtMaxLimit
                                      ? `Max limit of ${maxQty} reached`
                                      : undefined
                                  }
                                  className={`flex h-8 w-8 items-center justify-center rounded-r-lg transition-colors ${
                                    isAtMaxLimit
                                      ? 'text-[#B5A29A] opacity-50 cursor-not-allowed'
                                      : 'text-[#3E2723] hover:bg-[#F7F1E8] cursor-pointer'
                                  }`}
                                >
                                  <Plus
                                    className="h-3.5 w-3.5"
                                    aria-hidden="true"
                                  />
                                </button>
                              </div>
                              <span className="min-w-[54px] text-right text-sm font-semibold tabular-nums text-[#3E2723]">
                                {formatINR(entry.unitPriceInr * entry.quantity)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Zomato-style Complete Your Order / Smart Cart-Aware Add-Ons Carousel */}
                    <CheckoutAddOnsCarousel
                      entries={entries}
                      onAddItem={onAddItem}
                    />

                    {/* Zomato-style Promo / Coupon Code Section */}
                    <CheckoutCouponSection
                      entries={entries}
                      subtotal={totals.subtotal}
                      appliedCoupon={appliedCoupon}
                      isVerifying={isVerifyingCoupon}
                      couponError={couponError}
                      needsPhoneFocus={needsPhoneFocus}
                      onApplyCode={handleApplyCoupon}
                      onRemoveCoupon={handleRemoveCoupon}
                      onFocusPhoneField={handleFocusPhoneField}
                    />

                    {/* Bill Summary */}
                    <div className="mt-4 overflow-hidden rounded-2xl border border-[#EADFD4] bg-white">
                      <div className="space-y-1.5 bg-[#FFFDF9] px-4 py-3.5 text-xs">
                        <div className="flex justify-between text-[#6D544C]">
                          <span>Item Total</span>
                          <span className="flex items-center gap-1.5 tabular-nums font-medium text-[#3E2723]">
                            {totals.totalSavings > 0 && (
                              <span className="line-through text-[#9A847C] font-normal">
                                {formatINR(totals.zomatoSubtotal)}
                              </span>
                            )}
                            <span>{formatINR(totals.subtotal)}</span>
                          </span>
                        </div>
                        {totals.totalSavings > 0 && (
                          <div className="flex justify-between text-[#166534] font-medium">
                            <span>Direct Order Savings (vs Zomato)</span>
                            <span className="tabular-nums">
                              −{formatINR(totals.totalSavings)}
                            </span>
                          </div>
                        )}
                        {appliedCoupon && totals.couponDiscount > 0 && (
                          <div className="flex justify-between font-semibold text-[#166534]">
                            <span>Coupon Discount ({appliedCoupon.code})</span>
                            <span className="tabular-nums">
                              −{formatINR(totals.couponDiscount)}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between text-[#6D544C]">
                          <span>
                            {form.fulfillment === 'pickup'
                              ? 'Counter Self-Pickup'
                              : 'Express Shadowfax Bike Delivery'}
                          </span>
                          <span className="tabular-nums font-medium text-[#3E2723]">
                            {totals.deliveryFee === 0
                              ? '₹0 (Free)'
                              : formatINR(totals.deliveryFee)}
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-[#EADFD4] pt-2.5 text-sm font-semibold text-[#3E2723]">
                          <span>Final Total</span>
                          <span className="tabular-nums text-[#D32F2F]">
                            {formatINR(totals.grandTotal)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Bulk & Party Orders Owner Contact Notice */}
                    <BulkOrderNotice
                      primaryWhatsApp={profile.primaryWhatsApp}
                      secondaryWhatsApp={profile.secondaryWhatsApp}
                      highlighted={hasItemAtMaxLimit}
                    />
                  </section>

                  {/* Section 2: Self-Pickup & Local Delivery Checkout */}
                  <section
                    aria-label="Order type and customer details"
                    className="space-y-4"
                  >
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6D544C]">
                      Pickup or Local Delivery
                    </h3>

                    {/* Order Type Toggle Cards */}
                    <div
                      className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                      role="radiogroup"
                      aria-label="Order fulfillment method"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={form.fulfillment === 'pickup'}
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            fulfillment: 'pickup',
                          }))
                        }
                        className={`flex min-h-[54px] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                          form.fulfillment === 'pickup'
                            ? 'border-[#D32F2F] bg-white ring-1 ring-[#D32F2F]'
                            : 'border-[#EADFD4] bg-white hover:border-[#3E2723]/30'
                        }`}
                      >
                        <Store
                          className={`h-4 w-4 shrink-0 ${
                            form.fulfillment === 'pickup'
                              ? 'text-[#D32F2F]'
                              : 'text-[#6D544C]'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="leading-tight">
                          <p className="text-xs font-semibold text-[#3E2723]">
                            Counter Self-Pickup
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#6D544C]">
                            Skip the Line • ₹0
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={form.fulfillment === 'delivery'}
                        onClick={() => {
                          setPaymentError(null);
                          setForm((prev) => ({
                            ...prev,
                            fulfillment: 'delivery',
                            paymentMethod: 'RAZORPAY',
                          }));
                        }}
                        className={`flex min-h-[54px] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                          form.fulfillment === 'delivery'
                            ? 'border-[#D32F2F] bg-white ring-1 ring-[#D32F2F]'
                            : 'border-[#EADFD4] bg-white hover:border-[#3E2723]/30'
                        }`}
                      >
                        <Bike
                          className={`h-4 w-4 shrink-0 ${
                            form.fulfillment === 'delivery'
                              ? 'text-[#D32F2F]'
                              : 'text-[#6D544C]'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="leading-tight">
                          <p className="text-xs font-semibold text-[#3E2723]">
                            Local Vikaspuri Delivery
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#6D544C]">
                            Shadowfax Bike • ₹35
                          </p>
                        </div>
                      </button>
                    </div>

                    {/* Zomato-style Order Timing / Schedule Delivery Selector */}
                    <CheckoutScheduleSelector
                      fulfillment={form.fulfillment}
                      isScheduled={form.isScheduled}
                      scheduledDate={form.scheduledDate}
                      scheduledTimeMinutes={form.scheduledTimeMinutes}
                      scheduledSlot={form.scheduledSlot}
                      scheduleError={showErrors ? scheduleError : undefined}
                      onModeChange={(nextScheduled) => {
                        if (nextScheduled) {
                          const freshDefault = getDefaultScheduleSelection();
                          setForm((prev) => ({
                            ...prev,
                            isScheduled: true,
                            scheduledDate: freshDefault.isoDate,
                            scheduledTimeMinutes: freshDefault.minutes,
                            scheduledSlot: freshDefault.slotLabel,
                          }));
                        } else {
                          setForm((prev) => ({
                            ...prev,
                            isScheduled: false,
                          }));
                        }
                      }}
                      onScheduleChange={(next) =>
                        setForm((prev) => ({
                          ...prev,
                          scheduledDate: next.isoDate,
                          scheduledTimeMinutes: next.minutes,
                          scheduledSlot: next.slotLabel,
                        }))
                      }
                    />

                    {/* Customer Name */}
                    <div>
                      <label
                        htmlFor="checkout-name"
                        className="block text-xs font-medium text-[#3E2723]"
                      >
                        Your Name <span className="text-[#D32F2F]">*</span>
                      </label>
                      <input
                        id="checkout-name"
                        type="text"
                        autoComplete="name"
                        placeholder="e.g., Rohan Mehta"
                        value={form.customerName}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            customerName: e.target.value,
                          }))
                        }
                        className={`mt-1.5 w-full min-h-[44px] rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#3E2723] placeholder:text-[#9A847C] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20 ${
                          showErrors && nameError
                            ? 'border-[#D32F2F]'
                            : 'border-[#EADFD4] focus:border-[#D32F2F]'
                        }`}
                      />
                      {showErrors && nameError && (
                        <p className="mt-1 text-xs text-[#D32F2F]">{nameError}</p>
                      )}
                    </div>

                    {/* Conditional Pickup Time Dropdown OR Local Vikaspuri Delivery Address */}
                    {form.fulfillment === 'pickup' ? (
                      form.isScheduled ? (
                        <p className="rounded-xl border border-[#EADFD4] bg-[#F7F1E8] px-3 py-2 text-xs font-medium leading-relaxed text-[#3E2723]">
                          Scheduled counter pickup at {profile.address}
                        </p>
                      ) : (
                        <div>
                          <label
                            htmlFor="checkout-pickup-time"
                            className="block text-xs font-medium text-[#3E2723]"
                          >
                            Pickup Time <span className="text-[#D32F2F]">*</span>
                          </label>
                          <div className="relative mt-1.5">
                            <Clock
                              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6D544C]"
                              aria-hidden="true"
                            />
                            <select
                              id="checkout-pickup-time"
                              value={form.pickupTime}
                              onChange={(e) =>
                                setForm((prev) => ({
                                  ...prev,
                                  pickupTime: e.target.value,
                                }))
                              }
                              className="w-full min-h-[44px] appearance-none rounded-xl border border-[#EADFD4] bg-white pr-10 pl-10 text-sm font-medium text-[#3E2723] focus:border-[#D32F2F] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20 cursor-pointer"
                            >
                              {PICKUP_TIME_SLOTS.map((slot) => (
                                <option key={slot} value={slot}>
                                  {slot}
                                </option>
                              ))}
                            </select>
                            <ChevronDown
                              className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#6D544C]"
                              aria-hidden="true"
                            />
                          </div>
                          <p className="mt-2 text-xs text-[#6D544C]">
                            Counter pickup at {profile.address}
                          </p>
                        </div>
                      )
                    ) : (
                      <div>
                        <label
                          htmlFor="checkout-address"
                          className="block text-xs font-medium text-[#3E2723]"
                        >
                          Vikaspuri Delivery Address{' '}
                          <span className="text-[#D32F2F]">*</span>
                        </label>
                        <textarea
                          id="checkout-address"
                          rows={2}
                          placeholder="House / Flat No., Block (e.g., C-Block, Vikaspuri), Nearest Landmark"
                          value={form.deliveryAddress}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              deliveryAddress: e.target.value,
                            }))
                          }
                          className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#3E2723] placeholder:text-[#9A847C] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20 ${
                            showErrors && addressError
                              ? 'border-[#D32F2F]'
                              : 'border-[#EADFD4] focus:border-[#D32F2F]'
                          }`}
                        />
                        {showErrors && addressError && (
                          <p className="mt-1 text-xs text-[#D32F2F]">
                            {addressError}
                          </p>
                        )}
                        <p className="mt-2 rounded-xl border border-[#EADFD4] bg-[#F7F1E8] px-3 py-2 text-xs font-medium leading-relaxed text-[#3E2723]">
                          Express Shadowfax Bike Delivery • ₹35 flat within Vikaspuri
                        </p>
                      </div>
                    )}

                    {/* Phone & Counter Note */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="checkout-phone"
                          className={`block text-xs font-medium ${
                            form.fulfillment === 'delivery'
                              ? 'text-[#3E2723]'
                              : 'text-[#6D544C]'
                          }`}
                        >
                          {form.fulfillment === 'delivery' ? (
                            <>
                              Customer Phone{' '}
                              <span className="text-[#D32F2F]">*</span>
                            </>
                          ) : (
                            'Phone (optional)'
                          )}
                        </label>
                        <input
                          ref={phoneInputRef}
                          id="checkout-phone"
                          type="tel"
                          autoComplete="tel"
                          placeholder="+91 98..."
                          value={form.customerPhone}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              customerPhone: e.target.value,
                            }))
                          }
                          className={`mt-1.5 w-full min-h-[42px] rounded-xl border bg-white px-3 py-2 text-sm text-[#3E2723] placeholder:text-[#9A847C] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20 ${
                            showErrors && phoneError
                              ? 'border-[#D32F2F]'
                              : 'border-[#EADFD4] focus:border-[#D32F2F]'
                          }`}
                        />
                        {showErrors && phoneError && (
                          <p className="mt-1 text-xs text-[#D32F2F]">
                            {phoneError}
                          </p>
                        )}
                      </div>
                      <div>
                        <label
                          htmlFor="checkout-note"
                          className="block text-xs font-medium text-[#6D544C]"
                        >
                          Note (optional)
                        </label>
                        <input
                          id="checkout-note"
                          type="text"
                          placeholder="Extra candles, knife..."
                          value={form.orderNote}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              orderNote: e.target.value,
                            }))
                          }
                          className="mt-1.5 w-full min-h-[42px] rounded-xl border border-[#EADFD4] bg-white px-3 py-2 text-sm text-[#3E2723] placeholder:text-[#9A847C] focus:border-[#D32F2F] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Section 3: Automated Multi-Mode Online Checkout via Razorpay */}
                  <section aria-label="Payment method" className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6D544C]">
                        Payment Option
                      </h3>
                      <span className="text-[11px] font-medium text-[#166534]">
                        {form.fulfillment === 'delivery'
                          ? 'Automated Online Checkout'
                          : 'Online or Pay at Counter'}
                      </span>
                    </div>

                    <div
                      className="space-y-2.5"
                      role="radiogroup"
                      aria-label="Select payment method"
                    >
                      {/* Option 1 (Default — Automated): Pay Online Now via Razorpay */}
                      <div
                        className={`rounded-2xl border bg-white transition-colors ${
                          form.paymentMethod === 'RAZORPAY'
                            ? 'border-[#D32F2F] ring-1 ring-[#D32F2F]'
                            : 'border-[#EADFD4] hover:border-[#3E2723]/30'
                        }`}
                      >
                        <button
                          type="button"
                          role="radio"
                          aria-checked={form.paymentMethod === 'RAZORPAY'}
                          onClick={() => {
                            setPaymentError(null);
                            setForm((prev) => ({
                              ...prev,
                              paymentMethod: 'RAZORPAY',
                            }));
                          }}
                          className="flex w-full items-start gap-3 p-4 text-left cursor-pointer"
                        >
                          <span
                            className={`mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl shrink-0 ${
                              form.paymentMethod === 'RAZORPAY'
                                ? 'bg-[#D32F2F]/10 text-[#D32F2F]'
                                : 'bg-[#F7F1E8] text-[#6D544C]'
                            }`}
                          >
                            <CreditCard className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[#3E2723]">
                              Pay Online Now (UPI, Cards, NetBanking, Wallets)
                            </p>
                            <p className="mt-0.5 text-xs text-[#6D544C]">
                              Instant Razorpay checkout — zero manual UTR entry required.
                            </p>
                          </div>
                        </button>

                        {form.paymentMethod === 'RAZORPAY' && (
                          <div className="border-t border-[#EADFD4] px-4 py-3.5 space-y-3 bg-[#FFFDF9] rounded-b-2xl">
                            {/* Crisp Supported Payment Method Badges */}
                            <div className="flex flex-wrap items-center gap-1.5">
                              {ONLINE_PAYMENT_BADGES.map((method) => (
                                <span
                                  key={method}
                                  className="inline-flex items-center rounded-md border border-[#EADFD4] bg-white px-2 py-1 text-[11px] font-semibold text-[#3E2723]"
                                >
                                  {method}
                                </span>
                              ))}
                            </div>

                            {/* Bank-Verified Security Note */}
                            <div className="flex items-center gap-2 rounded-xl border border-[#16A34A]/30 bg-[#F0FDF4] px-3 py-2 text-xs font-semibold text-[#166534]">
                              <ShieldCheck
                                className="h-4 w-4 shrink-0 text-[#16A34A]"
                                aria-hidden="true"
                              />
                              <span>
                                🔒 100% Bank-Verified Instant Confirmation
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Option 2 (Pickup Only): Pay at Counter Pickup */}
                      {form.fulfillment === 'pickup' && (
                        <button
                          type="button"
                          role="radio"
                          aria-checked={form.paymentMethod === 'PAY_AT_COUNTER'}
                          onClick={() => {
                            setPaymentError(null);
                            setForm((prev) => ({
                              ...prev,
                              paymentMethod: 'PAY_AT_COUNTER',
                            }));
                          }}
                          className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
                            form.paymentMethod === 'PAY_AT_COUNTER'
                              ? 'border-[#D32F2F] bg-white ring-1 ring-[#D32F2F]'
                              : 'border-[#EADFD4] bg-white hover:border-[#3E2723]/30'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl shrink-0 ${
                              form.paymentMethod === 'PAY_AT_COUNTER'
                                ? 'bg-[#D32F2F]/10 text-[#D32F2F]'
                                : 'bg-[#F7F1E8] text-[#6D544C]'
                            }`}
                          >
                            <Wallet className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[#3E2723]">
                              Pay at Counter Pickup
                            </p>
                            <p className="mt-0.5 text-xs text-[#6D544C]">
                              Pay {formatINR(totals.grandTotal)} via UPI or cash
                              when collecting at D-Block Market counter.
                            </p>
                          </div>
                        </button>
                      )}
                    </div>
                  </section>

                  {/* Collapsible WhatsApp Message Preview */}
                  <div className="rounded-2xl border border-[#EADFD4] bg-white">
                    <button
                      type="button"
                      onClick={() => setShowPreview((v) => !v)}
                      className="flex w-full min-h-[44px] items-center justify-between px-4 py-3 text-xs font-medium text-[#6D544C] hover:text-[#3E2723] transition-colors cursor-pointer"
                    >
                      <span>Preview formatted WhatsApp message</span>
                      {showPreview ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                    {showPreview && (
                      <div className="border-t border-[#EADFD4] px-4 py-3">
                        <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[#3E2723]">
                          {formattedMessage}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Pinned Bottom Action Bar */}
            {!orderDispatched && entries.length > 0 && (
              <div className="border-t border-[#EADFD4] bg-white px-5 py-4 space-y-2.5">
                {paymentError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-[#DC2626]/35 bg-[#FEF2F2] px-3 py-2.5 text-xs font-semibold text-[#B91C1C]"
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{paymentError}</span>
                  </div>
                )}

                {isOnlineRazorpay ? (
                  <button
                    type="button"
                    disabled={isOpeningRazorpay || isBookingShadowfax}
                    onClick={() => void handleRazorpayCheckout()}
                    className={`flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D32F2F] focus-visible:ring-offset-2 ${
                      isOpeningRazorpay || isBookingShadowfax
                        ? 'bg-[#3E2723] text-[#FFFDF9] cursor-wait'
                        : isFormValid
                          ? 'bg-[#D32F2F] text-white hover:bg-[#B71C1C] active:scale-[0.99] cursor-pointer shadow-sm'
                          : 'bg-[#3E2723] text-[#FFFDF9] hover:bg-[#2E1C19] cursor-pointer'
                    }`}
                  >
                    {isBookingShadowfax ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin shrink-0"
                          aria-hidden="true"
                        />
                        <span>Booking nearest Shadowfax rider...</span>
                      </>
                    ) : isOpeningRazorpay ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin shrink-0"
                          aria-hidden="true"
                        />
                        <span>Opening Razorpay Secure Checkout...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          Pay {formatINR(totals.grandTotal)} &amp; Confirm Order
                        </span>
                      </>
                    )}
                  </button>
                ) : isFormValid ? (
                  <>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={handleCounterPickupWhatsAppClick}
                      className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#15803D] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] focus-visible:ring-offset-2"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>
                        Confirm &amp; Send Order Details on WhatsApp •{' '}
                        {formatINR(totals.grandTotal)}
                      </span>
                    </a>
                    <div className="pt-0.5 text-center">
                      <a
                        href={secondaryWhatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={handleCounterPickupWhatsAppClick}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#6D544C] underline decoration-[#D8C9BC] underline-offset-4 hover:text-[#3E2723] hover:decoration-[#3E2723] transition-colors"
                      >
                        <span>Counter busy? Send to Owner Backup WhatsApp</span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleInvalidClick}
                    className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#3E2723] px-5 py-3 text-sm font-semibold text-[#FFFDF9] transition-colors hover:bg-[#2E1C19] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D32F2F] focus-visible:ring-offset-2"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>
                      Confirm &amp; Send Order Details on WhatsApp •{' '}
                      {formatINR(totals.grandTotal)}
                    </span>
                  </button>
                )}

                <p className="text-center text-[11px] text-[#6D544C]">
                  {isOnlineRazorpay
                    ? 'Opens official Razorpay popup — order confirms automatically after bank verification'
                    : `Opens WhatsApp with your itemized ₹ bill pre-filled for ${profile.name}`}
                </p>
              </div>
            )}

            {/* 1.5s Shadowfax Rider Booking Overlay */}
            <AnimatePresence>
              {isBookingShadowfax && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  aria-live="polite"
                  className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#FFFDF9]/92 px-6 text-center backdrop-blur-[2px]"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#3E2723] text-[#FFFDF9] shadow-md">
                    <Loader2
                      className="h-7 w-7 animate-spin"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-4 font-display text-lg font-semibold text-[#3E2723]">
                    Booking nearest Shadowfax rider...
                  </p>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#6D544C]">
                    Locating available express bike partners near Shop 6, D-121,
                    Vikaspuri
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
      </AnimatePresence>

      {/* Live Shadowfax Express Dispatch Demo Modal */}
      <ShadowfaxTrackingModal
        session={shadowfaxSession}
        onClose={() => setShadowfaxSession(null)}
        onStartNewOrder={handleStartFresh}
      />
    </>
  );
}
