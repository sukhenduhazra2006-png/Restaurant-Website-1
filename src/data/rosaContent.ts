export interface DishItem {
  id: string;
  category: MenuCategoryId;
  name: string;
  description: string;
  price: string;
  dietary?: string;
}

export type MenuCategoryId =
  | 'small-plates'
  | 'seasonal-plates'
  | 'bakery-sweets'
  | 'roastery-infusions';

export interface MenuCategory {
  id: MenuCategoryId;
  label: string;
}

export interface PantryProduct {
  id: string;
  name: string;
  origin: string;
  weight: string;
  price: number;
  notes: string;
}

export type LanguageCode = 'EN' | 'BN' | 'FR';

export interface LocalizedStrings {
  code: LanguageCode;
  label: string;
  heroScript: string;
  heroHeadline: string;
  heroSubtitle: string;
  navMenu: string;
  navReservations: string;
  navFeatures: string;
  navStore: string;
  storyScript: string;
  storyTitle: string;
  storyCta: string;
  blendScript: string;
  blendTitle: string;
  culinaryScript: string;
  culinaryTitle: string;
  culinaryCta: string;
  menuScript: string;
  menuTitle: string;
  menuCta: string;
}

export const ROSA_IMAGES = {
  hero: 'https://images.pexels.com/photos/35420091/pexels-photo-35420091.jpeg?cs=srgb&dl=pexels-szymon-shields-1503561-35420091.jpg&fm=jpg',
  storyPair: [
    {
      src: 'https://images.pexels.com/photos/34723813/pexels-photo-34723813/free-photo-of-elegant-dining-setting-in-dimly-lit-restaurant.jpeg?auto=compress&w=1260&h=750&dpr=1',
      alt: 'Candlelit evening table setting inside rosa Kolkata with linen and glassware',
    },
    {
      src: 'https://images.pexels.com/photos/37968303/pexels-photo-37968303/free-photo-of-elegant-fine-dining-table-setting-at-night.jpeg?auto=compress&w=1260&h=750&dpr=1',
      alt: 'Intimate night dining table with warm ambient glow and ceramic tableware',
    },
  ],
  blendBanner: '/src/assets/images/chocolate_crinkle_cookies_1797941053928.jpg',
  culinaryPair: [
    {
      src: 'https://images.pexels.com/photos/28059306/pexels-photo-28059306.jpeg?cs=srgb&dl=pexels-jonathanborba-28059306.jpg&fm=jpg',
      alt: 'Moody fine-dining table arrangement prepared for evening dinner service',
    },
    {
      src: 'https://images.pexels.com/photos/4282471/pexels-photo-4282471.jpeg',
      alt: 'Rustic coffee and whole spice table from the rosa Kolkata roastery',
    },
  ],
  pantryBanner:
    'https://images.pexels.com/photos/30826793/pexels-photo-30826793/free-photo-of-rustic-artisan-baguettes-at-bakery.jpeg',
  menuGrid: [
    {
      id: 'bruschetta',
      title: 'Charred Sourdough Bruschetta',
      subtitle: 'Heirloom tomatoes & sweet basil',
      src: 'https://www.cookandkeeper.com/cdn/shop/files/Cook_Keeper_-_Bruschetta_al_Pomodoro_detail.jpg?v=1792654812&width=1200',
      alt: 'Charred sourdough bruschetta topped with ripe heirloom tomatoes and basil',
    },
    {
      id: 'fig-salad',
      title: 'Seasonal Fig & Herb Salad',
      subtitle: 'Whipped ricotta, walnuts & wild honey',
      src: 'https://images.ctfassets.net/trvmqu12jq2l/7cv4rDdKiUaRAqGkMlSQlG/a7bcd68a7326abd04cdb640267716ddf/contrast.jpg?q=60&w=480&fm=webp',
      alt: 'Seasonal fig and garden herb salad plated on dark stoneware',
    },
    {
      id: 'fire-roasted',
      title: 'Fire-Roasted Small Plates',
      subtitle: 'Black garlic & char-kissed vegetables',
      src: 'https://i0.wp.com/digital-photography-school.com/wp-content/uploads/2024/03/dark-food-photography-100.jpg?fit=1500%2C1000&ssl=1',
      alt: 'Fire-roasted seasonal small plates served in moody low lighting',
    },
    {
      id: 'sourdough',
      title: 'House Artisan Sourdough',
      subtitle: 'Naturally leavened daily country loaf',
      src: 'https://images.pexels.com/photos/33534834/pexels-photo-33534834/free-photo-of-rustic-sourdough-bread-on-wooden-board.jpeg?auto=compress&w=1260&h=750&dpr=1',
      alt: 'Freshly baked rustic artisan sourdough loaf resting on a wooden board',
    },
  ],
} as const;

