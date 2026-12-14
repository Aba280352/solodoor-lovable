/** Reads the product catalogue from the database. Used by the shop and product routes' loaders. */
import { supabase } from "@/integrations/supabase/client";
import { edgeCached } from "@/lib/edge-cache";

import { installPrices, type InstallPrices } from "./install-pricing";

export type ProductType = "wallpaper" | "designed_door" | "pvc_rug";

export type StockStatus = "in_stock" | "limited" | "out_of_stock";

export const STOCK_LABELS: Record<StockStatus, string> = {
  in_stock: "במלאי",
  limited: "מלאי מוגבל",
  out_of_stock: "לא במלאי",
};

export interface Product {
  handle: string;
  slug: string;
  title: string;
  product_type: ProductType;
  style_family: string | null;
  finish: string | null;
  material: string | null;
  base_price: number;
  price_unit: "meter" | "side" | "size";
  short_description: string | null;
  long_description: string | null;
  roll_width_cm: number | null;
  thickness_mm: number | null;
  sample_available: boolean;
  installation_available: boolean;
  /** Colour families (see colors.ts); empty when not set yet. */
  colors: string[];
  /** Hidden products are kept for the admin; the site's policies never return them. */
  is_active: boolean;
  /** Wallpapers only, set by hand in the admin. "out_of_stock" replaces the cart buttons with a WhatsApp button. */
  stock_status?: StockStatus;
  sort_order: number;
}

export interface Application {
  slug: string;
  label: string;
  sort_order: number;
  sell_unit: "meter" | "side";
  unit_price: number;
  price_per_meter: number;
  unit_length_cm: number;
  roll_width_cm: number | null;
  min_quantity: number;
  quantity_step: number;
  short_description: string | null;
  long_description: string | null;
  measuring_tip: string | null;
  recommended_addons: string[];
  install_video_url: string | null;
  measure_video_url: string | null;
  video_poster_path: string | null;
}

export interface ProductApplication {
  product_handle: string;
  application_slug: string;
  image_path: string | null;
  image_alt: string | null;
  price_override: number | null;
}

export interface ProductImage {
  product_handle: string;
  kind: "swatch" | "roll" | "main" | "gallery";
  sort_order: number;
  image_path: string | null;
  alt: string | null;
}

export interface ProductVariant {
  product_handle: string;
  variant_key: string;
  title: string;
  price: number;
  /** Colour families of this photo, comma separated (see variantColors). */
  color: string | null;
  image_path: string | null;
  sort_order: number;
}

export interface Addon {
  slug: string;
  title: string;
  addon_type: "diy_tool" | "door_strips" | "door_number" | "service" | "sample";
  price: number;
  /** Only on the installation: `price` is a door on both sides, these are the other three kinds. */
  price_one_side?: number | null;
  price_designed_double?: number | null;
  price_designed_one_side?: number | null;
  applies_to: string[];
  description: string | null;
  image_path: string | null;
  sort_order: number;
}

export interface RugSize {
  size_key: string;
  width_cm: number;
  length_cm: number;
  price: number;
  sort_order: number;
}

export interface Benefit {
  icon: string;
  title: string;
  text: string | null;
  product_types: string[];
  sort_order: number;
}

export interface InfoTab {
  slug: string;
  title: string;
  body: string;
  product_types: string[];
  sort_order: number;
}

/** A question of the FAQ page that is also shown on product pages: `product_scopes` names the surfaces or product types. */
export interface FaqItem {
  id: number;
  question: string;
  answer: string;
  categories: string[];
  product_scopes: string[];
  sort_order: number;
}

/** One colour photo of a designed door, as the shop grid shows it. */
export interface ShopVariant {
  key: string;
  title: string;
  /** Colour families of the photo, comma separated: a very light grey door is listed under grey and white. */
  color: string | null;
  image: string | null;
}

/** The colour families of a variant photo. */
export const variantColors = (color: string | null | undefined) => (color ? color.split(",").filter(Boolean) : []);

/**
 * The link to a colour of a product. The product page opens on the first colour by itself, so that one links to the
 * plain address: the canonical page, which Google should find through real links. The others keep ?variant=.
 */
export const variantSearch = (item: ShopItem, variant: ShopVariant | undefined): { variant?: string } =>
  variant && variant.key !== item.variants[0]?.key ? { variant: variant.key } : {};

