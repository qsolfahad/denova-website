const pkr = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });

export const formatPkr = (amount: number) => `PKR ${pkr.format(amount)}`;

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Karachi" }).format(
    new Date(iso),
  );

export const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" }).format(
    new Date(iso),
  );

export const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Accepts 03001234567, +92 300 1234567, 0092-300-1234567 and returns +923001234567, or null. */
export function normalisePkMobile(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, "").replace(/^\+/, "").replace(/^00/, "");
  const national = digits.startsWith("92") ? digits.slice(2) : digits.startsWith("0") ? digits.slice(1) : digits;
  return /^3\d{9}$/.test(national) ? `+92${national}` : null;
}
