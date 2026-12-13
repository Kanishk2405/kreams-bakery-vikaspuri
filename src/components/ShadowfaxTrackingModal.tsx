import { useEffect, useState } from 'react';
import {
  Bike,
  Check,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  RotateCcw,
  Store,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatINR } from '../utils/whatsapp';

export interface ShadowfaxDispatchSession {
  trackingId: string;
  orderRef: string;
  pickupAddress: string;
  dropAddress: string;
  customerName: string;
  customerPhone: string;
  totalItems: number;
  grandTotal: number;
  paymentStatus: string;
  whatsappMessage: string;
  whatsappUrl: string;
  secondaryWhatsappUrl: string;
}

interface ShadowfaxTrackingModalProps {
  session: ShadowfaxDispatchSession | null;
  onClose: () => void;
  onStartNewOrder: () => void;
}

const TIMELINE_STAGES = [
  {
    step: 1,
    title: 'Bakery Confirmed',
    detail: "Order received & freshly packed at Kream's Bakery, D-Block Market.",
    etaBadge: 'Confirmed',
  },
  {
    step: 2,
    title: 'Shadowfax Rider Assigned: Amit S. (2 mins away)',
    detail: 'Verified bike partner heading to Shop 6, D-121, Vikaspuri for pickup.',
    etaBadge: '2 mins away',
  },
  {
    step: 3,
    title: 'Out for Delivery',
    detail: 'Amit S. has picked up your box and is en route to your Vikaspuri drop address.',
    etaBadge: 'Arriving in ~12 mins',
  },
] as const;

