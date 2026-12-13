import type {
  MenuCategory,
  MenuItem,
  ZomatoCategory,
} from '../types/store';
import { calculateDirectPrice } from '../utils/whatsapp';

export const MENU_CATEGORIES: MenuCategory[] = [
  'Special Cakes',
  'Cakes',
  "Today's Exclusive Dishes",
  "Combo's",
  'Burgers and Sandwiches',
  'Pizza',
  'Snacks',
  'Bread',
  'Pastries',
  'Desserts',
  'All Menu',
];

export const PICKUP_TIME_SLOTS = [
  'In 15 mins',
  'In 30 mins',
  'In 1 hour',
  'Evening Party Pickup',
];

const LOCAL_DISH_PHOTOS = {
  grilledSandwich:
    '/src/assets/images/kreams_paneer_tikka_sandwich_1797089358465.jpg',
  veggieBurger:
    '/src/assets/images/kreams_pizza_burger_1797089360613.jpg',
  veggiePizza:
    '/src/assets/images/kreams_cheese_veggie_pizza_1797092519246.jpg',
  puffPatties:
    '/src/assets/images/kreams_puff_patties_snack_1797092520039.jpg',
  assortedPastries:
    '/src/assets/images/kreams_assorted_pastries_1797092520700.jpg',
  chocoLava:
    '/src/assets/images/kreams_choco_lava_cake_1797089359410.jpg',
  brownieMousse:
    '/src/assets/images/kreams_brownie_mousse_dessert_1797092519774.jpg',
} as const;

interface RawZomatoItem {
  id: string;
  name: string;
  category: ZomatoCategory;
  categories?: ZomatoCategory[];
  description: string;
  zomatoPriceInr: number;
  portion: string;
  bestseller?: boolean;
  tag?: string;
  isCustomizableCake?: boolean;
  image: string;
  fallbackEmoji: string;
}

function createMenuItem(raw: RawZomatoItem): MenuItem {
  return {
    id: raw.id,
    name: raw.name,
    category: raw.category,
    categories: raw.categories ?? [raw.category],
    description: raw.description,
    zomatoPriceInr: raw.zomatoPriceInr,
    priceInr: calculateDirectPrice(raw.zomatoPriceInr),
    portion: raw.portion,
    eggless: true,
    bestseller: raw.bestseller,
    tag: raw.tag,
    isCustomizableCake: raw.isCustomizableCake,
    image: raw.image,
    fallbackEmoji: raw.fallbackEmoji,
  };
}

