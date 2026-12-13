import { ArrowRight, ShoppingBag } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatINR } from '../utils/whatsapp';

interface StickyCartBarProps {
  totalItems: number;
  subtotal: number;
  onOpenCheckout: () => void;
}

export function StickyCartBar({
  totalItems,
  subtotal,
  onOpenCheckout,
}: StickyCartBarProps) {
  return (
    <AnimatePresence>
      {totalItems > 0 && (
        <motion.div
          initial={{ y: 96, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 96, opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-xl sm:inset-x-6"
        >
          <button
            type="button"
            onClick={onOpenCheckout}
            className="flex w-full min-h-[58px] items-center justify-between gap-4 rounded-2xl bg-[#3E2723] px-4 py-3 text-[#FFFDF9] shadow-xl shadow-[#3E2723]/25 transition-transform duration-150 hover:bg-[#2E1C19] active:scale-[0.99] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D32F2F] focus-visible:ring-offset-2"
          >
            <div className="flex items-center gap-3 text-left">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/12 shrink-0">
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="leading-tight">
                <p className="text-xs text-[#FFFDF9]/80 tabular-nums">
                  {totalItems} {totalItems === 1 ? 'item' : 'items'} in cart
                </p>
                <p className="mt-0.5 text-base font-semibold tabular-nums">
                  {formatINR(subtotal)}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#D32F2F] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0">
              <span>Review &amp; Order</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
