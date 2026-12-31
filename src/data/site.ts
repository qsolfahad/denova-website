import type { Homepage, Settings } from "@/lib/schemas";

/** Starting settings. Edit them in Admin > Store settings after seeding. Empty contact
 *  fields show as "to be added" on the site instead of as dead links. */
export const seedSettings: Settings = {
  deliveryFee: 250,
  freeDeliveryOver: null,
  deliveryNote: "Delivery across Pakistan. The charge is shown before you place your order.",
  email: "",
  phone: "",
  whatsapp: "",
  address: "",
  instagram: "",
  tiktok: "",
  facebook: "",
  policies: { privacy: "", terms: "", shipping: "" },
};

export const seedHomepage: Homepage = {
  heroHeadline: "A SCENT THAT DEFINES YOU.",
  heroText: "Discover fragrances that leave a lasting impression.",
  heroVideo: "/media/hero-desktop.mp4",
  heroVideoMobile: "/media/hero-mobile.mp4",
  heroPoster: "/media/hero-desktop-poster.jpg",
  heroPosterMobile: "/media/hero-mobile-poster.jpg",
  featuredIds: [],
};

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const siteDescription =
  "DENOVA makes extrait de parfum in 50 ml bottles. Meet Dark Romance, First Night, Flora Bliss and Valle Smoke, delivered across Pakistan.";

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/collection", label: "Collection" },
  { href: "/story", label: "Our story" },
  { href: "/discover", label: "Discover your scent" },
  { href: "/contact", label: "Contact" },
];
