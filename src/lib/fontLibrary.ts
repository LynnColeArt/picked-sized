export interface FontOption {
  label: string;
  value: string;
  source: "system" | "google";
  googleSpec?: string;
}

export type FontGroup = "System" | "Handwriting" | "Book / Serif" | "Monospace" | "Modern Sans";

export const SYSTEM_FONT_OPTIONS: FontOption[] = [
  {
    label: "System Sans",
    value: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    source: "system"
  },
  { label: "Segoe UI", value: '"Segoe UI", "Helvetica Neue", Arial, sans-serif', source: "system" },
  { label: "Helvetica", value: '"Helvetica Neue", Helvetica, Arial, sans-serif', source: "system" },
  { label: "Georgia", value: 'Georgia, "Times New Roman", serif', source: "system" },
  { label: "Courier", value: '"Courier New", Courier, monospace', source: "system" }
];

const FEATURED_HANDWRITING_FONT_OPTIONS: FontOption[] = [
  { label: "Dancing Script", value: "Dancing Script", source: "google", googleSpec: "Dancing Script:wght@400..700" },
  { label: "Pacifico", value: "Pacifico", source: "google", googleSpec: "Pacifico:wght@400" },
  { label: "Caveat", value: "Caveat", source: "google", googleSpec: "Caveat:wght@400..700" },
  { label: "Satisfy", value: "Satisfy", source: "google", googleSpec: "Satisfy:wght@400" },
  { label: "Great Vibes", value: "Great Vibes", source: "google", googleSpec: "Great Vibes:wght@400" },
  { label: "Shadows Into Light", value: "Shadows Into Light", source: "google", googleSpec: "Shadows Into Light:wght@400" },
  { label: "Yellowtail", value: "Yellowtail", source: "google", googleSpec: "Yellowtail:wght@400" },
  { label: "Allura", value: "Allura", source: "google", googleSpec: "Allura:wght@400" },
  { label: "Kaushan Script", value: "Kaushan Script", source: "google", googleSpec: "Kaushan Script:wght@400" },
  { label: "Sacramento", value: "Sacramento", source: "google", googleSpec: "Sacramento:wght@400" }
];

const FEATURED_BOOK_FONT_OPTIONS: FontOption[] = [
  { label: "Merriweather", value: "Merriweather", source: "google", googleSpec: "Merriweather:wght@300..900" },
  { label: "Libre Baskerville", value: "Libre Baskerville", source: "google", googleSpec: "Libre Baskerville:wght@400..700" },
  { label: "Cormorant Garamond", value: "Cormorant Garamond", source: "google", googleSpec: "Cormorant Garamond:wght@300..700" },
  { label: "EB Garamond", value: "EB Garamond", source: "google", googleSpec: "EB Garamond:wght@400..800" },
  { label: "Crimson Text", value: "Crimson Text", source: "google", googleSpec: "Crimson Text:wght@400;600;700" },
  { label: "Source Serif 4", value: "Source Serif 4", source: "google", googleSpec: "Source Serif 4:wght@200..900" },
  { label: "Literata", value: "Literata", source: "google", googleSpec: "Literata:wght@200..900" },
  { label: "Bitter", value: "Bitter", source: "google", googleSpec: "Bitter:wght@100..900" },
  { label: "Domine", value: "Domine", source: "google", googleSpec: "Domine:wght@400..700" },
  { label: "Marcellus", value: "Marcellus", source: "google", googleSpec: "Marcellus:wght@400" }
];

