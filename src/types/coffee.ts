export type DrinkBaseId = 'espresso' | 'matcha' | 'ube' | 'taro' | 'hojicha' | 'mocha';

export interface DrinkBaseConfig {
  id: DrinkBaseId;
  name: string;
  shortName: string;
  originNote: string;
  description: string;
  basePrice: number;
  isCoffee: boolean;
  /** RGB values for deep crema center, outer golden ring, and milk-blended canvas */
  cremaDeep: [number, number, number];
  cremaRim: [number, number, number];
  mixedCrema: [number, number, number];
  foamTint: [number, number, number];
  swatchHex: string;
}

export const DRINK_BASES: DrinkBaseConfig[] = [
  {
    id: 'espresso',
    name: 'House Espresso',
    shortName: 'Espresso',
    originNote: 'Washed Ethiopia & Colombia',
    description: 'Velvety double ristretto with hazelnut crema and notes of toasted almond and dark fig.',
    basePrice: 5.25,
    isCoffee: true,
    cremaDeep: [104, 62, 34],
    cremaRim: [152, 98, 56],
    mixedCrema: [176, 132, 92],
    foamTint: [252, 248, 242],
    swatchHex: '#7A4928',
  },
  {
    id: 'matcha',
    name: 'Ceremonial Matcha',
    shortName: 'Matcha',
    originNote: 'First-Harvest Uji, Kyoto',
    description: 'Stone-milled shade-grown Uji tencha whisked to a lush jade crema with sweet umami finish.',
    basePrice: 6.0,
    isCoffee: false,
    cremaDeep: [72, 106, 48],
    cremaRim: [104, 140, 68],
    mixedCrema: [148, 178, 118],
    foamTint: [250, 252, 245],
    swatchHex: '#567D3A',
  },
  {
    id: 'ube',
    name: 'Ube Velvet',
    shortName: 'Ube',
    originNote: 'Roasted Purple Yam',
    description: 'House-reduced Filipino purple yam with warm Madagascar vanilla and gentle coconut aroma.',
    basePrice: 6.25,
    isCoffee: false,
    cremaDeep: [92, 58, 126],
    cremaRim: [126, 86, 158],
    mixedCrema: [168, 134, 194],
    foamTint: [252, 248, 254],
    swatchHex: '#6F4696',
  },
  {
    id: 'taro',
    name: 'Taro Cloud',
    shortName: 'Taro',
    originNote: 'Slow-Steamed Root',
    description: 'Silky sweet taro root steeped with floral jasmine essence and light raw cane sweetness.',
    basePrice: 6.0,
    isCoffee: false,
    cremaDeep: [124, 102, 152],
    cremaRim: [154, 134, 180],
    mixedCrema: [192, 178, 210],
    foamTint: [252, 250, 254],
    swatchHex: '#8E78AA',
  },
  {
    id: 'hojicha',
    name: 'Roasted Hojicha',
    shortName: 'Hojicha',
    originNote: 'Charcoal-Roasted Bancha',
    description: 'Low-caffeine Kyoto roasted green tea leaves with cocoa-caramel warmth and smoky clarity.',
    basePrice: 5.75,
    isCoffee: false,
    cremaDeep: [118, 82, 54],
    cremaRim: [148, 108, 74],
    mixedCrema: [184, 150, 118],
    foamTint: [252, 248, 242],
    swatchHex: '#896040',
  },
  {
    id: 'mocha',
    name: 'Valrhona Mocha',
    shortName: 'Mocha',
    originNote: '70% Guanaja Dark Cacao',
    description: 'Single-origin dark chocolate ganache melted directly into fresh double espresso.',
    basePrice: 6.0,
    isCoffee: true,
    cremaDeep: [62, 36, 24],
    cremaRim: [98, 60, 42],
    mixedCrema: [134, 92, 68],
    foamTint: [252, 247, 242],
    swatchHex: '#4A2B1D',
  },
];

export type PourToolId =
  | 'pitcher'
  | 'etch_pen'
  | 'foam_spoon'
  | 'choc_sauce'
  | 'caramel_sauce'
  | 'stencil';

export type StencilPatternId =
  | 'snowflake'
  | 'pine_tree'
  | 'crescent'
  | 'heart_wreath'
  | 'starburst'
  | 'leaf_crown';

export type DustPowderId = 'cocoa' | 'cinnamon' | 'matcha' | 'beetroot';