const RAW_ZOMATO_ITEMS: RawZomatoItem[] = [
  // --- Special Cakes & Cakes (20 unique cakes total; 8 featured in Special Cakes) ---
  {
    id: 'pineapple-exotic-cake',
    name: 'Pineapple Exotic Cake',
    category: 'Cakes',
    categories: ['Special Cakes', 'Cakes'],
    description:
      'Creamed sponge cake topped with pineapple glaze and chocolate garnishing, filled with juicy pineapple layers.',
    zomatoPriceInr: 360,
    portion: '500g / 1kg · Customizable',
    bestseller: true,
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/918/b488c04bdd958f07b69d9bdb6d6ef918.jpeg',
    fallbackEmoji: '🍍',
  },
  {
    id: 'strawberry-cake',
    name: 'Strawberry Cake',
    category: 'Cakes',
    categories: ['Special Cakes', 'Cakes'],
    description:
      'Pure veg soft sponge cake layered with velvety whipped cream and sweet strawberry fruit compote.',
    zomatoPriceInr: 360,
    portion: '500g / 1kg · Customizable',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/620/c651396c4fd46a1ef9e3ca73eb23a620.jpeg',
    fallbackEmoji: '🍓',
  },
  {
    id: 'black-forest-cake',
    name: 'Black Forest Cake',
    category: 'Cakes',
    categories: ['Special Cakes', 'Cakes'],
    description:
      'Classic rich chocolate sponge layered with snowy whipped cream, dark chocolate shavings, and sweet cherries.',
    zomatoPriceInr: 360,
    portion: '500g / 1kg · Customizable',
    bestseller: true,
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/d94/758d405c3c14c4dbae5fbd3b7946bd94.jpeg',
    fallbackEmoji: '🎂',
  },
  {
    id: 'butterscotch-caramel-cake',
    name: 'Butterscotch Caramel Cake',
    category: 'Cakes',
    categories: ['Special Cakes', 'Cakes'],
    description:
      'Moist vanilla sponge finished with golden caramel glaze, whipped cream swirls, and crunchy praline butterscotch.',
    zomatoPriceInr: 430,
    portion: '500g / 1kg · Customizable',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/3ae/c5bbb4e9d50d93358358ed86a4c4b3ae.jpeg',
    fallbackEmoji: '🍮',
  },
  {
    id: 'chocolate-truffle-cake',
    name: 'Chocolate Truffle Cake',
    category: 'Cakes',
    categories: ['Special Cakes', 'Cakes'],
    description:
      'Tempting chocolate taste of truffle layers filled inside moist chocolate sponge and finished with silky ganache.',
    zomatoPriceInr: 500,
    portion: '500g / 1kg · Customizable',
    bestseller: true,
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/223/8e04cdfdba8108e9c6fa3d8da2e26223.jpeg',
    fallbackEmoji: '🍫',
  },
  {
    id: 'choco-chip-cake',
    name: 'Choco chip Cake',
    category: 'Cakes',
    categories: ['Special Cakes', 'Cakes'],
    description:
      'Decadent cake studded with chocolate chips, covered in creamy frosting and generously topped with cocoa crunch.',
    zomatoPriceInr: 430,
    portion: '500g / 1kg · Customizable',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/17c/f4c1f9561c56faaf6d1a4f90c5b3a17c.jpeg',
    fallbackEmoji: '🎂',
  },
  {
    id: 'kitkat-cake',
    name: 'KitKat Cake',
    category: 'Cakes',
    categories: ['Special Cakes', 'Cakes'],
    description:
      'Rich chocolate celebration cake wrapped with crisp KitKat fingers and crowned with creamy truffle swirls.',
    zomatoPriceInr: 750,
    portion: '500g / 1kg · Customizable',
    bestseller: true,
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/ed5/64a042e32f594423a9b4cabbb2c95ed5.png',
    fallbackEmoji: '🍫',
  },
  {
    id: 'red-velvet-heart-cake',
    name: 'Red Velvet Heart Cake',
    category: 'Cakes',
    categories: ['Special Cakes', 'Cakes'],
    description:
      'Rich, heart-shaped red velvet cake with creamy frosting and flavorful fruit filling inside.',
    zomatoPriceInr: 500,
    portion: '500g / 1kg · Customizable',
    bestseller: true,
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/5f4/95a7d105b9b4dfba1033671da643d5f4.jpg',
    fallbackEmoji: '❤️',
  },
  {
    id: 'pineapple-classic-cake',
    name: 'Pineapple Classic Cake',
    category: 'Cakes',
    description:
      'Creamed sponge cake topped with rich creamy vanilla frosting along with juicy pineapple bits.',
    zomatoPriceInr: 300,
    portion: '500g / 1kg · Customizable',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/dfc/d9a4ace7230894d7aa42575009602dfc.jpeg',
    fallbackEmoji: '🍍',
  },
  {
    id: 'butterscotch-cake',
    name: 'Butterscotch Cake',
    category: 'Cakes',
    description:
      'Veg preparation. Rich layered sponge finished with creamy butterscotch frosting and crunchy caramel topping.',
    zomatoPriceInr: 360,
    portion: '500g / 1kg · Customizable',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/806/25f0a42b664e6b3d3a73f5cd37617806.jpeg',
    fallbackEmoji: '🎂',
  },
  {
    id: 'white-forest-cake',
    name: 'White Forest Cake',
    category: 'Cakes',
    description:
      'Veg preparation. Soft vanilla sponge layered with light whipped cream, white chocolate flakes, and red cherries.',
    zomatoPriceInr: 430,
    portion: '500g / 1kg · Customizable',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/f0e/4903cb58bd51057860dc9bc1edc0df0e.jpeg',
    fallbackEmoji: '🎂',
  },
  {
    id: 'chocolate-gems-cake',
    name: 'Chocolate Gems Cake',
    category: 'Cakes',
    description:
      'Veg preparation (Serves 5–6). Moist chocolate sponge frosted smoothly and topped with colourful chocolate gems.',
    zomatoPriceInr: 480,
    portion: '500g / 1kg · Serves 5–6',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/078/bc5a0a861db2754af8ff4da7b7819078.jpeg',
    fallbackEmoji: '🎂',
  },
  {
    id: 'choco-vanila-cake',
    name: 'Choco Vanila Cake',
    category: 'Cakes',
    description:
      'The perfect blend of delicious chocolate and irresistible vanilla flavours layered with smooth white cream.',
    zomatoPriceInr: 430,
    portion: '500g / 1kg · Customizable',
    tag: 'New',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/703/2725b11fc93d8712728b202354771703.jpeg',
    fallbackEmoji: '🎂',
  },
  {
    id: 'fresh-fruit-cake-500g',
    name: 'Fresh Fruit Cake (500 g)',
    category: 'Cakes',
    description:
      'Layered with velvety vanilla cream and generously adorned with assorted chilled fresh seasonal fruits.',
    zomatoPriceInr: 500,
    portion: '500g / 1kg · Customizable',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/7c2/dbeca841b45f64362c2179fb409387c2.jpeg',
    fallbackEmoji: '🍓',
  },
  {
    id: 'chocolate-mud-cake-500g',
    name: 'Chocolate Mud Cake (500 g)',
    category: 'Cakes',
    description:
      'Dense, rich pure veg chocolate mud cake finished with velvety dark cocoa frosting.',
    zomatoPriceInr: 480,
    portion: '500g / 1kg · Customizable',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/8dd/61b35e2af6a88f9661f30bf200a158dd.jpeg',
    fallbackEmoji: '🍫',
  },
  {
    id: 'blueberry-cake',
    name: 'Blueberry Cake',
    category: 'Cakes',
    description:
      'A delicious blend of light whipped cream and tangy-sweet blueberry fruit filling across moist vanilla sponge.',
    zomatoPriceInr: 400,
    portion: '500g / 1kg · Customizable',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/3c3/bdd24e7bc03f37549bfde59757e9a3c3.jpeg',
    fallbackEmoji: '🫐',
  },
  {
    id: 'chocolate-fudge-cake-500g',
    name: 'Chocolate Fudge Cake (500 g)',
    category: 'Cakes',
    description:
      'Soft chocolate cake layered with smooth homemade fudge icing for deep cocoa richness in every slice.',
    zomatoPriceInr: 500,
    portion: '500g / 1kg · Customizable',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/d84/704a56d175c528c69f2c18fa757d7d84.jpeg',
    fallbackEmoji: '🍫',
  },
  {
    id: 'chocolate-cashew-nut-cake',
    name: 'Chocolate Cashew Nut Cake',
    category: 'Cakes',
    description:
      'Loaded with roasted cashew nuts—a rich blend of crunchy cashews and creamy dark chocolate frosting.',
    zomatoPriceInr: 680,
    portion: '500g / 1kg · Customizable',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/aca/8a8c801a3dcbc871808ea1aa9ff79aca.jpeg',
    fallbackEmoji: '🎂',
  },
  {
    id: 'chocolate-oreo-cake-500g',
    name: 'Chocolate Oreo Cake (500 g)',
    category: 'Cakes',
    description:
      'Crushed chocolate sandwich cookies blended into smooth cream icing over moist dark chocolate sponge.',
    zomatoPriceInr: 500,
    portion: '500g / 1kg · Customizable',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/b6e/0c7f162b68bb7ee14aaa01175df8eb6e.jpeg',
    fallbackEmoji: '🍪',
  },
  {
    id: 'mixed-fruit-jelly-cake-500g',
    name: 'Mixed Fruit Jelly Cake (500 g)',
    category: 'Cakes',
    description:
      'Velvety smooth vanilla-infused cream sponge topped with glossy colourful mixed fruit jelly.',
    zomatoPriceInr: 430,
    portion: '500g / 1kg · Customizable',
    isCustomizableCake: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/02f/75b0939c64149e9be297aaa73444b02f.jpeg',
    fallbackEmoji: '🍓',
  },

  // --- Today's Exclusive Dishes (1) & Combo's (5) ---
  {
    id: 'pastries-combo',
    name: 'Pastries Combo',
    category: "Combo's",
    categories: ["Today's Exclusive Dishes", "Combo's"],
    description:
      'Assorted box of 4 classic bakery pastries: Pineapple + Butterscotch + Tutti Fruity + Black Forest.',
    zomatoPriceInr: 140,
    portion: '4 pastries combo',
    bestseller: true,
    image: LOCAL_DISH_PHOTOS.assortedPastries,
    fallbackEmoji: '🍰',
  },
  {
    id: 'cheesy-bites-combo',
    name: 'Cheesy Bites Combo',
    category: "Combo's",
    description:
      'Pizza Sandwich + Cheese Garlic Toast + chilled Pepsi (200 ml).',
    zomatoPriceInr: 145,
    portion: 'Combo meal + Pepsi 200ml',
    image:
      'https://b.zmtcdn.com/data/dish_photos/6ee/e2b66b0d015b529e66e4fa99194f96ee.jpeg',
    fallbackEmoji: '🥪',
  },
  {
    id: 'pizza-and-pepsi-combo',
    name: 'Pizza and Pepsi Combo',
    category: "Combo's",
    description:
      'Paneer Tikka Pizza (8 inch) + Pepsi (750 ml). Made with FSSAI approved pizza topping.',
    zomatoPriceInr: 230,
    portion: '8-inch pizza + Pepsi 750ml',
    bestseller: true,
    image: LOCAL_DISH_PHOTOS.veggiePizza,
    fallbackEmoji: '🍕',
  },
  {
    id: 'sandwich-n-beverage-treat',
    name: "Sandwich 'N' Beverage Treat",
    category: "Combo's",
    description:
      'Pizza Sandwich + Paneer Tikka Grilled Sandwich + chilled Pepsi (200 ml).',
    zomatoPriceInr: 180,
    portion: '2 sandwiches + Pepsi 200ml',
    tag: 'New',
    image:
      'https://b.zmtcdn.com/data/dish_photos/b58/78a2c29837aa78c7463f52fc585b7b58.jpg',
    fallbackEmoji: '🥪',
  },
  {
    id: 'sweet-and-spicy-combo',
    name: 'Sweet and Spicy Combo',
    category: "Combo's",
    description:
      'Chilli Paneer Hot Dog + Chocolate Truffle Pastry + chilled Pepsi (200 ml).',
    zomatoPriceInr: 160,
    portion: 'Hot dog + pastry + Pepsi 200ml',
    image:
      'https://b.zmtcdn.com/data/dish_photos/77e/27ef8ae6e0f8b859edca466d47e2877e.jpeg',
    fallbackEmoji: '🌭',
  },

  // --- Bread (1) ---
  {
    id: 'veggie-paneer-stuffed-kulcha',
    name: 'Veggie Paneer Stuffed Kulcha',
    category: 'Bread',
    description:
      'Soft baked kulcha bread generously stuffed with spiced paneer and finely chopped fresh vegetables.',
    zomatoPriceInr: 55,
    portion: '1 stuffed kulcha',
    image: LOCAL_DISH_PHOTOS.puffPatties,
    fallbackEmoji: '🫓',
  },

  // --- Burgers and Sandwiches (9) ---
  {
    id: 'aloo-tikki-grilled-burger',
    name: 'Aloo Tikki Grilled Burger',
    category: 'Burgers and Sandwiches',
    description:
      "Breakfast Special — Chef's Special. Kream's all-time favourite crispy aloo tikki grilled burger.",
    zomatoPriceInr: 50,
    portion: '1 grilled burger',
    bestseller: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/56b/c855fdd3d89cffa638eec408d60b856b.jpeg',
    fallbackEmoji: '🍔',
  },
  {
    id: 'pizza-burger',
    name: 'Pizza Burger',
    category: 'Burgers and Sandwiches',
    description:
      'Breakfast Special — Crispy patty layered with tangy pizza sauce, veggies, and FSSAI approved pizza topping.',
    zomatoPriceInr: 60,
    portion: '1 burger · Served hot',
    bestseller: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/eed/4d43274b2ba72cef682a6dd2e94bfeed.jpg',
    fallbackEmoji: '🍔',
  },
  {
    id: 'paneer-burger',
    name: 'Paneer Burger',
    category: 'Burgers and Sandwiches',
    description:
      'Breakfast special veg patty, soft paneer slice, fresh tomato, and onion stuffed with rich creamy dressing.',
    zomatoPriceInr: 70,
    portion: '1 burger',
    image:
      'https://b.zmtcdn.com/data/dish_photos/5fd/24eb30d9368cb699c11a369376c3a5fd.jpg',
    fallbackEmoji: '🍔',
  },
  {
    id: 'kreams-special-cheese-grilled-burger',
    name: "Kream's Special - Cheese Grilled Burger",
    category: 'Burgers and Sandwiches',
    description:
      "Breakfast Special — Chef's Special. Cheese lovers, try our extra cheesy golden-grilled bakery burger.",
    zomatoPriceInr: 70,
    portion: '1 extra-cheese burger',
    bestseller: true,
    image: LOCAL_DISH_PHOTOS.veggieBurger,
    fallbackEmoji: '🍔',
  },
  {
    id: 'coleslaw-sandwich',
    name: 'Coleslaw Sandwich',
    category: 'Burgers and Sandwiches',
    description:
      'Soft white bakery bread filled with finely shredded crunchy garden veggies and smooth seasoned mayo.',
    zomatoPriceInr: 30,
    portion: '1 cold sandwich',
    image:
      'https://b.zmtcdn.com/data/dish_photos/d14/d77ae7802862c161df78c612d84c5d14.jpeg',
    fallbackEmoji: '🥪',
  },
  {
    id: 'veg-n-cheese-grilled-sandwich',
    name: 'Veg N Cheese Grilled Sandwich',
    category: 'Burgers and Sandwiches',
    description:
      'Breakfast Special — Chopped tomatoes, onions, capsicum, and melted FSSAI approved pizza topping grilled crisp.',
    zomatoPriceInr: 60,
    portion: '2 grilled halves',
    image:
      'https://b.zmtcdn.com/data/dish_photos/102/8521c859f65e9e1c1572b9aaf79e5102.png',
    fallbackEmoji: '🥪',
  },
  {
    id: 'tricolour-sandwich',
    name: 'Tricolour Sandwich',
    category: 'Burgers and Sandwiches',
    description:
      'Veg preparation. Triple-layer sandwich packed with shredded veggies, soft paneer, mayonnaise, and fresh mint chutney.',
    zomatoPriceInr: 80,
    portion: '3-layer club sandwich',
    image:
      'https://b.zmtcdn.com/data/dish_photos/744/1447ff7e3bb0d978a0ad1cad5908b744.jpg',
    fallbackEmoji: '🥪',
  },
  {
    id: 'pizza-sandwich',
    name: 'Pizza Sandwich',
    category: 'Burgers and Sandwiches',
    description:
      'Toasted sandwich loaded with mix veg (onion, capsicum) and melty FSSAI approved pizza topping.',
    zomatoPriceInr: 70,
    portion: '2 grilled halves',
    image:
      'https://b.zmtcdn.com/data/dish_photos/6ee/e2b66b0d015b529e66e4fa99194f96ee.jpeg',
    fallbackEmoji: '🥪',
  },
  {
    id: 'paneer-tikka-grill-sandwich',
    name: 'Paneer Tikka Grill Sandwich',
    category: 'Burgers and Sandwiches',
    description:
      'Spiced paneer and crunchy veggies tossed in smoky tandoori sauce with FSSAI approved pizza topping.',
    zomatoPriceInr: 80,
    portion: '2 grilled halves',
    bestseller: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/b58/78a2c29837aa78c7463f52fc585b7b58.jpg',
    fallbackEmoji: '🥪',
  },

  // --- Pizza (6) ---
  {
    id: 'classic-margherita-pizza',
    name: 'Classic Margherita Pizza',
    category: 'Pizza',
    description:
      "Plain cheese pizza with Italian seasoning (ideal for kids who don't enjoy veggies). FSSAI approved pizza topping.",
    zomatoPriceInr: 60,
    portion: 'Bakery personal pizza',
    image: LOCAL_DISH_PHOTOS.veggiePizza,
    fallbackEmoji: '🍕',
  },
  {
    id: 'mix-veg-pizza',
    name: 'Mix Veg Pizza',
    category: 'Pizza',
    description:
      'Freshly baked crust topped with diced onion, green capsicum, juicy tomato, and FSSAI approved pizza topping.',
    zomatoPriceInr: 80,
    portion: 'Bakery personal pizza',
    image: LOCAL_DISH_PHOTOS.veggiePizza,
    fallbackEmoji: '🍕',
  },
  {
    id: 'corn-pizza',
    name: 'Corn Pizza',
    category: 'Pizza',
    description:
      'Golden sweet corn kernels layered over seasoned sauce and melty FSSAI approved pizza topping.',
    zomatoPriceInr: 85,
    portion: 'Bakery personal pizza',
    image: LOCAL_DISH_PHOTOS.veggiePizza,
    fallbackEmoji: '🍕',
  },
  {
    id: 'paneer-tikka-pizza',
    name: 'Paneer Tikka Pizza',
    category: 'Pizza',
    description:
      'Spiced paneer cubes, crisp veggies, and generous FSSAI approved pizza topping baked golden.',
    zomatoPriceInr: 100,
    portion: 'Bakery personal pizza',
    bestseller: true,
    image: LOCAL_DISH_PHOTOS.veggiePizza,
    fallbackEmoji: '🍕',
  },
  {
    id: 'mushroom-pizza',
    name: 'Mushroom Pizza',
    category: 'Pizza',
    description:
      'Sliced button mushrooms, fresh crunchy veggies, and FSSAI approved pizza topping on a soft baked base.',
    zomatoPriceInr: 100,
    portion: 'Bakery personal pizza',
    image: LOCAL_DISH_PHOTOS.veggiePizza,
    fallbackEmoji: '🍕',
  },
  {
    id: 'special-veggie-deluxe-pizza',
    name: 'Special Veggie Deluxe Pizza',
    category: 'Pizza',
    description:
      'Loaded with paneer, sweet corn, mushroom, jalapeno, black olives, and FSSAI approved pizza topping.',
    zomatoPriceInr: 110,
    portion: 'Loaded bakery pizza',
    bestseller: true,
    image: LOCAL_DISH_PHOTOS.veggiePizza,
    fallbackEmoji: '🍕',
  },

  // --- Snacks (6) ---
  {
    id: 'paneer-patties',
    name: 'Paneer Patties',
    category: 'Snacks',
    description:
      'Must Try — Flaky golden-baked puff pastry stuffed with spiced cottage cheese masala.',
    zomatoPriceInr: 40,
    portion: '1 hot puff patty',
    bestseller: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/51b/4c5a40f2e1e5c9e8c5d6d1e0acc5a51b.jpeg',
    fallbackEmoji: '🥐',
  },
  {
    id: 'stuffed-paneer-patty',
    name: 'Stuffed Paneer Patty',
    category: 'Snacks',
    description:
      'Spicy & loaded puff patty stuffed generously with tangy mayo, spiced paneer, and crunchy fresh veggies.',
    zomatoPriceInr: 60,
    portion: '1 loaded puff patty',
    tag: 'Spicy · New',
    image: LOCAL_DISH_PHOTOS.puffPatties,
    fallbackEmoji: '🥐',
  },
  {
    id: 'veg-aloo-tikki-hot-dog',
    name: 'Veg Aloo Tikki Hot Dog',
    category: 'Snacks',
    description:
      'Soft bakery hot dog roll filled with crispy spiced aloo tikki, fresh veggies, and tangy sauces.',
    zomatoPriceInr: 60,
    portion: '1 hot dog roll',
    image:
      'https://b.zmtcdn.com/data/dish_photos/9cf/2407dfb2452fa46b9e65825b0f5619cf.jpg',
    fallbackEmoji: '🌭',
  },
  {
    id: 'veg-and-cheese-hot-dog',
    name: 'Veg and Cheese Hot Dog',
    category: 'Snacks',
    description:
      'Baked hot dog bun loaded with fresh tomato, capsicum, and melted FSSAI approved pizza topping.',
    zomatoPriceInr: 60,
    portion: '1 cheesy hot dog',
    image:
      'https://b.zmtcdn.com/data/dish_photos/9cf/2407dfb2452fa46b9e65825b0f5619cf.jpg',
    fallbackEmoji: '🌭',
  },
  {
    id: 'chilly-paneer-hot-dog',
    name: 'Chilly Paneer Hot Dog',
    category: 'Snacks',
    description:
      'Soft bakery roll generously filled with Indo-Chinese spiced chilly paneer and crunchy veggies.',
    zomatoPriceInr: 70,
    portion: '1 hot dog roll',
    image:
      'https://b.zmtcdn.com/data/dish_photos/9cf/2407dfb2452fa46b9e65825b0f5619cf.jpg',
    fallbackEmoji: '🌭',
  },
  {
    id: 'garlic-bread-toast',
    name: 'Garlic Bread Toast',
    category: 'Snacks',
    description:
      'Crisp oven-toasted bakery bread brushed with aromatic garlic herb butter.',
    zomatoPriceInr: 45,
    portion: 'Toasted portion',
    image: LOCAL_DISH_PHOTOS.grilledSandwich,
    fallbackEmoji: '🥖',
  },

  // --- Pastries (12) ---
  {
    id: 'pineapple-pastry',
    name: 'Pineapple Pastry',
    category: 'Pastries',
    description:
      'Light eggless vanilla sponge slice layered with whipped cream and sweet juicy pineapple bits.',
    zomatoPriceInr: 30,
    portion: '1 pastry slice',
    image:
      'https://b.zmtcdn.com/data/dish_photos/fec/0312c72aae32094564d54729e5181fec.jpeg',
    fallbackEmoji: '🍰',
  },
  {
    id: 'black-forest-pastry',
    name: 'Black Forest Pastry',
    category: 'Pastries',
    description:
      'Moist cocoa pastry slice layered with whipped cream, dark chocolate flakes, and a sweet red cherry.',
    zomatoPriceInr: 36,
    portion: '1 pastry slice',
    image:
      'https://b.zmtcdn.com/data/dish_photos/691/40673119c3a181623a939b9948503691.jpeg',
    fallbackEmoji: '🍰',
  },
  {
    id: 'butterscotch-pastry',
    name: 'Butterscotch Pastry',
    category: 'Pastries',
    description:
      'Soft sponge frosted with rich butterscotch cream and sprinkled with golden caramel praline crunch.',
    zomatoPriceInr: 36,
    portion: '1 pastry slice',
    image:
      'https://b.zmtcdn.com/data/dish_photos/c97/a6109463c1d0e7871fed4ce3fc74bc97.jpeg',
    fallbackEmoji: '🍰',
  },
  {
    id: 'strawberry-pastry',
    name: 'Strawberry Pastry',
    category: 'Pastries',
    description:
      'Fluffy cream pastry finished with bright strawberry fruit glaze and smooth whipped cream.',
    zomatoPriceInr: 50,
    portion: '1 pastry slice',
    image:
      'https://b.zmtcdn.com/data/dish_photos/8ca/7d348b17e2851b7544da712942f678ca.jpeg',
    fallbackEmoji: '🍓',
  },
  {
    id: 'mango-pastry',
    name: 'Mango Pastry',
    category: 'Pastries',
    description:
      'Soft vanilla cream pastry layered with sweet golden mango glaze and velvety frosting.',
    zomatoPriceInr: 50,
    portion: '1 pastry slice',
    image:
      'https://b.zmtcdn.com/data/dish_photos/5a5/e656a8c608fb33a719f830a1811505a5.jpeg',
    fallbackEmoji: '🥭',
  },
  {
    id: 'tutti-fruity-pastry',
    name: 'Tutti Fruity Pastry',
    category: 'Pastries',
    description:
      'Nostalgic Indian bakery pastry studded with sweet colourful tutti fruity bits and creamy icing.',
    zomatoPriceInr: 50,
    portion: '1 pastry slice',
    image:
      'https://b.zmtcdn.com/data/dish_photos/45f/d636b7e2646decbfee5d1d841a38345f.jpeg',
    fallbackEmoji: '🍰',
  },
  {
    id: 'chocolate-gems-pastry',
    name: 'Chocolate Gems Pastry',
    category: 'Pastries',
    description:
      'Rich chocolate cream pastry slice topped with crunchy colourful chocolate gems.',
    zomatoPriceInr: 65,
    portion: '1 pastry slice',
    image:
      'https://b.zmtcdn.com/data/dish_photos/796/f90b543dc504fb029bda983fde926796.jpeg',
    fallbackEmoji: '🍫',
  },
  {
    id: 'chocolate-crunch-pastry',
    name: 'Chocolate Crunch Pastry',
    category: 'Pastries',
    categories: ['Special Cakes', 'Pastries'],
    description:
      'Layered dark chocolate pastry finished with crispy chocolate crunch pearls and smooth cocoa glaze.',
    zomatoPriceInr: 65,
    portion: '1 pastry slice',
    bestseller: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/6e5/4d87411bba2a2fa43971d69fc6f366e5.jpg',
    fallbackEmoji: '🍰',
  },
  {
    id: 'chocolate-truffle-pastry',
    name: 'Chocolate Truffle Pastry',
    category: 'Pastries',
    description:
      'Decadent moist chocolate sponge layered generously with rich silky dark chocolate truffle ganache.',
    zomatoPriceInr: 65,
    portion: '1 pastry slice',
    bestseller: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/77e/27ef8ae6e0f8b859edca466d47e2877e.jpeg',
    fallbackEmoji: '🍫',
  },
  {
    id: 'red-velvet-pastry',
    name: 'Red Velvet Pastry',
    category: 'Pastries',
    description:
      'Velvety crimson cocoa sponge slice finished with smooth cream frosting and fine red velvet crumbs.',
    zomatoPriceInr: 65,
    portion: '1 pastry slice',
    image:
      'https://b.zmtcdn.com/data/dish_photos/395/124f6e0b69403865d95bd1b2dce81395.jpeg',
    fallbackEmoji: '🍰',
  },
  {
    id: 'jam-roll-pastry',
    name: 'Jam Roll Pastry',
    category: 'Pastries',
    description:
      'Soft Swiss-rolled vanilla sponge swirled with sweet mixed fruit jam and dusted lightly with sugar.',
    zomatoPriceInr: 50,
    portion: '1 rolled slice',
    image:
      'https://b.zmtcdn.com/data/dish_photos/b1c/d8e5a17b15a98dddd714d517ce1b2b1c.jpeg',
    fallbackEmoji: '🍥',
  },
  {
    id: 'fresh-fruit-pastry',
    name: 'Fresh Fruit Pastry',
    category: 'Pastries',
    description:
      'Light whipped cream pastry slice crowned with chilled assorted seasonal fresh fruits.',
    zomatoPriceInr: 65,
    portion: '1 pastry slice',
    image:
      'https://b.zmtcdn.com/data/dish_photos/d1c/4373c783b20c3a6df45b9b81099d2d1c.jpeg',
    fallbackEmoji: '🍰',
  },

  // --- Desserts (5) ---
  {
    id: 'choco-lava',
    name: 'Choco Lava',
    category: 'Desserts',
    description:
      'Warm dark chocolate sponge cup with an indulgent flowing molten chocolate ganache centre.',
    zomatoPriceInr: 70,
    portion: '1 warm molten cake',
    bestseller: true,
    image: LOCAL_DISH_PHOTOS.chocoLava,
    fallbackEmoji: '🌋',
  },
  {
    id: 'chocolate-brownie-slice',
    name: 'Chocolate Brownie Slice',
    category: 'Desserts',
    description:
      'Fudgy, rich eggless dark chocolate brownie baked with a crinkly cocoa top.',
    zomatoPriceInr: 50,
    portion: '1 brownie slice',
    image: LOCAL_DISH_PHOTOS.brownieMousse,
    fallbackEmoji: '🍫',
  },
  {
    id: 'brownie-with-chocolate-sauce',
    name: 'Brownie with Chocolate Sauce',
    category: 'Desserts',
    description:
      'Warm fudgy chocolate brownie slice drenched in glossy hot dark chocolate sauce.',
    zomatoPriceInr: 75,
    portion: '1 brownie + warm sauce',
    bestseller: true,
    image:
      'https://b.zmtcdn.com/data/dish_photos/bba/73ca3094af7ced22335f5734911c0bba.jpeg',
    fallbackEmoji: '🍫',
  },
  {
    id: 'chocolate-mousse',
    name: 'Chocolate Mousse',
    category: 'Desserts',
    description:
      'Light, airy chilled Belgian-style chocolate mousse cup topped with cocoa shavings.',
    zomatoPriceInr: 60,
    portion: '1 chilled dessert cup',
    image:
      'https://b.zmtcdn.com/data/dish_photos/997/2e97497e452a1216c48441292fec3997.jpeg',
    fallbackEmoji: '🍮',
  },
  {
    id: 'fruit-pudding',
    name: 'Fruit Pudding',
    category: 'Desserts',
    description:
      'Creamy chilled vanilla custard pudding layered with soft sponge and sweet assorted fruit pieces.',
    zomatoPriceInr: 60,
    portion: '1 chilled dessert cup',
    image:
      'https://b.zmtcdn.com/data/dish_photos/c4a/31a72eb820a7ec800b13e713810e2c4a.jpeg',
    fallbackEmoji: '🍮',
  },
];

export const BAKERY_MENU_ITEMS: MenuItem[] = RAW_ZOMATO_ITEMS.map(createMenuItem);