export const MENU_CATEGORIES: MenuCategory[] = [
  { id: 'small-plates', label: 'Small Plates & Starters' },
  { id: 'seasonal-plates', label: 'Seasonal Plates' },
  { id: 'bakery-sweets', label: 'Artisan Bakery & Sweets' },
  { id: 'roastery-infusions', label: 'Roastery & Infusions' },
];

export const MENU_ITEMS: DishItem[] = [
  {
    id: 'sp-1',
    category: 'small-plates',
    name: 'Charred Sourdough Bruschetta',
    description: 'Heirloom tomatoes, sweet basil, cold-pressed olive oil, flaky sea salt.',
    price: '₹340',
    dietary: 'Plant-Forward',
  },
  {
    id: 'sp-2',
    category: 'small-plates',
    name: 'Whipped Ricotta',
    description: 'Roasted black figs, toasted walnuts, Sundarbans wildflower honey, crisp sourdough.',
    price: '₹420',
    dietary: 'Vegetarian',
  },
  {
    id: 'sp-3',
    category: 'small-plates',
    name: 'Spiced Crispy Lotus Stem',
    description: 'Tamarind chili-lime glaze, toasted sesame, crushed kaffir lime leaf.',
    price: '₹290',
    dietary: 'Plant-Forward',
  },
  {
    id: 'mp-1',
    category: 'seasonal-plates',
    name: 'Slow-Roasted Root Vegetables',
    description: 'Fermented black garlic emulsion, charred shallots, rosemary ash.',
    price: '₹480',
    dietary: 'Plant-Forward',
  },
  {
    id: 'mp-2',
    category: 'seasonal-plates',
    name: 'Herb-Crusted Seared Fish',
    description: 'Line-caught Andaman snapper, aromatic lemongrass velouté, baby fennel.',
    price: '₹780',
    dietary: 'Signature',
  },
  {
    id: 'mp-3',
    category: 'seasonal-plates',
    name: 'Handmade Flat Noodles',
    description: 'Charred spring scallions, toasted white sesame, aged soy brown butter.',
    price: '₹510',
    dietary: 'House Favorite',
  },
  {
    id: 'ab-1',
    category: 'bakery-sweets',
    name: 'Daily Country Sourdough Board',
    description: '36-hour naturally leavened country loaf, whipped cultured sea-salt butter.',
    price: '₹240',
    dietary: 'Baked Daily',
  },
  {
    id: 'ab-2',
    category: 'bakery-sweets',
    name: 'Dark Chocolate Crinkle Cookies',
    description: '70% single-origin Indian cacao, dusted confectioners sugar, flaky sea salt.',
    price: '₹240',
    dietary: 'Roastery Pairing',
  },
  {
    id: 'ab-3',
    category: 'bakery-sweets',
    name: 'Warm Spiced Amber Tea Loaf',
    description: 'Steeped oolong crumb, cardamom butter glaze, candied ginger.',
    price: '₹280',
    dietary: 'Afternoon Bake',
  },
  {
    id: 'ri-1',
    category: 'roastery-infusions',
    name: 'Single-Origin Pour-Over Coffee',
    description: 'Washed Chikmagalur & Araku micro-lots roasted in small batches on site.',
    price: '₹220',
    dietary: 'House Roast',
  },
  {
    id: 'ri-2',
    category: 'roastery-infusions',
    name: 'Amber Oolong & Lemongrass Glass Teapot',
    description: 'High-mountain roasted oolong, fresh bruised lemongrass, warm honey aroma.',
    price: '₹260',
    dietary: 'Serves Two',
  },
  {
    id: 'ri-3',
    category: 'roastery-infusions',
    name: 'Cardamom Cold Brew Tonic',
    description: '18-hour cold extraction, crushed green cardamom pod, botanical tonic, orange peel.',
    price: '₹240',
    dietary: 'Chilled',
  },
];

