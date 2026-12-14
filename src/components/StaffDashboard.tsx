import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BellRing,
  Bike,
  CalendarClock,
  CheckCircle2,
  ChefHat,
  Clock,
  Eye,
  EyeOff,
  ExternalLink,
  Lock,
  MapPin,
  PackageCheck,
  Phone,
  Store,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  subscribeToOrders,
  updateOrderStatus,
  type FirestoreOrder,
  type OrderStatus,
} from '../services/orders';
import {
  formatINR,
  SHADOWFAX_PORTAL_URL,
} from '../utils/whatsapp';
import {
  playZomatoBuzzerBurst,
  startContinuousBuzzer,
  stopContinuousBuzzer,
  unlockStaffAudio,
} from '../utils/staffBuzzer';

const STAFF_PIN = 'KanishkGoat';
const PIN_SESSION_KEY = 'kreams_staff_pin_unlocked_v2';
const KREAMS_LOGO_SRC = '/assets/aistudio/Kreams_logo__1__9bbeb86a.png';

type StaffTab = 'new' | 'preparing' | 'ready';

interface StaffDashboardProps {
  onBackToStore: () => void;
}

function formatTimeAgo(date: Date | null, nowMs: number): string {
  if (!date) return 'Just now';
  const diffSec = Math.max(0, Math.floor((nowMs - date.getTime()) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ${diffMin % 60}m ago`;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatClockTime(date: Date | null): string {
  if (!date) return 'Live';
  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function StaffDashboard({ onBackToStore }: StaffDashboardProps) {
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(PIN_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [pinError, setPinError] = useState(false);

  const [orders, setOrders] = useState<FirestoreOrder[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<StaffTab>('new');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isTestingBuzzer, setIsTestingBuzzer] = useState(false);
  const [updatingDocId, setUpdatingDocId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const prevNewCountRef = useRef(0);

  // Refresh relative timestamps every 30 seconds
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  // Subscribe to Firestore orders in real time once unlocked
  useEffect(() => {
    if (!isUnlocked) {
      stopContinuousBuzzer();
      return;
    }

    setIsLoadingOrders(true);
    setFirestoreError(null);

    const unsubscribe = subscribeToOrders(
      (incomingOrders) => {
        setOrders(incomingOrders);
        setIsLoadingOrders(false);
        setFirestoreError(null);
      },
      (error) => {
        setIsLoadingOrders(false);
        setFirestoreError(
          error.message ||
            'Unable to connect to Firestore orders collection. Check Firestore security rules.'
        );
      }
    );

    return () => {
      unsubscribe();
      stopContinuousBuzzer();
    };
  }, [isUnlocked]);

  const newOrders = useMemo(
    () => orders.filter((o) => o.status === 'NEW'),
    [orders]
  );
  const preparingOrders = useMemo(
    () => orders.filter((o) => o.status === 'PREPARING'),
    [orders]
  );
  const readyAndDispatchedOrders = useMemo(
    () =>
      orders.filter((o) => o.status === 'READY' || o.status === 'COMPLETED'),
    [orders]
  );

  // Auto-focus New (Ringing) tab whenever a new order arrives
  useEffect(() => {
    if (newOrders.length > prevNewCountRef.current) {
      setActiveTab('new');
    }
    prevNewCountRef.current = newOrders.length;
  }, [newOrders.length]);

  // Ring continuously whenever any order has status === 'NEW' and sound is enabled
  useEffect(() => {
    if (isUnlocked && soundEnabled && newOrders.length > 0) {
      startContinuousBuzzer();
    } else {
      stopContinuousBuzzer();
    }
    return () => {
      stopContinuousBuzzer();
    };
  }, [isUnlocked, soundEnabled, newOrders.length]);

  const handlePinSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pinInput.trim() === STAFF_PIN) {
      try {
        sessionStorage.setItem(PIN_SESSION_KEY, 'true');
      } catch {
        // sessionStorage unavailable
      }
      setIsUnlocked(true);
      setPinInput('');
      setPinError(false);
      void unlockStaffAudio().then((ready) => {
        if (ready) setSoundEnabled(true);
      });
    } else {
      setPinError(true);
    }
  };

  const handleLockConsole = () => {
    stopContinuousBuzzer();
    try {
      sessionStorage.removeItem(PIN_SESSION_KEY);
    } catch {
      // ignore
    }
    setIsUnlocked(false);
    setPinInput('');
    setPinError(false);
  };

  const handleEnableSound = async () => {
    const ready = await unlockStaffAudio();
    if (ready) {
      setSoundEnabled(true);
      await playZomatoBuzzerBurst();
    }
  };

  const handleToggleMute = async () => {
    if (soundEnabled) {
      stopContinuousBuzzer();
      setSoundEnabled(false);
    } else {
      await handleEnableSound();
    }
  };

  const handleTestBuzzer = async () => {
    setIsTestingBuzzer(true);
    const ready = await playZomatoBuzzerBurst();
    if (ready) {
      setSoundEnabled(true);
    }
    window.setTimeout(() => setIsTestingBuzzer(false), 1500);
  };

  const handleStatusChange = async (docId: string, nextStatus: OrderStatus) => {
    setUpdatingDocId(docId);
    try {
      await updateOrderStatus(docId, nextStatus);
    } catch (error) {
      console.error('Failed to update order status:', error);
      setFirestoreError(
        'Could not update order status. Check Firestore write permissions.'
      );
    } finally {
      setUpdatingDocId(null);
    }
  };

  // ---------------- PIN LOCK SCREEN ----------------
  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-[#1C1210] text-[#FFFDF9] flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm rounded-3xl border border-[#3E2723] bg-[#261815] p-6 sm:p-7 shadow-2xl">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[#D8C9BC] hover:bg-[#3E2723] hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Storefront</span>
            </button>
            <span className="inline-flex items-center gap-1 rounded-md bg-[#3E2723] px-2.5 py-1 text-[11px] font-semibold text-[#FDE68A]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Partner Staff</span>
            </span>
          </div>

          <div className="mt-6 flex flex-col items-center text-center">
            <img
              src={KREAMS_LOGO_SRC}
              alt="Kream's Bakery"
              className="h-12 w-auto object-contain"
            />
            <h1 className="mt-4 font-display text-xl font-semibold text-white">
              Partner Kitchen Console
            </h1>
            <p className="mt-1 text-xs text-[#C8B6AD]">
              Enter staff passcode to view live counter &amp; delivery orders
            </p>
          </div>

          <form onSubmit={handlePinSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="staff-passcode"
                className="block text-xs font-medium text-[#D8C9BC]"
              >
                Staff Passcode
              </label>
              <div className="relative mt-1.5">
                <input
                  id="staff-passcode"
                  type={showPin ? 'text' : 'password'}
                  autoFocus
                  autoComplete="current-password"
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    if (pinError) setPinError(false);
                  }}
                  placeholder="Enter staff passcode"
                  className={`w-full min-h-[48px] rounded-xl border bg-[#1C1210] pr-11 pl-3.5 py-2.5 text-sm text-white placeholder:text-[#7E675E] focus:outline-none focus:ring-2 ${
                    pinError
                      ? 'border-[#EF4444] focus:ring-[#EF4444]/25'
                      : 'border-[#4A322C] focus:border-[#F59E0B] focus:ring-[#F59E0B]/25'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  aria-label={showPin ? 'Hide passcode' : 'Show passcode'}
                  className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#C8B6AD] hover:bg-[#3E2723] hover:text-white transition-colors cursor-pointer"
                >
                  {showPin ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {pinError && (
                <p className="mt-2 text-xs font-medium text-[#FCA5A5]">
                  Incorrect passcode. Please try again.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-4 py-3 text-sm font-bold text-[#1C1210] hover:bg-[#FBBF24] active:scale-[0.99] transition-all cursor-pointer"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>Unlock Staff Console</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ---------------- LIVE PARTNER STAFF DASHBOARD ----------------
  const visibleOrders =
    activeTab === 'new'
      ? newOrders
      : activeTab === 'preparing'
        ? preparingOrders
        : readyAndDispatchedOrders;

  return (
    <div className="min-h-screen bg-[#140E0D] text-[#FFFDF9] pb-16">
      {/* Top Partner Staff Header */}
      <header className="sticky top-0 z-30 border-b border-[#3A2622] bg-[#1C1210]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src={KREAMS_LOGO_SRC}
              alt="Kream's Bakery"
              className="h-9 w-auto object-contain shrink-0"
            />
            <div className="leading-tight">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-base sm:text-lg font-semibold text-white">
                  Partner Staff Console
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#166534]/30 border border-[#22C55E]/40 px-2 py-0.5 text-[11px] font-semibold text-[#86EFAC]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                  <span>LIVE</span>
                </span>
              </div>
              <p className="text-[11px] text-[#B9A49B]">
                Kream&apos;s Bakery · D-Block Market, Vikaspuri
              </p>
            </div>
          </div>

          {/* Prominent Sound Controls + Navigation */}
          <div className="flex flex-wrap items-center gap-2">
            {!soundEnabled ? (
              <button
                type="button"
                onClick={handleEnableSound}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#F59E0B] px-4 py-2 text-xs sm:text-sm font-bold text-[#1C1210] shadow-md hover:bg-[#FBBF24] active:scale-[0.98] transition-all cursor-pointer"
              >
                <BellRing className="h-4 w-4 animate-bounce" aria-hidden="true" />
                <span>Enable Sound Alerts</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleToggleMute}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#22C55E]/40 bg-[#166534]/30 px-3.5 py-2 text-xs font-semibold text-[#86EFAC] hover:bg-[#166534]/50 transition-colors cursor-pointer"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>Sound Alerts ON</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleTestBuzzer}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                isTestingBuzzer
                  ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#FDE68A]'
                  : 'border-[#4A322C] bg-[#261815] text-[#FFFDF9] hover:bg-[#3E2723]'
              }`}
            >
              <Bell
                className={`h-3.5 w-3.5 ${isTestingBuzzer ? 'animate-bounce text-[#F59E0B]' : ''}`}
                aria-hidden="true"
              />
              <span>{isTestingBuzzer ? 'Ringing...' : 'Test Buzzer'}</span>
            </button>

            <button
              type="button"
              onClick={handleLockConsole}
              title="Lock Staff Console"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#4A322C] bg-[#261815] px-3 py-2 text-xs font-medium text-[#C8B6AD] hover:bg-[#3E2723] hover:text-white transition-colors cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Lock</span>
            </button>

            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#4A322C] bg-[#261815] px-3 py-2 text-xs font-medium text-[#C8B6AD] hover:bg-[#3E2723] hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Store</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 lg:px-8 space-y-5">
        {/* Urgent Flashing Banner whenever ANY order is NEW */}
        {newOrders.length > 0 && (
          <div
            role="alert"
            className="animate-pulse rounded-2xl border-2 border-[#F59E0B] bg-gradient-to-r from-[#B91C1C] via-[#DC2626] to-[#D97706] px-4 py-3.5 shadow-xl shadow-[#DC2626]/30"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white shrink-0">
                  <BellRing className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-white">
                    {newOrders.length}{' '}
                    {newOrders.length === 1
                      ? 'NEW ORDER RINGING!'
                      : 'NEW ORDERS RINGING!'}
                  </p>
                  <p className="text-xs font-medium text-white/90">
                    Click ACCEPT ORDER below to confirm &amp; silence the
                    kitchen buzzer.
                  </p>
                </div>
              </div>

              {!soundEnabled && (
                <button
                  type="button"
                  onClick={handleEnableSound}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#B91C1C] shadow-sm hover:bg-[#FFF5E8] cursor-pointer"
                >
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                  <span>Unmute Buzzer Now</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Firestore Connection Error Notice */}
        {firestoreError && (
          <div className="rounded-2xl border border-[#EF4444]/40 bg-[#7F1D1D]/30 px-4 py-3 text-xs text-[#FECACA] flex items-start gap-2.5">
            <AlertTriangle
              className="h-4 w-4 text-[#FCA5A5] mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <p>{firestoreError}</p>
          </div>
        )}

        {/* 3 Live Status Tabs */}
        <div
          role="tablist"
          aria-label="Order status views"
          className="grid grid-cols-3 gap-2 sm:gap-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'new'}
            onClick={() => setActiveTab('new')}
            className={`flex min-h-[54px] flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 rounded-2xl border px-3 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'new'
                ? newOrders.length > 0
                  ? 'border-[#F59E0B] bg-[#DC2626] text-white shadow-lg shadow-[#DC2626]/25'
                  : 'border-[#F59E0B] bg-[#3E2723] text-white'
                : 'border-[#3A2622] bg-[#1F1412] text-[#C8B6AD] hover:bg-[#2B1B18]'
            }`}
          >
            <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>New (Ringing)</span>
            <span
              className={`rounded-md px-2 py-0.5 text-xs tabular-nums ${
                newOrders.length > 0
                  ? 'bg-white text-[#B91C1C] font-extrabold'
                  : 'bg-[#3A2622] text-[#C8B6AD]'
              }`}
            >
              {newOrders.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'preparing'}
            onClick={() => setActiveTab('preparing')}
            className={`flex min-h-[54px] flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 rounded-2xl border px-3 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'preparing'
                ? 'border-[#F59E0B] bg-[#B45309] text-white shadow-lg shadow-[#B45309]/25'
                : 'border-[#3A2622] bg-[#1F1412] text-[#C8B6AD] hover:bg-[#2B1B18]'
            }`}
          >
            <ChefHat className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Preparing</span>
            <span className="rounded-md bg-black/25 px-2 py-0.5 text-xs tabular-nums">
              {preparingOrders.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ready'}
            onClick={() => setActiveTab('ready')}
            className={`flex min-h-[54px] flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 rounded-2xl border px-3 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'ready'
                ? 'border-[#22C55E] bg-[#166534] text-white shadow-lg shadow-[#166534]/25'
                : 'border-[#3A2622] bg-[#1F1412] text-[#C8B6AD] hover:bg-[#2B1B18]'
            }`}
          >
            <PackageCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Ready / Dispatched</span>
            <span className="rounded-md bg-black/25 px-2 py-0.5 text-xs tabular-nums">
              {readyAndDispatchedOrders.length}
            </span>
          </button>
        </div>

        {/* Orders List */}
        {isLoadingOrders ? (
          <div className="rounded-2xl border border-[#3A2622] bg-[#1F1412] px-6 py-16 text-center">
            <p className="text-sm font-medium text-[#D8C9BC]">
              Connecting to Kream&apos;s live Firestore kitchen feed...
            </p>
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="rounded-2xl border border-[#3A2622] bg-[#1F1412] px-6 py-16 text-center">
            <p className="font-display text-lg font-semibold text-white">
              {activeTab === 'new'
                ? 'No ringing orders right now'
                : activeTab === 'preparing'
                  ? 'Nothing in preparation'
                  : 'No ready or dispatched orders yet'}
            </p>
            <p className="mt-1.5 text-xs text-[#B9A49B]">
              {activeTab === 'new'
                ? 'Keep Sound Alerts ON — incoming customer orders will flash & ring here immediately.'
                : 'Orders move here automatically as your counter staff taps the status buttons.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {visibleOrders.map((order) => {
              const isNew = order.status === 'NEW';
              const isPreparing = order.status === 'PREPARING';
              const isReady = order.status === 'READY';
              const isCompleted = order.status === 'COMPLETED';
              const isUpdating = updatingDocId === order.docId;

              return (
                <article
                  key={order.docId}
                  className={`flex flex-col overflow-hidden rounded-2xl border-2 transition-all ${
                    isNew
                      ? 'border-[#F59E0B] bg-[#261311] shadow-xl shadow-[#DC2626]/20 ring-2 ring-[#DC2626]/60'
                      : isPreparing
                        ? 'border-[#D97706]/60 bg-[#221713]'
                        : isReady
                          ? 'border-[#22C55E]/60 bg-[#18211B]'
                          : 'border-[#3A2622] bg-[#1C1412] opacity-85'
                  }`}
                >
                  {/* Card Status Header Strip */}
                  <div
                    className={`flex items-center justify-between gap-3 px-4 py-3 ${
                      isNew
                        ? 'animate-pulse bg-gradient-to-r from-[#DC2626] to-[#D97706] text-white'
                        : isPreparing
                          ? 'bg-[#B45309]/30 border-b border-[#D97706]/30 text-[#FDE68A]'
                          : isReady
                            ? 'bg-[#166534]/40 border-b border-[#22C55E]/30 text-[#86EFAC]'
                            : 'bg-[#2A1D1A] border-b border-[#3A2622] text-[#C8B6AD]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-sm sm:text-base font-extrabold tracking-tight">
                        #{order.orderId}
                      </span>
                      <span className="rounded-md bg-black/25 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                        {isNew
                          ? 'NEW • RINGING'
                          : isPreparing
                            ? 'PREPARING'
                            : isReady
                              ? 'READY / PACKED'
                              : 'COMPLETED'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{formatTimeAgo(order.createdAt, nowMs)}</span>
                      <span className="opacity-75">
                        · {formatClockTime(order.createdAt)}
                      </span>
                    </div>
                  </div>

                  {/* Prominent Purple/Blue SCHEDULED Advance Order Banner at Top of Card */}
                  {order.isScheduled && order.scheduledSlot && (
                    <div className="border-b-2 border-[#818CF8] bg-gradient-to-r from-[#4338CA] via-[#5B21B6] to-[#1D4ED8] px-4 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CalendarClock
                            className="h-5 w-5 text-[#E0E7FF] shrink-0"
                            aria-hidden="true"
                          />
                          <p className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-white">
                            SCHEDULED: {order.scheduledSlot}
                          </p>
                        </div>
                        <span className="rounded-md bg-white px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#3730A3] shrink-0">
                          ADVANCE ORDER
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Bold Green AUTO-VERIFIED PAID ONLINE Banner at Top of Card */}
                  {order.paymentStatus === 'BANK_VERIFIED_PAID' ? (
                    <div className="border-b-2 border-[#22C55E]/70 bg-[#14532D] px-4 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CheckCircle2
                            className="h-5 w-5 text-[#4ADE80] shrink-0"
                            aria-hidden="true"
                          />
                          <p className="text-sm sm:text-base font-extrabold tracking-wide text-[#86EFAC] break-all">
                            ✅ AUTO-VERIFIED PAID ONLINE
                            {order.razorpayPaymentId
                              ? ` (Txn ID: ${order.razorpayPaymentId})`
                              : ''}
                          </p>
                        </div>
                        <span className="rounded-md bg-[#22C55E] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#052E16] shrink-0">
                          BANK VERIFIED
                        </span>
                      </div>
                    </div>
                  ) : (
                    order.upiReference && (
                      <div className="border-b-2 border-[#22C55E]/70 bg-[#14532D] px-4 py-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <CheckCircle2
                              className="h-5 w-5 text-[#4ADE80] shrink-0"
                              aria-hidden="true"
                            />
                            <p className="font-mono text-base font-extrabold tracking-wide text-[#86EFAC] break-all">
                              UTR: #{order.upiReference}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  )}

                  {/* Card Body */}
                  <div className="flex flex-1 flex-col p-4 sm:p-5 space-y-4">
                    {/* Fulfillment & Customer Block */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${
                              order.orderType === 'delivery'
                                ? 'bg-[#F59E0B]/20 text-[#FDE68A] border border-[#F59E0B]/30'
                                : 'bg-[#FFFDF9]/10 text-white border border-white/15'
                            }`}
                          >
                            {order.orderType === 'delivery' ? (
                              <>
                                <Bike className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                  {order.isScheduled
                                    ? 'Scheduled Vikaspuri Delivery'
                                    : 'Vikaspuri Delivery'}
                                </span>
                              </>
                            ) : (
                              <>
                                <Store className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                  {order.isScheduled
                                    ? 'Scheduled Self-Pickup'
                                    : `Self-Pickup${order.pickupTime ? ` · ${order.pickupTime}` : ''}`}
                                </span>
                              </>
                            )}
                          </span>

                          {order.shadowfaxTrackingId && (
                            <span className="font-mono text-[11px] font-semibold text-[#FDE68A] bg-[#3E2723] px-2 py-1 rounded-lg">
                              #{order.shadowfaxTrackingId}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                          <span className="font-semibold text-white">
                            {order.customerName}
                          </span>
                          {order.customerPhone && (
                            <a
                              href={`tel:${order.customerPhone.replace(/\s+/g, '')}`}
                              className="inline-flex items-center gap-1 font-mono text-xs text-[#93C5FD] hover:underline"
                            >
                              <Phone className="h-3 w-3" aria-hidden="true" />
                              <span>{order.customerPhone}</span>
                            </a>
                          )}
                        </div>

                        {order.orderType === 'delivery' && order.address && (
                          <p className="flex items-start gap-1.5 text-xs text-[#E5D7D0] leading-relaxed">
                            <MapPin
                              className="mt-0.5 h-3.5 w-3.5 text-[#F59E0B] shrink-0"
                              aria-hidden="true"
                            />
                            <span>{order.address}</span>
                          </p>
                        )}
                      </div>

                      <div className="text-right shrink-0 space-y-1">
                        <p className="text-lg font-extrabold tabular-nums text-white">
                          {formatINR(order.totalAmount)}
                        </p>
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            order.paymentStatus === 'BANK_VERIFIED_PAID'
                              ? 'bg-[#166534]/50 border border-[#22C55E]/50 text-[#86EFAC]'
                              : 'bg-white/10 text-[#D8C9BC]'
                          }`}
                        >
                          {order.paymentStatus === 'BANK_VERIFIED_PAID'
                            ? '✅ AUTO-VERIFIED PAID ONLINE'
                            : 'Pay at Counter'}
                        </span>
                      </div>
                    </div>

                    {/* Itemized Kitchen Ticket */}
                    <div className="rounded-xl border border-[#3A2622] bg-[#160F0E] divide-y divide-[#2B1D1A]">
                      {order.items.map((item, idx) => (
                        <div
                          key={`${order.docId}-${item.id}-${idx}`}
                          className="px-3.5 py-2.5"
                        >
                          <div className="flex items-baseline justify-between gap-3">
                            <p className="text-sm font-semibold text-white">
                              <span className="inline-flex min-w-[26px] justify-center rounded bg-[#3E2723] px-1.5 py-0.5 font-mono text-xs font-bold text-[#FDE68A] mr-2">
                                {item.quantity}×
                              </span>
                              <span>{item.name}</span>
                              {item.weight && (
                                <span className="ml-1.5 text-xs font-bold text-[#F59E0B]">
                                  ({item.weight})
                                </span>
                              )}
                            </p>
                            <span className="text-xs font-semibold tabular-nums text-[#D8C9BC] shrink-0">
                              {formatINR(item.lineTotal)}
                            </span>
                          </div>

                          {item.cakeMessage && (
                            <div className="mt-2.5 rounded-xl border-2 border-[#FACC15] bg-[#FEF08A] px-3 py-2 text-xs sm:text-sm font-extrabold uppercase tracking-wide text-[#422006]">
                              &gt;&gt;&gt; CAKE MESSAGE: &ldquo;
                              {item.cakeMessage.toUpperCase()}&rdquo;
                              &lt;&lt;&lt;
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Prominent Yellow/Amber Extra Note Callout */}
                    {order.orderNote && (
                      <div className="rounded-xl border-2 border-[#F59E0B] bg-[#FEF3C7] px-3.5 py-2.5 text-xs sm:text-sm font-extrabold uppercase tracking-wide text-[#451A03]">
                        &gt;&gt;&gt; EXTRA NOTE:{' '}
                        {order.orderNote.toUpperCase()} &lt;&lt;&lt;
                      </div>
                    )}

                    {/* Action Progression Button */}
                    <div className="mt-auto pt-1 flex flex-col gap-2">
                      {isNew && (
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() =>
                            handleStatusChange(order.docId, 'PREPARING')
                          }
                          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-3 text-sm sm:text-base font-extrabold tracking-wide text-white shadow-lg shadow-[#16A34A]/30 hover:bg-[#15803D] active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
                        >
                          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                          <span>
                            {isUpdating ? 'ACCEPTING...' : 'ACCEPT ORDER'}
                          </span>
                        </button>
                      )}

                      {isPreparing && (
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() =>
                            handleStatusChange(order.docId, 'READY')
                          }
                          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#F59E0B] px-4 py-3 text-sm font-extrabold text-[#1C1210] hover:bg-[#FBBF24] active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
                        >
                          <PackageCheck className="h-5 w-5" aria-hidden="true" />
                          <span>
                            {isUpdating ? 'UPDATING...' : 'MARK READY / PACKED'}
                          </span>
                        </button>
                      )}

                      {isReady && (
                        <div className="flex flex-col sm:flex-row gap-2">
                          <button
                            type="button"
                            disabled={isUpdating}
                            onClick={() =>
                              handleStatusChange(order.docId, 'COMPLETED')
                            }
                            className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#15803D] active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
                          >
                            <CheckCircle2
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                            <span>
                              {isUpdating
                                ? 'UPDATING...'
                                : 'COMPLETE / DISPATCHED'}
                            </span>
                          </button>

                          {order.orderType === 'delivery' && (
                            <a
                              href={SHADOWFAX_PORTAL_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[#4A322C] bg-[#261815] px-3.5 py-2.5 text-xs font-semibold text-[#FDE68A] hover:bg-[#3E2723] transition-colors"
                            >
                              <span>Shadowfax</span>
                              <ExternalLink
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                        </div>
                      )}

                      {isCompleted && (
                        <div className="flex items-center justify-center gap-1.5 rounded-xl border border-[#22C55E]/25 bg-[#166534]/15 py-2.5 text-xs font-semibold text-[#86EFAC]">
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                          <span>Order Completed &amp; Dispatched</span>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