const POPULAR_GOOGLE_FONT_OPTIONS: FontOption[] = [
  { label: "Roboto", value: "Roboto", source: "google", googleSpec: "Roboto:wght@100..900" },
  { label: "Open Sans", value: "Open Sans", source: "google", googleSpec: "Open Sans:wght@300..800" },
  { label: "Inter", value: "Inter", source: "google", googleSpec: "Inter:wght@100..900" },
  { label: "Montserrat", value: "Montserrat", source: "google", googleSpec: "Montserrat:wght@100..900" },
  { label: "Poppins", value: "Poppins", source: "google", googleSpec: "Poppins:wght@100;200;300;400;500;600;700;800;900" },
  { label: "Lato", value: "Lato", source: "google", googleSpec: "Lato:wght@100;300;400;700;900" },
  { label: "Noto Sans JP", value: "Noto Sans JP", source: "google", googleSpec: "Noto Sans JP:wght@100..900" },
  { label: "Roboto Condensed", value: "Roboto Condensed", source: "google", googleSpec: "Roboto Condensed:wght@100..900" },
  { label: "Roboto Mono", value: "Roboto Mono", source: "google", googleSpec: "Roboto Mono:wght@100..700" },
  { label: "Arimo", value: "Arimo", source: "google", googleSpec: "Arimo:wght@400..700" },
  { label: "Noto Sans", value: "Noto Sans", source: "google", googleSpec: "Noto Sans:wght@100..900" },
  { label: "Oswald", value: "Oswald", source: "google", googleSpec: "Oswald:wght@200..700" },
  { label: "Raleway", value: "Raleway", source: "google", googleSpec: "Raleway:wght@100..900" },
  { label: "Nunito", value: "Nunito", source: "google", googleSpec: "Nunito:wght@200..1000" },
  { label: "DM Sans", value: "DM Sans", source: "google", googleSpec: "DM Sans:wght@100..1000" },
  { label: "Playfair Display", value: "Playfair Display", source: "google", googleSpec: "Playfair Display:wght@400..900" },
  { label: "Nunito Sans", value: "Nunito Sans", source: "google", googleSpec: "Nunito Sans:wght@200..1000" },
  { label: "Rubik", value: "Rubik", source: "google", googleSpec: "Rubik:wght@300..900" },
  { label: "Ubuntu", value: "Ubuntu", source: "google", googleSpec: "Ubuntu:wght@300;400;500;700" },
  { label: "Roboto Slab", value: "Roboto Slab", source: "google", googleSpec: "Roboto Slab:wght@100..900" },
  { label: "Noto Sans KR", value: "Noto Sans KR", source: "google", googleSpec: "Noto Sans KR:wght@100..900" },
  { label: "Merriweather", value: "Merriweather", source: "google", googleSpec: "Merriweather:wght@300..900" },
  { label: "Work Sans", value: "Work Sans", source: "google", googleSpec: "Work Sans:wght@100..900" },
  { label: "Archivo Black", value: "Archivo Black", source: "google", googleSpec: "Archivo Black:wght@400" },
  { label: "PT Sans", value: "PT Sans", source: "google", googleSpec: "PT Sans:wght@400;700" },
  { label: "Manrope", value: "Manrope", source: "google", googleSpec: "Manrope:wght@200..800" },
  { label: "Kanit", value: "Kanit", source: "google", googleSpec: "Kanit:wght@100;200;300;400;500;600;700;800;900" },
  { label: "Quicksand", value: "Quicksand", source: "google", googleSpec: "Quicksand:wght@300..700" },
  { label: "Lora", value: "Lora", source: "google", googleSpec: "Lora:wght@400..700" },
  { label: "Outfit", value: "Outfit", source: "google", googleSpec: "Outfit:wght@100..900" },
  { label: "Mulish", value: "Mulish", source: "google", googleSpec: "Mulish:wght@200..1000" },
  { label: "Inconsolata", value: "Inconsolata", source: "google", googleSpec: "Inconsolata:wght@200..900" },
  { label: "Noto Sans TC", value: "Noto Sans TC", source: "google", googleSpec: "Noto Sans TC:wght@100..900" },
  { label: "Figtree", value: "Figtree", source: "google", googleSpec: "Figtree:wght@300..900" },
  { label: "Fjalla One", value: "Fjalla One", source: "google", googleSpec: "Fjalla One:wght@400" },
  { label: "Bebas Neue", value: "Bebas Neue", source: "google", googleSpec: "Bebas Neue:wght@400" },
  { label: "Prompt", value: "Prompt", source: "google", googleSpec: "Prompt:wght@100;200;300;400;500;600;700;800;900" },
  { label: "Barlow", value: "Barlow", source: "google", googleSpec: "Barlow:wght@100;200;300;400;500;600;700;800;900" },
  { label: "Fira Sans", value: "Fira Sans", source: "google", googleSpec: "Fira Sans:wght@100;200;300;400;500;600;700;800;900" },
  { label: "IBM Plex Sans", value: "IBM Plex Sans", source: "google", googleSpec: "IBM Plex Sans:wght@100..700" },
  { label: "Source Sans 3", value: "Source Sans 3", source: "google", googleSpec: "Source Sans 3:wght@200..900" },
  { label: "Saira", value: "Saira", source: "google", googleSpec: "Saira:wght@100..900" },
  { label: "Titillium Web", value: "Titillium Web", source: "google", googleSpec: "Titillium Web:wght@200;300;400;600;700;900" },
  { label: "Karla", value: "Karla", source: "google", googleSpec: "Karla:wght@200..800" },
  { label: "Smooch Sans", value: "Smooch Sans", source: "google", googleSpec: "Smooch Sans:wght@100..900" },
  { label: "Share Tech", value: "Share Tech", source: "google", googleSpec: "Share Tech:wght@400" },
  { label: "Plus Jakarta Sans", value: "Plus Jakarta Sans", source: "google", googleSpec: "Plus Jakarta Sans:wght@200..800" },
  { label: "Jost", value: "Jost", source: "google", googleSpec: "Jost:wght@100..900" },
  { label: "Source Code Pro", value: "Source Code Pro", source: "google", googleSpec: "Source Code Pro:wght@200..900" },
  { label: "Noto Serif", value: "Noto Serif", source: "google", googleSpec: "Noto Serif:wght@100..900" }
];