export function ShadowfaxTrackingModal({
  session,
  onClose,
  onStartNewOrder,
}: ShadowfaxTrackingModalProps) {
  const [activeStage, setActiveStage] = useState<number>(0);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  useEffect(() => {
    if (session) {
      setActiveStage(0);
      setCopiedId(false);
      setCopiedMsg(false);
    }
  }, [session?.trackingId]);

  useEffect(() => {
    if (!session) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session, onClose]);

  const handleCopyTrackingId = async () => {
    if (!session) return;
    try {
      await navigator.clipboard.writeText(`#${session.trackingId}`);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleCopyMessage = async () => {
    if (!session) return;
    try {
      await navigator.clipboard.writeText(session.whatsappMessage);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleSimulateNext = () => {
    setActiveStage((prev) => (prev < TIMELINE_STAGES.length - 1 ? prev + 1 : 0));
  };

  const isFinalStage = activeStage === TIMELINE_STAGES.length - 1;

  return (
    <AnimatePresence>
      {session && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shadowfax-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#3E2723]/55 backdrop-blur-[2px]"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-[#FFFDF9] shadow-2xl sm:max-w-[500px] sm:rounded-2xl sm:border sm:border-[#EADFD4]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#EADFD4] bg-white px-5 py-4">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3E2723] text-[#FFFDF9] shrink-0">
                  <Bike className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="shadowfax-modal-title"
                    className="font-display text-lg font-semibold text-[#3E2723] leading-tight"
                  >
                    Shadowfax Express Dispatch
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#D32F2F]">
                      #{session.trackingId}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyTrackingId}
                      className="inline-flex items-center gap-1 rounded-md bg-[#F7F1E8] px-2 py-0.5 text-[11px] font-medium text-[#3E2723] hover:bg-[#EADFD4] transition-colors cursor-pointer"
                    >
                      {copiedId ? (
                        <>
                          <Check className="h-3 w-3 text-[#166534]" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3 text-[#6D544C]" aria-hidden="true" />
                          <span>Copy ID</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Shadowfax tracking modal"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#6D544C] hover:bg-[#F7F1E8] hover:text-[#3E2723] transition-colors shrink-0 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              {/* Live 3-Step Status Timeline */}
              <section
                aria-label="Live delivery status timeline"
                className="rounded-2xl border border-[#EADFD4] bg-white p-4"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EADFD4]">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#6D544C]">
                    Live Delivery Status
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
                    <span className="h-2 w-2 rounded-full bg-[#16A34A] animate-pulse" />
                    <span>{TIMELINE_STAGES[activeStage].etaBadge}</span>
                  </span>
                </div>

                <ol className="mt-4 space-y-0">
                  {TIMELINE_STAGES.map((stage, index) => {
                    const isCompleted = index < activeStage;
                    const isCurrent = index === activeStage;
                    const isUpcoming = index > activeStage;
                    const isLast = index === TIMELINE_STAGES.length - 1;

                    return (
                      <li key={stage.step} className="relative flex gap-3.5 pb-5 last:pb-0">
                        {/* Vertical connector line */}
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className={`absolute top-7 left-[13px] bottom-0 w-0.5 transition-colors duration-300 ${
                              isCompleted ? 'bg-[#16A34A]' : 'bg-[#EADFD4]'
                            }`}
                          />
                        )}

                        {/* Step Indicator */}
                        <div className="relative z-10 mt-0.5 shrink-0">
                          {isCompleted ? (
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#16A34A] text-white">
                              <Check className="h-4 w-4" aria-hidden="true" />
                            </span>
                          ) : isCurrent ? (
                            <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#16A34A] bg-[#16A34A]/10 text-xs font-bold text-[#166534]">
                              {stage.step}
                            </span>
                          ) : (
                            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#DECFC1] bg-[#FFFDF9] text-xs font-medium text-[#9A847C]">
                              {stage.step}
                            </span>
                          )}
                        </div>

                        {/* Stage Copy */}
                        <div className="min-w-0 flex-1 pt-0.5">
                          <p
                            className={`text-sm leading-snug transition-colors ${
                              isUpcoming
                                ? 'font-medium text-[#9A847C]'
                                : 'font-semibold text-[#3E2723]'
                            }`}
                          >
                            {stage.step}. {stage.title}
                          </p>
                          <p
                            className={`mt-1 text-xs leading-relaxed transition-colors ${
                              isUpcoming ? 'text-[#B5A29A]' : 'text-[#6D544C]'
                            }`}
                          >
                            {stage.detail}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>

              {/* Dispatch Route & Bill Summary */}
              <section
                aria-label="Dispatch route summary"
                className="rounded-2xl border border-[#EADFD4] bg-white p-4 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <Store
                    className="mt-0.5 h-4 w-4 text-[#D32F2F] shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6D544C]">
                      Pickup Point
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#3E2723]">
                      {session.pickupAddress}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin
                    className="mt-0.5 h-4 w-4 text-[#166534] shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6D544C]">
                      Customer Drop Address
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#3E2723]">
                      {session.dropAddress}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EADFD4] pt-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#6D544C]">
                    <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {session.customerName} · {session.customerPhone}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums text-[#3E2723]">
                    {formatINR(session.grandTotal)} · {session.paymentStatus}
                  </span>
                </div>
              </section>
            </div>

            {/* Footer Actions */}
            <div className="border-t border-[#EADFD4] bg-white px-5 py-4 space-y-3">
              {/* Primary Green WhatsApp Sync CTA */}
              <a
                href={session.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#15803D] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] focus-visible:ring-offset-2"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Confirm &amp; Send Order Details on WhatsApp</span>
                <ExternalLink className="h-3.5 w-3.5 opacity-85 shrink-0" aria-hidden="true" />
              </a>

              {/* Secondary Owner Backup WhatsApp Link */}
              <div className="text-center">
                <a
                  href={session.secondaryWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#6D544C] underline decoration-[#D8C9BC] underline-offset-4 hover:text-[#3E2723] hover:decoration-[#3E2723] transition-colors"
                >
                  <span>Counter busy? Send to Owner Backup WhatsApp</span>
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
              </div>

              {/* Demo Controls Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleSimulateNext}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#EADFD4] bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#3E2723] hover:border-[#3E2723]/30 hover:bg-[#F7F1E8] transition-colors cursor-pointer"
                >
                  {isFinalStage ? (
                    <>
                      <RotateCcw className="h-3.5 w-3.5 text-[#6D544C]" aria-hidden="true" />
                      <span>Simulate Next Status (Reset)</span>
                    </>
                  ) : (
                    <>
                      <Navigation className="h-3.5 w-3.5 text-[#D32F2F]" aria-hidden="true" />
                      <span>Simulate Next Status</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#6D544C] hover:text-[#3E2723] transition-colors cursor-pointer"
                  >
                    {copiedMsg ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#166534]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy Bill</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onStartNewOrder}
                    className="text-xs font-medium text-[#6D544C] hover:text-[#D32F2F] transition-colors cursor-pointer"
                  >
                    Clear Cart &amp; Done
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