/** A product as the shop grid needs it: the photo to show for each tab, and a default one. */
export interface ShopItem {
  handle: string;
  slug: string;
  title: string;
  product_type: ProductType;
  style_family: string | null;
  base_price: number;
  colors: string[];
  /** Every photo of a designed door with its colour, so a colour filter can show the matching one. */
  variants: ShopVariant[];
  /** application slug → image path (wallpapers only). */
  images: Record<string, string>;
  cover: string | null;
  /** Wallpapers: the flat swatch and the roll photo, used when the shop shows wallpapers by style. */
  swatch: string | null;
  roll: string | null;
}

/**
 * Where the catalogue images are served from: the site's own /catalog-images folder. Images uploaded
 * in the admin are stored as full URLs (the "catalog" storage bucket) and are used as they are.
 */
export const catalogImage = (path: string | null | undefined) =>
  path ? (/^https?:\/\//.test(path) ? path : `${import.meta.env.BASE_URL}catalog-images/${path}`) : null;

export const formatPrice = (value: number) => `₪${Number.isInteger(Number(value)) ? Number(value) : Number(value).toFixed(2)}`;

/** URL keys of the wallpaper style families (the database stores the Hebrew label). */
export const STYLE_FAMILIES = [
  { key: "plain", label: "חלק ונקי" },
  { key: "wood", label: "מראה עץ" },
  { key: "stone", label: "אבן / שיש / בטון" },
] as const;

export const DEFAULT_APPLICATION = "door";

/** The largest door one unit covers, in cm. Shown wherever a door is sold. */
export const DOOR_MAX_HEIGHT_CM = 207;
export const DOOR_MAX_WIDTH_CM = 97;
export const DOOR_SIZE_TEXT = `עד ${DOOR_MAX_HEIGHT_CM} ס"מ גובה ו-${DOOR_MAX_WIDTH_CM} ס"מ רוחב`;

// The generated client is typed per project; rows are cast to the interfaces above.
async function rows<T>(query: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as T[];
}

/** The current installation prices, for text outside the product page. */
export async function fetchInstallPrices(): Promise<InstallPrices> {
  const [addon] = await rows<Addon>(supabase.from("addons").select("*").eq("slug", "installation").limit(1));
  return installPrices(addon);
}

function toShopItems(
  products: Product[],
  productApplications: ProductApplication[],
  variants: ProductVariant[],
  images: ProductImage[],
): ShopItem[] {
  return products.map((product) => {
    const byApp: Record<string, string> = {};
    for (const pa of productApplications) {
      if (pa.product_handle === product.handle && pa.image_path) byApp[pa.application_slug] = pa.image_path;
    }
    const cover =
      product.product_type === "wallpaper"
        ? (byApp[DEFAULT_APPLICATION] ?? Object.values(byApp)[0] ?? null)
        : product.product_type === "designed_door"
          ? (variants.find((v) => v.product_handle === product.handle)?.image_path ?? null)
          : (images.find((i) => i.product_handle === product.handle && i.kind === "main")?.image_path ?? null);
    return {
      handle: product.handle,
      slug: product.slug,
      title: product.title,
      product_type: product.product_type,
      style_family: product.style_family,
      base_price: product.base_price,
      colors: product.colors ?? [],
      variants: variants
        .filter((v) => v.product_handle === product.handle)
        .map((v) => ({ key: v.variant_key, title: v.title, color: v.color, image: v.image_path })),
      images: byApp,
      cover,
      swatch: images.find((i) => i.product_handle === product.handle && i.kind === "swatch")?.image_path ?? null,
      roll: images.find((i) => i.product_handle === product.handle && i.kind === "roll")?.image_path ?? null,
    };
  });
}

export interface ShopData {
  applications: Application[];
  items: ShopItem[];
  rugFromPrice: number | null;
}

/** Everything the shop archive shows. The filters are applied in the page, so one load serves them all. */
export function fetchShop(): Promise<ShopData> {
  // Kept 60s at the edge when a page is rendered on the server (see lib/edge-cache).
  return edgeCached("shop", 60, loadShop);
}

async function loadShop(): Promise<ShopData> {
  // Everything side by side: each load is a ~0.3s trip to the database, so in turn they would add up.
  const [products, applications, rugSizes, productApplications, variants, images] = await Promise.all([
    rows<Product>(supabase.from("products").select("*").order("sort_order")),
    rows<Application>(supabase.from("applications").select("*").order("sort_order")),
    rows<RugSize>(supabase.from("rug_sizes").select("*").order("price").limit(1)),
    rows<ProductApplication>(supabase.from("product_applications").select("*")),
    rows<ProductVariant>(supabase.from("product_variants").select("*").order("sort_order")),
    rows<ProductImage>(supabase.from("product_images").select("*").in("kind", ["main", "swatch", "roll"]).order("sort_order")),
  ]);
  return { applications, items: toShopItems(products, productApplications, variants, images), rugFromPrice: rugSizes[0]?.price ?? null };
}

export interface ProductData {
  product: Product;
  applications: Application[];
  productApplications: ProductApplication[];
  images: ProductImage[];
  variants: ProductVariant[];
  addons: Addon[];
  rugSizes: RugSize[];
  benefits: Benefit[];
  infoTabs: InfoTab[];
  faqs: FaqItem[];
  related: ShopItem[];
}

/** One product with everything its page shows, or null when the slug does not exist. */
export function fetchProduct(slug: string): Promise<ProductData | null> {
  // Kept 60s at the edge when a page is rendered on the server (see lib/edge-cache).
  return edgeCached(`product_${slug}`, 60, () => loadProduct(slug));
}

/** What every product page shows the same way, before it is narrowed to the product's type. One copy serves them all. */
const fetchProductShared = () =>
  edgeCached("product_shared", 60, async () => {
    const [applications, addons, rugSizes, benefits, infoTabs, faqs] = await Promise.all([
      rows<Application>(supabase.from("applications").select("*").order("sort_order")),
      rows<Addon>(supabase.from("addons").select("*").order("sort_order")),
      rows<RugSize>(supabase.from("rug_sizes").select("*").order("sort_order")),
      rows<Benefit>(supabase.from("benefits").select("*").order("sort_order")),
      rows<InfoTab>(supabase.from("info_tabs").select("*").order("sort_order")),
      rows<FaqItem>(supabase.from("faq_items").select("*").order("sort_order")),
    ]);
    return { applications, addons, rugSizes, benefits, infoTabs, faqs: faqs.filter((i) => i.product_scopes.length > 0) };
  });

type ProductRow = Product & {
  product_applications: ProductApplication[];
  product_images: ProductImage[];
  product_variants: ProductVariant[];
};

async function loadProduct(slug: string): Promise<ProductData | null> {
  // Side by side, in one trip to the database: the product with its own rows, what all products share, and the shop
  // (the related products come from it).
  const [[row], shared, shop] = await Promise.all([
    rows<ProductRow>(
      supabase
        .from("products")
        .select("*, product_applications(*), product_images(*), product_variants(*)")
        .eq("slug", slug)
        .order("application_slug", { referencedTable: "product_applications" })
        .order("sort_order", { referencedTable: "product_images" })
        .order("sort_order", { referencedTable: "product_variants" })
        .limit(1),
    ),
    fetchProductShared(),
    fetchShop(),
  ]);
  if (!row) return null;

  const { product_applications: productApplications, product_images: images, product_variants: variants, ...product } = row;
  const type = product.product_type;
  return {
    product,
    applications: shared.applications,
    productApplications,
    images,
    variants,
    addons: shared.addons,
    rugSizes: type === "pvc_rug" ? shared.rugSizes : [],
    benefits: shared.benefits.filter((b) => b.product_types.includes(type)),
    infoTabs: shared.infoTabs.filter((t) => t.product_types.includes(type)),
    faqs: shared.faqs,
    related: shop.items
      .filter((i) => i.product_type === type && i.style_family === (product.style_family ?? "") && i.handle !== product.handle)
      .slice(0, 4),
  };
}

/** A wallpaper as the style archives need it: its flat swatch, and the roll photo shown on hover. */
export interface StyleItem {
  handle: string;
  slug: string;
  title: string;
  style_family: string | null;
  finish: string | null;
  base_price: number;
  colors: string[];
  swatch: string | null;
  roll: string | null;
}

/** Every wallpaper with its swatch and roll photo. The style pages filter this list in the page. */
export function fetchStyleItems(): Promise<StyleItem[]> {
  // Kept 60s at the edge when a page is rendered on the server (see lib/edge-cache).
  return edgeCached("style_items", 60, loadStyleItems);
}

async function loadStyleItems(): Promise<StyleItem[]> {
  const [products, images] = await Promise.all([
    rows<Product>(supabase.from("products").select("*").eq("product_type", "wallpaper").order("sort_order")),
    rows<ProductImage>(supabase.from("product_images").select("*").in("kind", ["swatch", "roll"]).order("sort_order")),
  ]);
  const first = (handle: string, kind: ProductImage["kind"]) =>
    images.find((i) => i.product_handle === handle && i.kind === kind)?.image_path ?? null;
  return products.map((product) => ({
    handle: product.handle,
    slug: product.slug,
    title: product.title,
    style_family: product.style_family,
    finish: product.finish,
    base_price: product.base_price,
    colors: product.colors ?? [],
    swatch: first(product.handle, "swatch"),
    roll: first(product.handle, "roll"),
  }));
}
