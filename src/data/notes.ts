/** The note guide. General perfumery knowledge, used to explain what words mean.
 *  It never states what is inside a DENOVA perfume: that comes only from product data. */
export type NoteKey =
  | "citrus" | "bergamot" | "rose" | "jasmine" | "vanilla" | "oud"
  | "musk" | "amber" | "wood" | "spice" | "leaf" | "drop";
export type Layer = "top" | "heart" | "base";

export const noteGuide: { key: NoteKey; name: string; layer: Layer; smell: string }[] = [
  { key: "citrus", name: "Citrus", layer: "top", smell: "Peel snapped over a glass of cold water. Sharp, bright and gone quickly." },
  { key: "bergamot", name: "Bergamot", layer: "top", smell: "The lifted, slightly bitter scent of Earl Grey tea. Citrus with better manners." },
  { key: "rose", name: "Rose", layer: "heart", smell: "Fresh petals with a trace of honey and pepper. Rarely as sweet as people expect." },
  { key: "jasmine", name: "Jasmine", layer: "heart", smell: "A warm evening garden. Sweet, heady and a little wild underneath." },
  { key: "vanilla", name: "Vanilla", layer: "base", smell: "Cream, soft wood and a hint of smoke. It rounds off whatever it touches." },
  { key: "oud", name: "Oud", layer: "base", smell: "Dark resinous wood, like a carved chest opened after years. Deep and persistent." },
  { key: "musk", name: "Musk", layer: "base", smell: "Clean skin and warm cotton. You sense it more than you smell it." },
  { key: "amber", name: "Amber", layer: "base", smell: "Golden resin with a sweet, powdery warmth. The feeling of late sun indoors." },
  { key: "wood", name: "Woods", layer: "base", smell: "Pencil shavings, dry cedar, polished tables. Steady and grounding." },
];

export const layers: { key: Layer; name: string; when: string; text: string }[] = [
  { key: "top", name: "Top notes", when: "First impression", text: "What you meet as you spray. Light and quick, these notes open the door, then step aside." },
  { key: "heart", name: "Heart notes", when: "The character", text: "They arrive as the opening settles and stay for the main part of the wear. This is the scent people come to know as yours." },
  { key: "base", name: "Base notes", when: "What remains", text: "The deepest and slowest notes. They hold the rest together and are what you find on a scarf the next day." },
];

const matchers: [NoteKey, RegExp][] = [
  ["bergamot", /bergamot/i],
  ["citrus", /citrus|lemon|lime|orange|mandarin|grapefruit|neroli|yuzu|tangerine/i],
  ["rose", /rose|peony|geranium/i],
  ["jasmine", /jasmine|tuberose|lily|magnolia|gardenia|ylang|floral|flower|blossom|violet|iris|orchid/i],
  ["vanilla", /vanilla|tonka|caramel|praline|honey|cocoa|coffee/i],
  ["oud", /oud|agar/i],
  ["musk", /musk|cashmere|ambroxan|skin/i],
  ["amber", /amber|resin|labdanum|benzoin|myrrh|incense|frankincense/i],
  ["wood", /wood|cedar|vetiver|guaiac|birch|oak|cypress/i],
  ["spice", /spice|pepper|cardamom|cinnamon|clove|nutmeg|saffron|anise|ginger/i],
  ["leaf", /leaf|leaves|lavender|mint|sage|basil|patchouli|tea|moss|green|herb|tobacco|smoke/i],
];
/** Picks an illustration for a note typed in the admin. Unknown notes get a plain drop. */
export const illustrationFor = (note: string): NoteKey => matchers.find(([, re]) => re.test(note))?.[0] ?? "drop";
