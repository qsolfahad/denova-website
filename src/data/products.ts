import type { Product } from "@/lib/schemas";

/**
 * Starting catalogue. Used (1) by `npm run seed` to fill Firestore, and (2) so the
 * storefront can be browsed before Firebase is connected. After seeding, edit products
 * in the admin dashboard, not here.
 *
 * Name, size and concentration come from the bottle labels. Notes, family, longevity,
 * projection, sillage, occasions and seasons are deliberately EMPTY: they are facts only
 * DENOVA can supply, and the site says so until they are filled in.
 * Price and stock are starting values to confirm (needsReview: true flags them in admin).
 */
const media = (key: string, name: string) => ({
  images: [
    { url: `/media/${key}-scene.jpg`, alt: `${name} bottle in dark, coloured light` },
    { url: `/media/${key}-studio.jpg`, alt: `${name} 50 ml bottle on a pale background` },
    { url: `/media/${key}-detail.jpg`, alt: `Close view of the ${name} label and cap` },
  ],
  cutout: `/media/${key}-cutout.webp`,
  videos: [{ url: `/media/${key}-film.mp4`, poster: `/media/${key}-scene.jpg` }],
});

const base = {
  price: 2950,
  concentration: "Extrait de Parfum",
  sizeMl: 50,
  family: "",
  notes: { top: [], heart: [], base: [] },
  performance: { longevityMinHours: null, longevityMaxHours: null, projection: null, sillage: null },
  occasions: [],
  seasons: [],
  stock: 20,
  featured: true,
  active: true,
  needsReview: true,
} satisfies Partial<Product>;

export const seedProducts: Product[] = [
  {
    ...base,
    ...media("dark", "Dark Romance"),
    id: "dark-romance",
    slug: "dark-romance",
    name: "Dark Romance",
    tagline: "For the evening you dressed for.",
    description:
      "A deep red label under a solid block of beech. Dark Romance is for low light and long dinners, for the coat you keep on a minute longer than you need to. Wear it when you would rather be remembered than noticed.",
    moods: ["magnetic", "bold", "romantic"],
    theme: { glow: "#C4121A", deep: "#26040A" },
    sort: 1,
  },
  {
    ...base,
    ...media("first", "First Night"),
    id: "first-night",
    slug: "first-night",
    name: "First Night",
    tagline: "The hour everything starts.",
    description:
      "Apricot petals and brushed gold leaves on clear glass. First Night belongs to beginnings: a new city, a first table for two, the walk home when you are in no hurry to arrive.",
    moods: ["warm", "luminous", "romantic"],
    theme: { glow: "#E8893A", deep: "#2A1306" },
    sort: 2,
  },
  {
    ...base,
    ...media("flora", "Flora Bliss"),
    id: "flora-bliss",
    slug: "flora-bliss",
    name: "Flora Bliss",
    tagline: "Soft on purpose.",
    description:
      "Watercolour pink, inside the glass and out. Flora Bliss is the gentle one, made for mornings that go well and for people who never need to raise their voice.",
    moods: ["tender", "luminous", "warm"],
    theme: { glow: "#E8708A", deep: "#2E0B16" },
    sort: 3,
  },
  {
    ...base,
    ...media("valle", "Valle Smoke"),
    id: "valle-smoke",
    slug: "valle-smoke",
    name: "Valle Smoke",
    tagline: "Cool air, held still.",
    description:
      "Rain-grey fading to deep indigo, capped in warm beech. Valle Smoke is composed and quiet. It suits clear heads, open windows and the kind of confidence that has nothing to prove.",
    moods: ["calm", "cool", "bold"],
    theme: { glow: "#5B86C4", deep: "#090D22" },
    sort: 4,
  },
];