export interface DustPowderConfig {
  id: DustPowderId;
  name: string;
  rgb: [number, number, number];
  swatchHex: string;
}

export const DUST_POWDERS: DustPowderConfig[] = [
  { id: 'cocoa', name: 'Dutch Cocoa', rgb: [64, 38, 24], swatchHex: '#462819' },
  { id: 'cinnamon', name: 'Ceylon Cinnamon', rgb: [148, 86, 44], swatchHex: '#94562C' },
  { id: 'matcha', name: 'Uji Matcha', rgb: [78, 122, 46], swatchHex: '#4E7A2E' },
  { id: 'beetroot', name: 'Rose Beetroot', rgb: [164, 58, 92], swatchHex: '#A43A5C' },
];

export const STENCIL_PATTERNS: { id: StencilPatternId; name: string }[] = [
  { id: 'snowflake', name: 'Snowflake' },
  { id: 'pine_tree', name: 'Pine Tree' },
  { id: 'crescent', name: 'Crescent Moon' },
  { id: 'heart_wreath', name: 'Heart Wreath' },
  { id: 'starburst', name: 'Starburst' },
  { id: 'leaf_crown', name: 'Laurel Crown' },
];

export type GuidePatternId = 'none' | 'heart' | 'tulip' | 'rosetta' | 'swan';

export type CupStyleId = 'tulip' | 'bowl' | 'cortado';

export interface CeramicGlaze {
  id: string;
  name: string;
  outerHex: string;
  rimHighlight: string;
  shadowHex: string;
}

export const CERAMIC_GLAZES: CeramicGlaze[] = [
  { id: 'bone', name: 'Matte Bone', outerHex: '#EAE5DD', rimHighlight: '#FAF8F4', shadowHex: '#C7BFB3' },
  { id: 'espresso', name: 'Espresso Clay', outerHex: '#2E2623', rimHighlight: '#4E433E', shadowHex: '#181311' },
  { id: 'celadon', name: 'Sage Celadon', outerHex: '#8E9E8D', rimHighlight: '#B4C2B3', shadowHex: '#667565' },
  { id: 'cobalt', name: 'Kiln Cobalt', outerHex: '#2E4668', rimHighlight: '#4C6B94', shadowHex: '#1B2B42' },
  { id: 'terracotta', name: 'Raw Ochre', outerHex: '#B67252', rimHighlight: '#D49474', shadowHex: '#874D33' },
  { id: 'slate', name: 'Storm Slate', outerHex: '#525962', rimHighlight: '#767F8A', shadowHex: '#353A40' },
  { id: 'blush', name: 'Rose Stone', outerHex: '#C8A59E', rimHighlight: '#E3C7C1', shadowHex: '#9C7871' },
];

export interface VesselConfig {
  outerGlazeId: string;
  innerGlazeId: string;
  style: CupStyleId;
  handleAngle: number; // degrees, 0 = right (3 o'clock)
}

export type PourAction =
  | {
      type: 'pour';
      t: number;
      nx: number; // normalized -1..1 in cup coordinates
      ny: number;
      vx: number;
      vy: number;
      height: number; // 0 (low, white foam) .. 1 (high, sink/cut)
      flow: number; // 0.2 .. 1.0
    }
  | {
      type: 'etch';
      t: number;
      nx: number;
      ny: number;
      vx: number;
      vy: number;
      width: number;
    }
  | {
      type: 'spoon';
      t: number;
      nx: number;
      ny: number;
      radius: number;
    }
  | {
      type: 'sauce';
      t: number;
      sauce: 'choc' | 'caramel';
      nx: number;
      ny: number;
      vx: number;
      vy: number;
    }
  | {
      type: 'stencil';
      t: number;
      pattern: StencilPatternId;
      powder: DustPowderId;
      scale: number;
      rotation: number;
    };

export interface SavedPour {
  id: string;
  title: string;
  createdAt: string;
  baseId: DrinkBaseId;
  vessel: VesselConfig;
  imageDataUrl: string;
  actions: PourAction[];
  usedChocSauce: boolean;
  usedCaramelSauce: boolean;
  usedDusting: DustPowderId | null;
}

