export type ParticleLayer = "back" | "mid" | "front";

export type ParticleSpec = {
  src: string;
  layer: ParticleLayer;
  count: number;
  scale: [number, number];
  spin?: number;
};

export type UniverseTheme = {
  word: string;
  colors: { primary: string; secondary: string; accent: string; text: string; surface: string };
  background?: string;
  splash?: string;
  particles: ParticleSpec[];
  motion: { float: number; tilt: number; enter: "rise" | "swirl" | "burst" };
};

export type OptionGroup = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  selection: "single" | "multiple";
  required: boolean;
  maxSelect: number | null;
  options: Option[];
};

export type Option = {
  id: string;
  slug: string;
  name: string;
  priceDelta: number;
  isDefault: boolean;
  available: boolean;
  layerImage: string | null;
  layerKind: string | null;
  meta: Record<string, unknown>;
};

export type Category = { id: string; slug: string; name: string; description: string | null; sortOrder: number };

export type Product = {
  id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  headline: string | null;
  description: string;
  longDescription: string | null;
  categoryId: string | null;
  categorySlugs: string[];
  basePrice: number;
  image: string | null;
  theme: UniverseTheme;
  ingredients: string[];
  tags: string[];
  isFeatured: boolean;
  isCustomizable: boolean;
  available: boolean;
  sortOrder: number;
  calories: number | null;
  groups: OptionGroup[];
};

export type StoreSettings = {
  brandName: string;
  tagline: string;
  currency: string;
  locale: string;
  timezone: string;
  contact: { email?: string; phone?: string; address?: string; hours_note?: string; orders_email?: string };
  social: { instagram?: string; tiktok?: string; facebook?: string };
  pickupEnabled: boolean;
  deliveryEnabled: boolean;
  deliveryFee: number;
  deliveryMinOrder: number;
  deliveryNotes: string | null;
  orderingOpen: boolean;
};

export type PaymentKind = "in_person" | "bank_qr";
export type PaymentMethod = { id: string; slug: string; name: string; instructions: string | null; kind: PaymentKind; qr_expires_on: string | null };
export type Promotion = { id: string; title: string; body: string | null; ctaLabel: string | null; ctaHref: string | null; image: string | null };
