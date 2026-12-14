import type { CartEntry, MenuItem } from '../types/store';

export interface CheckoutAddonItem extends MenuItem {
  equivalentMenuItemIds?: string[];
}

export const CHECKOUT_ADDON_IDS = {
  SPARKLE_CANDLE: 'addon-birthday-sparkle-candle',
  MAGIC_CANDLES: 'addon-magic-relighting-candles',
  PARTY_KNIFE_CAP: 'addon-birthday-party-knife-cap-set',
  CHOCO_LAVA: 'addon-hot-choco-lava-cake',
  BLACK_FOREST_PASTRY: 'addon-black-forest-pastry',
  PINEAPPLE_PASTRY: 'addon-pineapple-pastry',
  PANEER_PATTIES: 'addon-crispy-paneer-patties',
} as const;

export const CHECKOUT_ADDONS: CheckoutAddonItem[] = [
  {
    id: CHECKOUT_ADDON_IDS.SPARKLE_CANDLE,
    name: 'Birthday Sparkle Candle',
    category: 'Snacks',
    categories: ['Snacks'],
    description:
      'Golden fountain sparkle candle to light up birthday cakes at the table.',
    zomatoPriceInr: 30,
    priceInr: 30,
    portion: '1 sparkle candle',
    eggless: true,
    image: '/src/assets/images/birthday_sparkle_candle_1797277380863.jpg',
    fallbackEmoji: '✨',
  },
  {
    id: CHECKOUT_ADDON_IDS.MAGIC_CANDLES,
    name: 'Magic Relighting Candles',
    category: 'Snacks',
    categories: ['Snacks'],
    description:
      'Fun magic birthday candles that relight after you blow them out.',
    zomatoPriceInr: 40,
    priceInr: 40,
    portion: '1 pack',
    eggless: true,
    image: '/src/assets/images/magic_relighting_candles_1797277380499.jpg',
    fallbackEmoji: '🕯️',
  },
  {
    id: CHECKOUT_ADDON_IDS.PARTY_KNIFE_CAP,
    name: 'Party Knife & Cap Set',
    category: 'Snacks',
    categories: ['Snacks'],
    description:
      'Festive cake-cutting knife paired with a colourful birthday party cap.',
    zomatoPriceInr: 35,
    priceInr: 35,
    portion: 'Knife + party cap',
    eggless: true,
    image: '/src/assets/images/party_knife_cap_set_1797277381952.jpg',
    fallbackEmoji: '🎉',
  },
  {
    id: CHECKOUT_ADDON_IDS.CHOCO_LAVA,
    name: 'Hot Choco Lava Cake',
    category: 'Desserts',
    categories: ['Desserts'],
    description:
      'Warm dark chocolate sponge cup with flowing molten chocolate inside.',
    zomatoPriceInr: 50,
    priceInr: 50,
    portion: '1 warm molten cup',
    eggless: true,
    image: '/src/assets/images/kreams_choco_lava_cake_1797089359410.jpg',
    fallbackEmoji: '🌋',
    equivalentMenuItemIds: ['choco-lava'],
  },
  {
    id: CHECKOUT_ADDON_IDS.BLACK_FOREST_PASTRY,
    name: 'Black Forest Pastry',
    category: 'Pastries',
    categories: ['Pastries'],
    description:
      'Classic cocoa sponge slice layered with whipped cream, dark chocolate flakes, and cherry.',
    zomatoPriceInr: 30,
    priceInr: 30,
    portion: '1 pastry slice',
    eggless: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/691/40673119c3a181623a939b9948503691.jpeg',
    fallbackEmoji: '🍰',
    equivalentMenuItemIds: ['black-forest-pastry'],
  },
  {
    id: CHECKOUT_ADDON_IDS.PINEAPPLE_PASTRY,
    name: 'Pineapple Pastry',
    category: 'Pastries',
    categories: ['Pastries'],
    description:
      'Light eggless vanilla sponge slice layered with whipped cream and sweet juicy pineapple bits.',
    zomatoPriceInr: 25,
    priceInr: 25,
    portion: '1 pastry slice',
    eggless: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/fec/0312c72aae32094564d54729e5181fec.jpeg',
    fallbackEmoji: '🍰',
    equivalentMenuItemIds: ['pineapple-pastry'],
  },
  {
    id: CHECKOUT_ADDON_IDS.PANEER_PATTIES,
    name: 'Crispy Paneer Patties',
    category: 'Snacks',
    categories: ['Snacks'],
    description:
      'Flaky golden puff pastry stuffed with spiced cottage cheese masala.',
    zomatoPriceInr: 30,
    priceInr: 30,
    portion: '1 hot puff patty',
    eggless: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/51b/4c5a40f2e1e5c9e8c5d6d1e0acc5a51b.jpeg',
    fallbackEmoji: '🥐',
    equivalentMenuItemIds: ['paneer-patties'],
  },
];