export type CupSizeId = '8oz' | '12oz' | '16oz';
export type EspressoStrengthId = 'single' | 'double' | 'triple' | 'decaf';
export type BeanOriginId = 'house' | 'ethiopia' | 'colombia';
export type MilkTypeId = 'whole' | 'oat' | 'almond' | 'coconut' | 'skim';
export type TempOptionId = 'hot' | 'extra_hot' | 'warm' | 'iced';
export type SyrupId = 'none' | 'vanilla' | 'brown_sugar' | 'lavender_honey' | 'salted_caramel' | 'cardamom_rose';
export type SweetnessId = '0' | '50' | '100' | '125';
export type BaristaArtPresetId = 'custom_pour' | 'heart' | 'tulip' | 'rosetta' | 'swan' | 'none';

export interface CustomCoffeeConfig {
  baseId: DrinkBaseId;
  size: CupSizeId;
  strength: EspressoStrengthId;
  beanOrigin: BeanOriginId;
  milk: MilkTypeId;
  temperature: TempOptionId;
  syrup: SyrupId;
  sweetness: SweetnessId;
  toppings: string[];
  artMode: BaristaArtPresetId;
  customPourId?: string;
  customPourTitle?: string;
  customPourImage?: string;
  sleeveName: string;
  baristaNotes: string;
}

export interface CartItem {
  id: string;
  config: CustomCoffeeConfig;
  quantity: number;
  unitPrice: number;
}

export type OrderStatus = 'received' | 'extracting' | 'pouring' | 'ready';

export interface PlacedOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  fulfillment: 'pickup' | 'delivery';
  pickupTime?: string;
  deliveryAddress?: string;
  customerName: string;
  customerPhone: string;
  paymentMethod: 'card' | 'apple_pay' | 'counter';
  items: CartItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  tax: number;
  total: number;
  status: OrderStatus;
  promoCode?: string;
}

export interface SignatureDrinkPreset {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  imageUrl: string;
  tastingNotes: string;
  config: Partial<CustomCoffeeConfig>;
}

export const SIGNATURE_DRINKS: SignatureDrinkPreset[] = [
  {
    id: 'sig-flat-white',
    title: 'Hazelnut Crema Flat White',
    subtitle: 'Double Ristretto · Organic Whole Milk',
    price: 5.5,
    imageUrl: '/src/assets/images/menu_espresso_crema_1796894672954.jpg',
    tastingNotes: 'Toasted hazelnut · Dark fig · Silky microfoam',
    config: {
      baseId: 'espresso',
      size: '8oz',
      strength: 'double',
      beanOrigin: 'house',
      milk: 'whole',
      temperature: 'hot',
      syrup: 'none',
      sweetness: '0',
      toppings: [],
      artMode: 'rosetta',
    },
  },
  {
    id: 'sig-matcha',
    title: 'Kyoto Ceremonial Matcha',
    subtitle: 'First-Harvest Uji · Barista Oat Milk',
    price: 6.75,
    imageUrl: '/src/assets/images/menu_matcha_latte_1796894576787.jpg',
    tastingNotes: 'Sweet jade umami · Creamy oat · Crisp tulip foam',
    config: {
      baseId: 'matcha',
      size: '12oz',
      strength: 'double',
      milk: 'oat',
      temperature: 'hot',
      syrup: 'vanilla',
      sweetness: '50',
      toppings: ['Uji Matcha Dusting'],
      artMode: 'tulip',
    },
  },
  {
    id: 'sig-ube',
    title: 'Manila Ube Velvet Latte',
    subtitle: 'Roasted Purple Yam · Madagascar Vanilla',
    price: 7.0,
    imageUrl: '/src/assets/images/menu_ube_velvet_1796894557433.jpg',
    tastingNotes: 'Velvety purple yam · Vanilla bean · Warm milk heart',
    config: {
      baseId: 'ube',
      size: '12oz',
      strength: 'double',
      milk: 'oat',
      temperature: 'hot',
      syrup: 'vanilla',
      sweetness: '100',
      toppings: [],
      artMode: 'heart',
    },
  },
];

export const CUP_SIZE_OPTIONS: { id: CupSizeId; label: string; detail: string; priceDelta: number }[] = [
  { id: '8oz', label: '8 oz Cortado', detail: 'Rich espresso balance', priceDelta: -0.5 },
  { id: '12oz', label: '12 oz Regular', detail: 'Classic café cup', priceDelta: 0 },
  { id: '16oz', label: '16 oz Large', detail: 'Generous mug', priceDelta: 0.85 },
];

