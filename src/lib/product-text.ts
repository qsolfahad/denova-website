import type { Product } from "./schemas";

/** Only states a duration when DENOVA has entered one, and always as an estimate. */
export function longevityText(p: Product): string {
  const { longevityMinHours: min, longevityMaxHours: max } = p.performance;
  if (min === null || max === null) return "Not published yet";
  return min === max ? `About ${max} hours, estimated` : `${min} to ${max} hours, estimated`;
}

export const projectionWords = ["Skin close", "Gentle", "Moderate", "Strong", "Room filling"];
export const sillageWords = ["Barely there", "Light trail", "Noticeable trail", "Long trail", "Lingers after you"];
