import { type MouseEvent, useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { CheckoutDrawer } from './components/CheckoutDrawer';
import { ProductCard } from './components/ProductCard';
import { StaffDashboard } from './components/StaffDashboard';
import { StickyCartBar } from './components/StickyCartBar';
import { StoreHeader } from './components/StoreHeader';
import { BAKERY_MENU_ITEMS, MENU_CATEGORIES } from './data/bakeryMenu';
import { CHECKOUT_ADDONS } from './data/checkoutAddons';
import type {
  CakeWeight,
  CartEntry,
  MenuCategory,
  MenuItem,
  StoreConfig,
} from './types/store';
import {
  buildCartKey,
  calculateTotals,
  getCakePrice,
  getMaxQuantityForItem,
} from './utils/whatsapp';

export const storeConfig: StoreConfig = {
  name: "Kream's Bakery",
  tagline: 'Pure Veg • Freshly Baked • D-Block Market, Vikaspuri',
  address: 'Shop 6, D-121, Vikaspuri, New Delhi',
  hours: '10:30 AM – 11:00 PM',
  isOpen: true,
  primaryWhatsApp: '919990990963',
  secondaryWhatsApp: '919811050434',
  upiId: 'paytmqr6yfze3@ptys',
  razorpayKeyId: 'rzp_test_placeholder',
  fssaiLicense: '13318006000476',
};

const CART_STORAGE_KEY = 'kreams_store_cart_v3';

interface StoredCartItem {
  cartKey: string;
  itemId: string;
  quantity: number;
  selectedWeight?: CakeWeight;
  cakeMessage?: string;
}

function loadStoredCart(): StoredCartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredCartItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function isStaffRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '');
  return path === '/staff' || window.location.hash === '#/staff';
}

