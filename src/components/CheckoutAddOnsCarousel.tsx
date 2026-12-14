import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Sparkles } from 'lucide-react';
import { getSmartCheckoutAddOns } from '../data/checkoutAddons';
import type { CartEntry, MenuItem } from '../types/store';
import { formatINR } from '../utils/whatsapp';

interface CheckoutAddOnsCarouselProps {
  entries: CartEntry[];
  onAddItem: (item: MenuItem) => void;
}

export function CheckoutAddOnsCarousel({
  entries,
  onAddItem,
}: CheckoutAddOnsCarouselProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const { subtitle, items: recommendedAddOns } = useMemo(
    () => getSmartCheckoutAddOns(entries),
    [entries]
  );

  if (recommendedAddOns.length === 0) {
    return null;
  }

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === 'left' ? -220 : 220,
      behavior: 'smooth',
    });
  };

  return (
    <div
      aria-label="Complete your order add-ons"
      className="mt-4 rounded-2xl border border-[#EADFD4] bg-[#FFF8F0]/80 p-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Sparkles
              className="h-3.5 w-3.5 shrink-0 text-[#D32F2F]"
              aria-hidden="true"
            />
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#3E2723]">
              Complete Your Order
            </h4>
          </div>
          <p className="mt-0.5 text-[11px] font-medium text-[#6D544C]">
            {subtitle}
          </p>
        </div>

        {recommendedAddOns.length > 2 && (
          <div className="hidden items-center gap-1 sm:flex">
            <button
              type="button"
              onClick={() => scrollByAmount('left')}
              aria-label="Scroll add-ons left"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#EADFD4] bg-white text-[#6D544C] hover:border-[#3E2723]/30 hover:text-[#3E2723] transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount('right')}
              aria-label="Scroll add-ons right"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#EADFD4] bg-white text-[#6D544C] hover:border-[#3E2723]/30 hover:text-[#3E2723] transition-colors cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={scrollContainerRef}
        className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1 snap-x snap-mandatory"
      >
        {recommendedAddOns.map((addon) => {
          const imgFailed = Boolean(failedImages[addon.id]);

          return (
            <div
              key={addon.id}
              className="flex w-[142px] shrink-0 snap-start flex-col justify-between rounded-xl border border-[#EADFD4] bg-white p-2 shadow-[0_1px_2px_rgba(62,39,35,0.04)] transition-colors hover:border-[#D32F2F]/35"
            >
              <div>
                <div className="relative h-[86px] w-full overflow-hidden rounded-lg bg-[#F7F1E8]">
                  {!imgFailed ? (
                    <img
                      src={addon.image}
                      alt={addon.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({
                          ...prev,
                          [addon.id]: true,
                        }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F7F1E8] to-[#EADFD4] text-2xl">
                      <span aria-hidden="true">{addon.fallbackEmoji}</span>
                    </div>
                  )}

                  {/* Pure Veg Indicator */}
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 left-1.5 inline-flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border border-[#166534] bg-white/95 shadow-xs"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#166534]" />
                  </span>
                </div>

                <p className="mt-2 line-clamp-2 min-h-[2rem] text-xs font-semibold leading-snug text-[#3E2723]">
                  {addon.name}
                </p>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-1.5">
                <span className="text-xs font-bold tabular-nums text-[#3E2723]">
                  {formatINR(addon.priceInr)}
                </span>

                <button
                  type="button"
                  onClick={() => onAddItem(addon)}
                  aria-label={`Add ${addon.name} for ${formatINR(addon.priceInr)}`}
                  className="inline-flex h-7 items-center gap-0.5 rounded-lg border border-[#D32F2F]/40 bg-[#D32F2F]/5 px-2.5 text-[11px] font-bold text-[#D32F2F] hover:bg-[#D32F2F] hover:text-white active:scale-95 transition-colors cursor-pointer"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
