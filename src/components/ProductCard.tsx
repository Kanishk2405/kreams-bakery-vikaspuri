import { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { CakeWeight, MenuItem } from '../types/store';
import {
  buildCartKey,
  formatINR,
  getCakePrice,
  getMaxQuantityForItem,
} from '../utils/whatsapp';
import { BulkOrderNotice } from './BulkOrderNotice';

interface ProductCardProps {
  item: MenuItem;
  getQuantityByKey: (cartKey: string) => number;
  totalItemQuantityInCart: number;
  primaryWhatsApp: string;
  secondaryWhatsApp: string;
  onAdd: (
    item: MenuItem,
    options?: { selectedWeight?: CakeWeight; cakeMessage?: string }
  ) => void;
  onUpdateQuantity: (cartKey: string, delta: number) => void;
}

function PureVegMark() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-3 w-3 items-center justify-center rounded-[2px] border border-[#166534] bg-white shrink-0"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#166534]" />
    </span>
  );
}

function BakeryGradientFallback({
  name,
  emoji,
  category,
}: {
  name: string;
  emoji: string;
  category: string;
}) {
  return (
    <div
      role="img"
      aria-label={name}
      className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#FFF5E8] via-[#F7E7D5] to-[#ECD6C1] px-5 pt-10 pb-5 text-center"
    >
      <span
        className="text-5xl leading-none drop-shadow-xs select-none"
        aria-hidden="true"
      >
        {emoji}
      </span>
      <p className="mt-3 line-clamp-2 font-display text-base font-semibold leading-snug text-[#3E2723]">
        {name}
      </p>
      <p className="mt-1 text-[11px] font-medium text-[#6D544C]">{category}</p>
    </div>
  );
}