export default function App() {
  const [onStaffPage, setOnStaffPage] = useState<boolean>(isStaffRoute);
  const [storedCart, setStoredCart] =
    useState<StoredCartItem[]>(loadStoredCart);
  const [activeCategory, setActiveCategory] =
    useState<MenuCategory>('Special Cakes');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  useEffect(() => {
    const syncRoute = () => setOnStaffPage(isStaffRoute());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const navigateToStaff = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    try {
      window.history.pushState({}, '', '/staff');
    } catch {
      window.location.hash = '#/staff';
    }
    setOnStaffPage(true);
    window.scrollTo({ top: 0 });
  };

  const navigateToStore = () => {
    try {
      window.history.pushState({}, '', '/');
    } catch {
      window.location.hash = '';
    }
    setOnStaffPage(false);
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(storedCart));
    } catch {
      // Storage unavailable
    }
  }, [storedCart]);

  const itemLookup = useMemo(() => {
    const map = new Map<string, MenuItem>();
    for (const item of BAKERY_MENU_ITEMS) {
      map.set(item.id, item);
    }
    for (const addon of CHECKOUT_ADDONS) {
      map.set(addon.id, addon);
    }
    return map;
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<MenuCategory, number> = {
      'Special Cakes': 0,
      Cakes: 0,
      "Today's Exclusive Dishes": 0,
      "Combo's": 0,
      'Burgers and Sandwiches': 0,
      Pizza: 0,
      Snacks: 0,
      Bread: 0,
      Pastries: 0,
      Desserts: 0,
      'All Menu': BAKERY_MENU_ITEMS.length,
    };
    for (const item of BAKERY_MENU_ITEMS) {
      for (const cat of item.categories) {
        counts[cat] += 1;
      }
    }
    return counts;
  }, []);

  const cartEntries: CartEntry[] = useMemo(() => {
    return storedCart.reduce<CartEntry[]>((acc, record) => {
      const item = itemLookup.get(record.itemId);
      if (!item || record.quantity <= 0) return acc;
      const unitPriceInr =
        item.isCustomizableCake && record.selectedWeight
          ? getCakePrice(item.priceInr, record.selectedWeight)
          : item.priceInr;
      const unitZomatoPriceInr =
        item.isCustomizableCake && record.selectedWeight
          ? getCakePrice(item.zomatoPriceInr, record.selectedWeight)
          : item.zomatoPriceInr;

      acc.push({
        cartKey: record.cartKey,
        item,
        quantity: record.quantity,
        unitPriceInr,
        unitZomatoPriceInr,
        selectedWeight: record.selectedWeight,
        cakeMessage: record.cakeMessage,
      });
      return acc;
    }, []);
  }, [storedCart, itemLookup]);

  const { totalItems, subtotal } = useMemo(
    () => calculateTotals(cartEntries),
    [cartEntries]
  );

  const quantityByCartKey = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of cartEntries) {
      map.set(entry.cartKey, entry.quantity);
    }
    return map;
  }, [cartEntries]);

  const totalQuantityByItemId = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of cartEntries) {
      map.set(entry.item.id, (map.get(entry.item.id) ?? 0) + entry.quantity);
    }
    return map;
  }, [cartEntries]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return BAKERY_MENU_ITEMS.filter((item) => {
      if (!query) {
        if (activeCategory === 'All Menu') return true;
        return item.categories.includes(activeCategory);
      }
      return (
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.categories.some((cat) => cat.toLowerCase().includes(query))
      );
    });
  }, [activeCategory, searchQuery]);

  const handleAddItem = (
    item: MenuItem,
    options?: { selectedWeight?: CakeWeight; cakeMessage?: string }
  ) => {
    const selectedWeight = item.isCustomizableCake
      ? (options?.selectedWeight ?? '500g')
      : undefined;
    const cakeMessage = item.isCustomizableCake
      ? options?.cakeMessage?.trim() || undefined
      : undefined;
    const cartKey = buildCartKey(item.id, selectedWeight, cakeMessage);
    const maxQty = getMaxQuantityForItem(item);

    setStoredCart((prev) => {
      const currentItemTotal = prev
        .filter((entry) => entry.itemId === item.id)
        .reduce((sum, entry) => sum + entry.quantity, 0);
      if (currentItemTotal >= maxQty) {
        return prev;
      }

      const existingIdx = prev.findIndex((entry) => entry.cartKey === cartKey);
      if (existingIdx >= 0) {
        return prev.map((entry, idx) =>
          idx === existingIdx
            ? { ...entry, quantity: entry.quantity + 1 }
            : entry
        );
      }
      return [
        ...prev,
        {
          cartKey,
          itemId: item.id,
          quantity: 1,
          selectedWeight,
          cakeMessage,
        },
      ];
    });
  };

  const handleUpdateQuantity = (cartKey: string, delta: number) => {
    setStoredCart((prev) => {
      const target = prev.find((entry) => entry.cartKey === cartKey);
      if (!target) return prev;

      if (delta > 0) {
        const item = itemLookup.get(target.itemId);
        if (item) {
          const maxQty = getMaxQuantityForItem(item);
          const currentItemTotal = prev
            .filter((entry) => entry.itemId === target.itemId)
            .reduce((sum, entry) => sum + entry.quantity, 0);
          if (currentItemTotal >= maxQty) {
            return prev;
          }
        }
      }

      return prev
        .map((entry) =>
          entry.cartKey === cartKey
            ? { ...entry, quantity: entry.quantity + delta }
            : entry
        )
        .filter((entry) => entry.quantity > 0);
    });
  };

  const handleClearCart = () => {
    setStoredCart([]);
  };

  const handleResetFilters = () => {
    setActiveCategory('All Menu');
    setSearchQuery('');
  };

  if (onStaffPage) {
    return <StaffDashboard onBackToStore={navigateToStore} />;
  }

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-[#3E2723]">
      <StoreHeader profile={storeConfig} />

      {/* Main Catalog Section */}
      <main
        id="menu"
        className={`mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 ${
          totalItems > 0 ? 'pb-28' : 'pb-16'
        }`}
      >
        {/* Search Bar + Category Filter Tabs */}
        <section aria-label="Menu search and filters" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Search Input */}
            <div className="relative w-full sm:max-w-md">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6D544C]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cakes, pizza, patties, combos..."
                aria-label="Search menu items"
                className="w-full min-h-[46px] rounded-xl border border-[#EADFD4] bg-white pr-10 pl-10 text-sm text-[#3E2723] placeholder:text-[#9A847C] transition-colors focus:border-[#D32F2F] focus:outline-none focus:ring-2 focus:ring-[#D32F2F]/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#6D544C] hover:bg-[#F7F1E8] hover:text-[#3E2723] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Quiet Pure Veg & Direct Savings Metadata */}
            <div className="flex items-center justify-between gap-3 text-xs text-[#6D544C] sm:justify-end">
              <span className="inline-flex items-center gap-2 font-medium text-[#3E2723]">
                <span
                  aria-hidden="true"
                  className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border border-[#166534]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#166534]" />
                </span>
                <span>100% Pure Veg · 20% Off Zomato</span>
              </span>
              <span aria-hidden="true" className="text-[#D8C9BC]">
                ·
              </span>
              <span className="tabular-nums whitespace-nowrap">
                {filteredItems.length}{' '}
                {filteredItems.length === 1 ? 'item' : 'items'}
                {searchQuery.trim() ? ' found' : ''}
              </span>
            </div>
          </div>

          {/* Interactive Category Tabs */}
          <div
            role="tablist"
            aria-label="Product categories"
            className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
          >
            {MENU_CATEGORIES.map((category) => {
              const isActive =
                !searchQuery.trim() && activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory(category);
                  }}
                  className={`min-h-[42px] rounded-xl px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D32F2F] ${
                    isActive
                      ? 'bg-[#3E2723] text-[#FFFDF9]'
                      : 'bg-white text-[#6D544C] border border-[#EADFD4] hover:border-[#3E2723]/30 hover:text-[#3E2723]'
                  }`}
                >
                  <span>{category}</span>
                  <span
                    className={`ml-1.5 text-xs tabular-nums ${
                      isActive ? 'text-[#FFFDF9]/75' : 'text-[#9A847C]'
                    }`}
                  >
                    ({categoryCounts[category]})
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Product Grid */}
        <section aria-label="Menu items" className="mt-6">
          {filteredItems.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {filteredItems.map((item) => (
                <ProductCard
                  key={item.id}
                  item={item}
                  getQuantityByKey={(key) => quantityByCartKey.get(key) ?? 0}
                  totalItemQuantityInCart={
                    totalQuantityByItemId.get(item.id) ?? 0
                  }
                  primaryWhatsApp={storeConfig.primaryWhatsApp}
                  secondaryWhatsApp={storeConfig.secondaryWhatsApp}
                  onAdd={handleAddItem}
                  onUpdateQuantity={handleUpdateQuantity}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#EADFD4] bg-white px-6 py-14 text-center">
              <p className="font-display text-lg font-medium text-[#3E2723]">
                No matching items found
              </p>
              <p className="mt-1 text-sm text-[#6D544C]">
                Try searching for a cake, pizza, sandwich, hot dog, or pastry from Kream&apos;s
                menu.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#3E2723] px-5 py-2.5 text-sm font-medium text-[#FFFDF9] hover:bg-[#D32F2F] transition-colors cursor-pointer"
              >
                View Full Menu
              </button>
            </div>
          )}
        </section>

        {/* Editorial 3-Step Self-Pickup & Cake Ordering Guide */}
        <section
          id="how-to-order"
          aria-labelledby="how-to-order-heading"
          className="mt-14 border-t border-[#EADFD4] pt-10"
        >
          <div className="max-w-xl">
            <h2
              id="how-to-order-heading"
              className="font-display text-2xl font-semibold tracking-tight text-[#3E2723]"
            >
              Skip the D-Block Market counter queue
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#6D544C]">
              Save 20% compared to food delivery apps with direct counter prices. Customize your
              birthday cake or snacks and send your order straight to our counter on WhatsApp.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-6 sm:grid-cols-3">
            <div>
              <p className="font-display text-sm font-semibold text-[#D32F2F]">
                01. Customize cakes &amp; snacks
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#6D544C]">
                Choose 500g or 1kg for any cake, add a custom message on top, and add pizzas,
                combos, burgers, or pastries at direct prices.
              </p>
            </div>
            <div>
              <p className="font-display text-sm font-semibold text-[#D32F2F]">
                02. Pick a ready slot
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#6D544C]">
                Select Counter Self-Pickup (₹0, 15 mins to evening party pickup) or Express
                Shadowfax Bike Delivery (₹35 flat within Vikaspuri).
              </p>
            </div>
            <div>
              <p className="font-display text-sm font-semibold text-[#D32F2F]">
                03. Send on WhatsApp &amp; pay UPI
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#6D544C]">
                Your itemized ₹ bill and cake message open pre-filled in WhatsApp. Pay via UPI QR
                now or at the counter when you collect.
              </p>
            </div>
          </div>
        </section>

        {/* Quiet Store Info & Footer */}
        <footer
          id="store-info"
          className="mt-12 border-t border-[#EADFD4] pt-8 text-xs text-[#6D544C]"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="font-display text-sm font-semibold text-[#3E2723]">
                {storeConfig.name}
              </p>
              <p>
                {storeConfig.address}
                <span aria-hidden="true"> · </span>
                {storeConfig.hours}
              </p>
              <p className="font-mono text-[11px] text-[#6D544C]">
                WhatsApp: +{storeConfig.primaryWhatsApp} · FSSAI Lic. No.{' '}
                {storeConfig.fssaiLicense}
              </p>
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="font-mono text-[#3E2723]">
                UPI: {storeConfig.upiId}
              </p>
              <p>
                100% Pure Veg · 20% Direct Savings vs Zomato · 0% App Markup
                <span aria-hidden="true"> · </span>
                <a
                  href="/staff"
                  onClick={navigateToStaff}
                  className="text-[11px] text-[#9A847C] hover:text-[#6D544C] underline-offset-2 hover:underline transition-colors"
                >
                  Staff
                </a>
              </p>
            </div>
          </div>
        </footer>
      </main>

      {/* Sticky Bottom Cart Bar */}
      <StickyCartBar
        totalItems={totalItems}
        subtotal={subtotal}
        onOpenCheckout={() => setIsCheckoutOpen(true)}
      />

      {/* Slide-Over Checkout Drawer */}
      <CheckoutDrawer
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        profile={storeConfig}
        entries={cartEntries}
        onAddItem={handleAddItem}
        onUpdateQuantity={handleUpdateQuantity}
        onClearCart={handleClearCart}
      />
    </div>
  );
}