export const STRENGTH_OPTIONS: { id: EspressoStrengthId; label: string; priceDelta: number }[] = [
  { id: 'single', label: 'Single Shot', priceDelta: -0.4 },
  { id: 'double', label: 'Double (Standard)', priceDelta: 0 },
  { id: 'triple', label: 'Triple Shot', priceDelta: 1.0 },
  { id: 'decaf', label: 'Swiss Water Decaf', priceDelta: 0 },
];

export const BEAN_ORIGIN_OPTIONS: { id: BeanOriginId; label: string; note: string; priceDelta: number }[] = [
  { id: 'house', label: 'House Velvet Blend', note: 'Chocolate & almond', priceDelta: 0 },
  { id: 'ethiopia', label: 'Ethiopia Yirgacheffe', note: 'Bergamot & jasmine', priceDelta: 0.5 },
  { id: 'colombia', label: 'Colombia Huila', note: 'Caramel & stone fruit', priceDelta: 0.5 },
];

export const MILK_OPTIONS: { id: MilkTypeId; label: string; priceDelta: number }[] = [
  { id: 'whole', label: 'Organic Whole', priceDelta: 0 },
  { id: 'oat', label: 'Oat Barista', priceDelta: 0.75 },
  { id: 'almond', label: 'Almond Milk', priceDelta: 0.75 },
  { id: 'coconut', label: 'Coconut Milk', priceDelta: 0.75 },
  { id: 'skim', label: 'Skim Milk', priceDelta: 0 },
];

export const TEMP_OPTIONS: { id: TempOptionId; label: string; note: string }[] = [
  { id: 'hot', label: 'Hot (145°F)', note: 'Sweetest microfoam' },
  { id: 'extra_hot', label: 'Extra Hot (160°F)', note: 'Piping hot' },
  { id: 'warm', label: 'Warm (125°F)', note: 'Ready to sip' },
  { id: 'iced', label: 'Iced', note: 'Over crystal ice' },
];

export const SYRUP_OPTIONS: { id: SyrupId; label: string; priceDelta: number }[] = [
  { id: 'none', label: 'No Syrup', priceDelta: 0 },
  { id: 'vanilla', label: 'Madagascar Vanilla', priceDelta: 0.65 },
  { id: 'brown_sugar', label: 'Brown Sugar Cinnamon', priceDelta: 0.65 },
  { id: 'lavender_honey', label: 'Lavender Wildflower Honey', priceDelta: 0.75 },
  { id: 'salted_caramel', label: 'Burnt Salted Caramel', priceDelta: 0.65 },
  { id: 'cardamom_rose', label: 'Cardamom Rosewater', priceDelta: 0.75 },
];

export const TOPPING_OPTIONS: { label: string; priceDelta: number }[] = [
  { label: 'Dark Chocolate Drizzle', priceDelta: 0.5 },
  { label: 'Caramel Sauce Feathering', priceDelta: 0.5 },
  { label: 'Dutch Cocoa Dusting', priceDelta: 0.35 },
  { label: 'Ceylon Cinnamon Dusting', priceDelta: 0.35 },
  { label: 'Uji Matcha Dusting', priceDelta: 0.45 },
];

export function calculateDrinkPrice(config: CustomCoffeeConfig): number {
  const base = DRINK_BASES.find((b) => b.id === config.baseId) ?? DRINK_BASES[0];
  const sizeDelta = CUP_SIZE_OPTIONS.find((s) => s.id === config.size)?.priceDelta ?? 0;
  const strengthDelta = STRENGTH_OPTIONS.find((s) => s.id === config.strength)?.priceDelta ?? 0;
  const originDelta = base.isCoffee
    ? BEAN_ORIGIN_OPTIONS.find((o) => o.id === config.beanOrigin)?.priceDelta ?? 0
    : 0;
  const milkDelta = MILK_OPTIONS.find((m) => m.id === config.milk)?.priceDelta ?? 0;
  const syrupDelta = SYRUP_OPTIONS.find((s) => s.id === config.syrup)?.priceDelta ?? 0;
  const toppingsDelta = config.toppings.reduce((sum, t) => {
    const found = TOPPING_OPTIONS.find((opt) => opt.label === t);
    return sum + (found?.priceDelta ?? 0);
  }, 0);

  return Math.max(3.5, Number((base.basePrice + sizeDelta + strengthDelta + originDelta + milkDelta + syrupDelta + toppingsDelta).toFixed(2)));
}