export const PANTRY_PRODUCTS: PantryProduct[] = [
  {
    id: 'pantry-blend',
    name: 'Rosa House Espresso & Filter Blend',
    origin: 'Chikmagalur & Araku Highlands',
    weight: '250g Whole Bean',
    price: 680,
    notes: 'Dark chocolate, toasted hazelnut, candied orange peel',
  },
  {
    id: 'pantry-oolong',
    name: 'Darjeeling Oolong & Gondhoraj Tin',
    origin: 'Darjeeling Hills',
    weight: '80g Loose Leaf',
    price: 540,
    notes: 'Roasted stone fruit, warm honey, bright citrus stem',
  },
  {
    id: 'pantry-cookies',
    name: 'Dark Chocolate Crinkle Cookie Box',
    origin: 'Rosa Bakery Kitchen',
    weight: 'Box of 6',
    price: 490,
    notes: '70% single-origin cacao, flaky sea salt, crackled crust',
  },
  {
    id: 'pantry-butter',
    name: 'Black Garlic & Herb Cultured Butter',
    origin: 'Rosa Pantry',
    weight: '180g Glass Jar',
    price: 390,
    notes: 'Aged black garlic, thyme, sea salt for warm sourdough',
  },
];

export const TESTIMONIALS = [
  {
    id: 't1',
    quote:
      'Every small plate felt thoughtful and bright — especially the charred sourdough bruschetta and the house amber tea. Warm lighting, zero rush.',
    author: 'Ananya S.',
    role: 'Dinner Guest',
  },
  {
    id: 't2',
    quote:
      'The kind of place where you order three dishes to share and end up ordering two more. Cozy, editorial atmosphere without feeling stiff.',
    author: 'Daniel R.',
    role: 'Local Guide',
  },
  {
    id: 't3',
    quote:
      'Impeccable coffee in the afternoon and an unforgettable dinner menu after sunset. The seasonal fig salad alone is worth the visit.',
    author: 'Priya M.',
    role: 'Weekend Diner',
  },
];

export const LOCALIZED_COPY: Record<LanguageCode, LocalizedStrings> = {
  EN: {
    code: 'EN',
    label: 'English',
    heroScript: 'The true taste of',
    heroHeadline: 'KOLKATA',
    heroSubtitle: 'An experience that awakens all the senses',
    navMenu: 'Menu',
    navReservations: 'Reservations',
    navFeatures: 'Features',
    navStore: 'Online Store',
    storyScript: 'Discover',
    storyTitle: 'OUR STORY',
    storyCta: 'Learn About Us',
    blendScript: 'The perfect',
    blendTitle: 'BLEND',
    culinaryScript: 'Culinary',
    culinaryTitle: 'DELIGHTFUL',
    culinaryCta: 'Make a Reservation',
    menuScript: 'Check out',
    menuTitle: 'OUR MENUS',
    menuCta: 'View the Full Menu',
  },
  BN: {
    code: 'BN',
    label: 'বাংলা (EN/BN)',
    heroScript: 'আসল স্বাদ',
    heroHeadline: 'KOLKATA',
    heroSubtitle: 'ইন্দ্রিয় জাগানো এক অনন্য ডাইনিং অভিজ্ঞতা',
    navMenu: 'মেনু',
    navReservations: 'রিজার্ভেশন',
    navFeatures: 'বৈশিষ্ট্য',
    navStore: 'অনলাইন স্টোর',
    storyScript: 'আবিষ্কার করুন',
    storyTitle: 'OUR STORY',
    storyCta: 'আমাদের সম্পর্কে জানুন',
    blendScript: 'নিখুঁত',
    blendTitle: 'BLEND',
    culinaryScript: 'রসনাবিলাস',
    culinaryTitle: 'DELIGHTFUL',
    culinaryCta: 'টেবিল বুক করুন',
    menuScript: 'দেখে নিন',
    menuTitle: 'OUR MENUS',
    menuCta: 'সম্পূর্ণ মেনু দেখুন',
  },
  FR: {
    code: 'FR',
    label: 'Français',
    heroScript: 'Le vrai goût de',
    heroHeadline: 'KOLKATA',
    heroSubtitle: 'Une expérience qui éveille tous les sens',
    navMenu: 'Carte',
    navReservations: 'Réservations',
    navFeatures: 'Découvrir',
    navStore: 'Boutique',
    storyScript: 'Découvrez',
    storyTitle: 'OUR STORY',
    storyCta: 'En savoir plus',
    blendScript: 'Le parfait',
    blendTitle: 'BLEND',
    culinaryScript: 'Cuisine',
    culinaryTitle: 'DELIGHTFUL',
    culinaryCta: 'Réserver une table',
    menuScript: 'Parcourez',
    menuTitle: 'OUR MENUS',
    menuCta: 'Voir toute la carte',
  },
};