const ADDON_BY_ID = new Map<string, CheckoutAddonItem>(
  CHECKOUT_ADDONS.map((item) => [item.id, item])
);

const ADDON_ID_SET = new Set<string>(CHECKOUT_ADDONS.map((item) => item.id));

const CAKE_ONLY_PAIRING_IDS: string[] = [
  CHECKOUT_ADDON_IDS.SPARKLE_CANDLE,
  CHECKOUT_ADDON_IDS.MAGIC_CANDLES,
  CHECKOUT_ADDON_IDS.PARTY_KNIFE_CAP,
  CHECKOUT_ADDON_IDS.CHOCO_LAVA,
];

const SAVORY_ONLY_PAIRING_IDS: string[] = [
  CHECKOUT_ADDON_IDS.CHOCO_LAVA,
  CHECKOUT_ADDON_IDS.BLACK_FOREST_PASTRY,
  CHECKOUT_ADDON_IDS.PINEAPPLE_PASTRY,
  CHECKOUT_ADDON_IDS.PANEER_PATTIES,
];

const MIXED_BESTSELLING_PAIRING_IDS: string[] = [
  CHECKOUT_ADDON_IDS.SPARKLE_CANDLE,
  CHECKOUT_ADDON_IDS.CHOCO_LAVA,
  CHECKOUT_ADDON_IDS.BLACK_FOREST_PASTRY,
  CHECKOUT_ADDON_IDS.PANEER_PATTIES,
  CHECKOUT_ADDON_IDS.MAGIC_CANDLES,
  CHECKOUT_ADDON_IDS.PINEAPPLE_PASTRY,
  CHECKOUT_ADDON_IDS.PARTY_KNIFE_CAP,
];

function isCakeItem(item: MenuItem): boolean {
  return Boolean(
    item.isCustomizableCake ||
      item.category === 'Cakes' ||
      item.category === 'Special Cakes'
  );
}

function isSavoryItem(item: MenuItem): boolean {
  if (isCakeItem(item)) return false;
  return (
    item.categories.includes('Burgers and Sandwiches') ||
    item.categories.includes('Pizza') ||
    item.categories.includes('Snacks') ||
    item.categories.includes("Combo's") ||
    item.categories.includes('Bread')
  );
}

export interface SmartAddOnRecommendations {
  subtitle: string;
  items: CheckoutAddonItem[];
}

/**
 * Selects context-aware impulse add-ons based on the customer's cart categories
 * and filters out any add-on (or equivalent menu item) already in the cart.
 */
export function getSmartCheckoutAddOns(
  entries: CartEntry[]
): SmartAddOnRecommendations {
  const cartItemIds = new Set<string>(entries.map((entry) => entry.item.id));
  const baseEntries = entries.filter((entry) => !ADDON_ID_SET.has(entry.item.id));

  let hasCakes = false;
  let hasSavory = false;
  let hasOther = false;

  for (const entry of baseEntries) {
    if (isCakeItem(entry.item)) {
      hasCakes = true;
    } else if (isSavoryItem(entry.item)) {
      hasSavory = true;
    } else {
      hasOther = true;
    }
  }

  let candidateIds: string[];
  let subtitle: string;

  if (hasCakes && !hasSavory && !hasOther) {
    candidateIds = CAKE_ONLY_PAIRING_IDS;
    subtitle = 'Celebration & Cake Add-Ons';
  } else if (hasSavory && !hasCakes && !hasOther) {
    candidateIds = SAVORY_ONLY_PAIRING_IDS;
    subtitle = 'Sweet Desserts & Crispy Sides';
  } else {
    candidateIds = MIXED_BESTSELLING_PAIRING_IDS;
    subtitle = 'Bestselling Pairings';
  }

  const items = candidateIds
    .map((id) => ADDON_BY_ID.get(id))
    .filter((addon): addon is CheckoutAddonItem => {
      if (!addon) return false;
      if (cartItemIds.has(addon.id)) return false;
      if (
        addon.equivalentMenuItemIds?.some((menuId) => cartItemIds.has(menuId))
      ) {
        return false;
      }
      return true;
    });

  return { subtitle, items };
}