function dedupeFontOptions(options: FontOption[]) {
  const seen = new Set<string>();
  return options.filter((option) => {
    if (seen.has(option.value)) return false;
    seen.add(option.value);
    return true;
  });
}

export const GOOGLE_FONT_OPTIONS: FontOption[] = dedupeFontOptions([
  ...FEATURED_HANDWRITING_FONT_OPTIONS,
  ...FEATURED_BOOK_FONT_OPTIONS,
  ...POPULAR_GOOGLE_FONT_OPTIONS
]);

export const FONT_OPTIONS: FontOption[] = [...SYSTEM_FONT_OPTIONS, ...GOOGLE_FONT_OPTIONS];
export const FONT_GROUP_ORDER: FontGroup[] = [
  "System",
  "Handwriting",
  "Book / Serif",
  "Modern Sans",
  "Monospace"
];

const handwritingFamilies = new Set(FEATURED_HANDWRITING_FONT_OPTIONS.map((option) => option.value));
const bookFamilies = new Set(FEATURED_BOOK_FONT_OPTIONS.map((option) => option.value));
const monospaceFamilies = new Set<string>([
  '"Courier New", Courier, monospace',
  "Roboto Mono",
  "Inconsolata",
  "Source Code Pro"
]);

export function fontGroupForOption(option: FontOption): FontGroup {
  if (option.source === "system") {
    return option.value.includes("monospace") ? "Monospace" : "System";
  }
  if (handwritingFamilies.has(option.value)) return "Handwriting";
  if (bookFamilies.has(option.value)) return "Book / Serif";
  if (monospaceFamilies.has(option.value)) return "Monospace";
  return "Modern Sans";
}

export function fontLabelForFamily(family?: string) {
  return FONT_OPTIONS.find((option) => option.value === family)?.label ?? family ?? "System Sans";
}

export function isGoogleFontFamily(family?: string) {
  return GOOGLE_FONT_OPTIONS.some((option) => option.value === family);
}

export function cssFontFamilyValue(family?: string) {
  if (!family) return "";
  if (family.includes(",") || family.includes('"') || family.includes("'")) return family;
  return /\s/.test(family) ? `"${family}"` : family;
}

export function googleFontStylesheetHref(family: string) {
  const option = GOOGLE_FONT_OPTIONS.find((entry) => entry.value === family);
  const spec = option?.googleSpec ?? family;
  const familyParam = spec.trim().split(/\s+/).join("+");
  return `https://fonts.googleapis.com/css2?family=${familyParam}&display=swap`;
}
