import { type FormEvent, useState } from 'react';
import {
  Check,
  ChevronRight,
  Loader2,
  Phone,
  Tag,
  TicketPercent,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  calculateCouponDiscount,
  checkCouponCartEligibility,
  couponsConfig,
  type AppliedCoupon,
  type CouponRule,
} from '../data/couponsConfig';
import type { CartEntry } from '../types/store';
import { formatINR } from '../utils/whatsapp';

interface CheckoutCouponSectionProps {
  entries: CartEntry[];
  subtotal: number;
  appliedCoupon: AppliedCoupon | null;
  isVerifying: boolean;
  couponError: string | null;
  needsPhoneFocus?: boolean;
  onApplyCode: (rawCode: string) => Promise<boolean>;
  onRemoveCoupon: () => void;
  onFocusPhoneField: () => void;
}

export function CheckoutCouponSection({
  entries,
  subtotal,
  appliedCoupon,
  isVerifying,
  couponError,
  needsPhoneFocus = false,
  onApplyCode,
  onRemoveCoupon,
  onFocusPhoneField,
}: CheckoutCouponSectionProps) {
  const [codeInput, setCodeInput] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!codeInput.trim() || isVerifying) return;
    const ok = await onApplyCode(codeInput);
    if (ok) {
      setCodeInput('');
    }
  };

  const handleApplyFromDrawer = async (coupon: CouponRule) => {
    if (isVerifying) return;
    const ok = await onApplyCode(coupon.code);
    if (ok) {
      setCodeInput('');
      setIsDrawerOpen(false);
    }
  };

  const handleJumpToPhone = () => {
    setIsDrawerOpen(false);
    onFocusPhoneField();
  };

  const showTryKreamsShortcut = Boolean(
    couponError && couponError.includes('KREAMS10')
  );

  return (
    <>
      <div
        aria-label="Promo and coupon codes"
        className="mt-4 rounded-2xl border border-[#EADFD4] bg-white p-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <TicketPercent
              className="h-4 w-4 shrink-0 text-[#D32F2F]"
              aria-hidden="true"
            />
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#3E2723]">
              Apply Promo Code
            </h4>
          </div>

          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#D32F2F] hover:text-[#B71C1C] transition-colors cursor-pointer"
          >
            <span>View Available Coupons</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Promo Code Input Box */}
        <form onSubmit={handleSubmit} className="mt-2.5 flex gap-2">
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder="Enter code (e.g. NEWUSER15, KREAMS10)"
            aria-label="Enter promo code"
            className="min-h-[40px] flex-1 rounded-xl border border-[#EADFD4] bg-[#FFFDF9] px-3 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#3E2723] placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-[#9A847C] focus:border-[#D32F2F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/15"
          />
          <button
            type="submit"
            disabled={!codeInput.trim() || isVerifying}
            className={`inline-flex min-h-[40px] min-w-[78px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold uppercase tracking-wide transition-colors ${
              !codeInput.trim() || isVerifying
                ? 'bg-[#F5EFE9] text-[#9A847C] cursor-not-allowed'
                : 'bg-[#3E2723] text-[#FFFDF9] hover:bg-[#D32F2F] cursor-pointer'
            }`}
          >
            {isVerifying ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              'Apply'
            )}
          </button>
        </form>

        {/* Active Applied Coupon Banner */}
        {appliedCoupon && (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#16A34A]/35 bg-[#F0FDF4] px-3 py-2.5">
            <div className="flex items-start gap-2 min-w-0">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#16A34A] text-white">
                <Check className="h-2.5 w-2.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#166534]">
                  <span className="font-mono">{appliedCoupon.code}</span>{' '}
                  applied — You save{' '}
                  <span className="tabular-nums">
                    {formatINR(appliedCoupon.discountAmount)}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#166534]/80 truncate">
                  {appliedCoupon.description}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRemoveCoupon}
              className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold text-[#D32F2F] hover:bg-[#D32F2F]/10 transition-colors cursor-pointer"
            >
              Remove
            </button>
          </div>
        )}

        {/* Coupon Feedback / Validation Error */}
        {couponError && (
          <div
            role="alert"
            className="mt-2.5 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] px-3 py-2 text-xs font-medium leading-relaxed text-[#92400E]"
          >
            <p>{couponError}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              {needsPhoneFocus && (
                <button
                  type="button"
                  onClick={handleJumpToPhone}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#D32F2F] underline underline-offset-2 hover:text-[#B71C1C] cursor-pointer"
                >
                  <Phone className="h-3 w-3" aria-hidden="true" />
                  <span>Go to mobile number field</span>
                </button>
              )}
              {showTryKreamsShortcut && (
                <button
                  type="button"
                  onClick={() => void onApplyCode('KREAMS10')}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#166534] underline underline-offset-2 hover:text-[#14532D] cursor-pointer"
                >
                  <Tag className="h-3 w-3" aria-hidden="true" />
                  <span>Apply KREAMS10 instead</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Zomato-Style Available Coupons Drawer */}
      <AnimatePresence>
        {isDrawerOpen && (
          <div
            className="fixed inset-0 z-[60] flex items-end justify-end sm:items-stretch"
            role="dialog"
            aria-modal="true"
            aria-label="Available coupons"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setIsDrawerOpen(false)}
              className="fixed inset-0 bg-[#3E2723]/50 backdrop-blur-[1px]"
            />

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex max-h-[82dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-[#FFFDF9] shadow-2xl sm:mt-auto sm:max-h-[85dvh] sm:max-w-[476px] sm:rounded-tl-3xl sm:rounded-tr-none sm:border-l sm:border-t sm:border-[#EADFD4]"
            >
              <div
                className="flex justify-center pt-3 pb-1 sm:hidden"
                aria-hidden="true"
              >
                <div className="h-1.5 w-10 rounded-full bg-[#DECFC1]" />
              </div>

              <div className="flex items-center justify-between gap-3 border-b border-[#EADFD4] bg-white px-5 py-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#3E2723]">
                    Available Coupons
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6D544C]">
                    Tap APPLY to use an offer · 1 coupon per order
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(false)}
                  aria-label="Close available coupons"
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[#6D544C] hover:bg-[#F7F1E8] hover:text-[#3E2723] transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                {couponError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#92400E]"
                  >
                    <p>{couponError}</p>
                    {needsPhoneFocus && (
                      <button
                        type="button"
                        onClick={handleJumpToPhone}
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-[#D32F2F] underline underline-offset-2 hover:text-[#B71C1C] cursor-pointer"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Enter mobile number in checkout</span>
                      </button>
                    )}
                  </div>
                )}

                {couponsConfig.map((coupon) => {
                  const isApplied = appliedCoupon?.code === coupon.code;
                  const eligibility = checkCouponCartEligibility(
                    coupon,
                    entries,
                    subtotal
                  );
                  const potentialSavings = calculateCouponDiscount(
                    coupon,
                    subtotal
                  );

                  return (
                    <div
                      key={coupon.code}
                      className={`rounded-2xl border bg-white p-4 transition-colors ${
                        isApplied
                          ? 'border-[#16A34A] ring-1 ring-[#16A34A]/25 bg-[#F0FDF4]/30'
                          : 'border-[#EADFD4]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center rounded-lg border border-dashed border-[#D32F2F]/50 bg-[#FFF5F5] px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-[#D32F2F]">
                              {coupon.code}
                            </span>
                            {coupon.badge && (
                              <span className="inline-flex items-center rounded-md bg-[#3E2723] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFFDF9]">
                                {coupon.badge}
                              </span>
                            )}
                          </div>

                          <p className="mt-2.5 text-xs font-semibold leading-snug text-[#3E2723]">
                            {coupon.description}
                          </p>

                          <p className="mt-1 text-[11px] text-[#6D544C]">
                            {eligibility.eligible ? (
                              <span className="font-semibold text-[#166534]">
                                Save {formatINR(potentialSavings)} on this order
                                {coupon.newUserOnly
                                  ? ' · Verified via 10-digit mobile'
                                  : ''}
                              </span>
                            ) : (
                              <span>{eligibility.reason}</span>
                            )}
                          </p>
                        </div>

                        <div className="shrink-0 pt-0.5">
                          {isApplied ? (
                            <span className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#16A34A]/10 px-3 text-xs font-bold text-[#166534]">
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>APPLIED</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={isVerifying}
                              onClick={() => void handleApplyFromDrawer(coupon)}
                              className={`inline-flex min-h-[34px] items-center justify-center rounded-lg border px-3.5 text-xs font-bold uppercase tracking-wide transition-colors ${
                                eligibility.eligible
                                  ? 'border-[#D32F2F] bg-[#D32F2F] text-white hover:bg-[#B71C1C] cursor-pointer'
                                  : 'border-[#EADFD4] bg-[#FFFDF9] text-[#6D544C] hover:border-[#3E2723]/30 hover:text-[#3E2723] cursor-pointer'
                              }`}
                            >
                              {isVerifying ? (
                                <Loader2
                                  className="h-3.5 w-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                'APPLY'
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