export function ProductCard({
  item,
  getQuantityByKey,
  totalItemQuantityInCart,
  primaryWhatsApp,
  secondaryWhatsApp,
  onAdd,
  onUpdateQuantity,
}: ProductCardProps) {
  const [imageError, setImageError] = useState(false);
  const [selectedWeight, setSelectedWeight] = useState<CakeWeight>('500g');
  const [cakeMessage, setCakeMessage] = useState('');

  useEffect(() => {
    setImageError(false);
  }, [item.image]);

  const isCake = Boolean(item.isCustomizableCake);
  const maxQuantity = getMaxQuantityForItem(item);
  const isAtMaxLimit = totalItemQuantityInCart >= maxQuantity;
  const activePrice = isCake
    ? getCakePrice(item.priceInr, selectedWeight)
    : item.priceInr;
  const activeZomatoPrice = isCake
    ? getCakePrice(item.zomatoPriceInr, selectedWeight)
    : item.zomatoPriceInr;

  const price500g = item.priceInr;
  const price1kg = getCakePrice(item.priceInr, '1kg');

  const trimmedMessage = cakeMessage.trim();
  const currentCartKey = isCake
    ? buildCartKey(item.id, selectedWeight, trimmedMessage)
    : buildCartKey(item.id);
  const currentQuantity = getQuantityByKey(currentCartKey);

  const prevCartKeyRef = useRef(currentCartKey);
  const prevQuantityRef = useRef(currentQuantity);
  const prevTotalQtyRef = useRef(totalItemQuantityInCart);

  useEffect(() => {
    if (!isCake) return;

    const sameEntryRemoved =
      prevCartKeyRef.current === currentCartKey &&
      prevQuantityRef.current > 0 &&
      currentQuantity === 0;
    const allEntriesForCakeRemoved =
      prevTotalQtyRef.current > 0 && totalItemQuantityInCart === 0;

    if (sameEntryRemoved || allEntriesForCakeRemoved) {
      setCakeMessage('');
    }

    prevCartKeyRef.current = currentCartKey;
    prevQuantityRef.current = currentQuantity;
    prevTotalQtyRef.current = totalItemQuantityInCart;
  }, [isCake, currentCartKey, currentQuantity, totalItemQuantityInCart]);

  const handleAddClick = () => {
    if (isAtMaxLimit) return;
    if (isCake) {
      onAdd(item, {
        selectedWeight,
        cakeMessage: trimmedMessage,
      });
    } else {
      onAdd(item);
    }
  };

  const handleDecreaseClick = () => {
    if (isCake && currentQuantity <= 1) {
      setCakeMessage('');
    }
    onUpdateQuantity(currentCartKey, -1);
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#EADFD4] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#3E2723]/8">
      {/* Uniform 4:3 visual slot with 100% Eggless & Bestseller overlay badges + onError fallback */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-xl bg-[#F7F1E8]">
        {!imageError && item.image ? (
          <img
            src={item.image}
            alt={item.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="h-full w-full rounded-t-xl object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />
        ) : (
          <BakeryGradientFallback
            name={item.name}
            emoji={item.fallbackEmoji}
            category={item.category}
          />
        )}

        {/* Top-left green '100% Eggless' Pure Veg badge */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-md border border-[#166534]/20 bg-white/95 px-2 py-1 text-[11px] font-semibold text-[#166534] shadow-xs backdrop-blur-xs">
          <PureVegMark />
          <span>100% Eggless</span>
        </div>

        {/* Top-right 'Bestseller' badge on popular items */}
        {item.bestseller && (
          <div className="pointer-events-none absolute top-2.5 right-2.5 rounded-md bg-[#D32F2F] px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs">
            Bestseller
          </div>
        )}
      </div>

      {/* Content block */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* Clean unboxed portion & optional tag metadata */}
        <div className="flex items-center gap-2 text-xs text-[#6D544C]">
          <span className="truncate">{item.portion}</span>
          {item.tag && (
            <>
              <span aria-hidden="true" className="text-[#D8C9BC]">
                ·
              </span>
              <span className="font-medium text-[#D32F2F] whitespace-nowrap shrink-0">
                {item.tag}
              </span>
            </>
          )}
        </div>

        <h3 className="mt-1.5 text-[16px] font-semibold leading-snug text-[#3E2723]">
          {item.name}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#6D544C]">
          {item.description}
        </p>

        {/* Custom Cake Builder for all Cakes */}
        {isCake && (
          <div className="mt-4 space-y-2.5 border-t border-[#F0E6DC] pt-3.5">
            <div
              className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F7F1E8] p-1"
              role="radiogroup"
              aria-label={`Select weight for ${item.name}`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={selectedWeight === '500g'}
                onClick={() => setSelectedWeight('500g')}
                className={`min-h-[38px] rounded-lg px-2 py-1.5 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                  selectedWeight === '500g'
                    ? 'bg-white text-[#3E2723] shadow-xs'
                    : 'text-[#6D544C] hover:text-[#3E2723]'
                }`}
              >
                500g · {formatINR(price500g)}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={selectedWeight === '1kg'}
                onClick={() => setSelectedWeight('1kg')}
                className={`min-h-[38px] rounded-lg px-2 py-1.5 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                  selectedWeight === '1kg'
                    ? 'bg-white text-[#3E2723] shadow-xs'
                    : 'text-[#6D544C] hover:text-[#3E2723]'
                }`}
              >
                1kg · {formatINR(price1kg)}
              </button>
            </div>

            <div>
              <label htmlFor={`cake-msg-${item.id}`} className="sr-only">
                Message on {item.name}
              </label>
              <input
                id={`cake-msg-${item.id}`}
                type="text"
                maxLength={80}
                value={cakeMessage}
                onChange={(e) => setCakeMessage(e.target.value)}
                placeholder="Message on cake (e.g., Happy Birthday Aarav)"
                className="w-full min-h-[40px] rounded-xl border border-[#EADFD4] bg-[#FFFDF9] px-3 py-2 text-xs text-[#3E2723] placeholder:text-[#9A847C] focus:border-[#D32F2F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/15"
              />
              {currentQuantity > 0 && trimmedMessage && (
                <p className="mt-1.5 text-[11px] font-medium text-[#166534] leading-snug">
                  🎂 Msg: &ldquo;{trimmedMessage}&rdquo;
                </p>
              )}
            </div>
          </div>
        )}

        {/* Baseline-aligned Direct Price + Crossed-Out Zomato Price & Cart Counter */}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <div className="flex flex-col">
            <div className="flex items-baseline gap-2">
              <span className="text-base font-semibold tabular-nums text-[#3E2723]">
                {formatINR(activePrice)}
              </span>
              <span
                className="text-xs font-medium line-through tabular-nums text-[#9A847C]"
                title={`Original Zomato price: ${formatINR(activeZomatoPrice)}`}
                aria-label={`Zomato price ${formatINR(activeZomatoPrice)}`}
              >
                {formatINR(activeZomatoPrice)}
              </span>
            </div>
            {isCake && totalItemQuantityInCart > 0 && currentQuantity === 0 && (
              <span className="text-[11px] font-medium text-[#D32F2F] tabular-nums">
                {totalItemQuantityInCart} in cart
              </span>
            )}
          </div>

          {currentQuantity === 0 ? (
            <button
              type="button"
              disabled={isAtMaxLimit}
              onClick={handleAddClick}
              aria-label={
                isAtMaxLimit
                  ? `Maximum limit of ${maxQuantity} reached for ${item.name}`
                  : `Add ${item.name} to cart`
              }
              title={
                isAtMaxLimit
                  ? `Max limit of ${maxQuantity} reached`
                  : undefined
              }
              className={`inline-flex min-h-[44px] min-w-[104px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D32F2F] focus-visible:ring-offset-2 ${
                isAtMaxLimit
                  ? 'bg-[#EADFD4] text-[#9A847C] cursor-not-allowed'
                  : 'bg-[#3E2723] text-[#FFFDF9] hover:bg-[#D32F2F] active:scale-[0.98] cursor-pointer'
              }`}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{isAtMaxLimit ? `Max ${maxQuantity}` : isCake ? 'Add Cake' : 'Add'}</span>
            </button>
          ) : (
            <div
              className="inline-flex min-h-[44px] items-center rounded-xl bg-[#D32F2F] text-white shrink-0"
              role="group"
              aria-label={`Quantity for ${item.name}`}
            >
              <button
                type="button"
                onClick={handleDecreaseClick}
                aria-label={`Decrease quantity of ${item.name}`}
                className="flex h-11 w-10 items-center justify-center rounded-l-xl hover:bg-[#B71C1C] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span
                className="min-w-[28px] text-center text-sm font-semibold tabular-nums select-none"
                aria-live="polite"
              >
                {currentQuantity}
              </span>
              <button
                type="button"
                disabled={isAtMaxLimit}
                onClick={() => onUpdateQuantity(currentCartKey, 1)}
                aria-label={
                  isAtMaxLimit
                    ? `Maximum limit of ${maxQuantity} reached for ${item.name}`
                    : `Increase quantity of ${item.name}`
                }
                title={
                  isAtMaxLimit
                    ? `Max limit of ${maxQuantity} reached`
                    : undefined
                }
                className={`flex h-11 w-10 items-center justify-center rounded-r-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white ${
                  isAtMaxLimit
                    ? 'opacity-40 cursor-not-allowed'
                    : 'hover:bg-[#B71C1C] cursor-pointer'
                }`}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Bulk & Party Order Notice when per-item max limit is reached */}
        {isAtMaxLimit && (
          <BulkOrderNotice
            primaryWhatsApp={primaryWhatsApp}
            secondaryWhatsApp={secondaryWhatsApp}
            compact
            highlighted
          />
        )}
      </div>
    </article>
  );
}
