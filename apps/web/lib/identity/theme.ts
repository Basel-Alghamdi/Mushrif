// A user's colours → the CSS variables of globals.css. Whatever she picks, text stays readable: colours that carry white text
// or are used as text are moved (darker, or lighter in the dark mode) until they reach the WCAG AA contrast of 4.5.
import { COLOR_THEMES, DEFAULT_THEME, type Appearance, type ColorTheme, type Library } from "@rasd/schemas";

type Rgb = [number, number, number];
const parse = (hex: string): Rgb => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)) as Rgb;
const toHex = (rgb: number[]) => `#${rgb.map(part => Math.round(Math.min(255, Math.max(0, part))).toString(16).padStart(2, "0")).join("")}`;
/** `share` of `a` over `b` (0–1). */
export const mix = (a: string, b: string, share: number) => { const [x, y] = [parse(a), parse(b)]; return toHex(x.map((part, index) => part * share + y[index] * (1 - share))); };
export const darken = (hex: string, by: number) => mix("#000000", hex, by);

const luminance = (hex: string) => {
  const [r, g, b] = parse(hex).map(part => { const value = part / 255; return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
/** The colour itself when it reads on `on`, else the nearest shade toward `toward` that does. */
export function readable(hex: string, on: string, toward: "#000000" | "#ffffff", ratio = 4.5) {
  for (let step = 0; step <= 20; step += 1) { const shade = mix(toward, hex, step / 20); if (contrast(shade, on) >= ratio) return shade; }
  return toward;
}
/** A background that always carries white text. */
export const fillOf = (hex: string) => readable(hex, "#ffffff", "#000000");

export function themeOf(appearance: Pick<Appearance, "theme" | "primary" | "accent">, library: Pick<Library, "themes">): ColorTheme {
  if (appearance.theme === "custom" && appearance.primary) {
    return { key: "custom", label: "ألواني", primary: appearance.primary, accent: appearance.accent ?? mix(appearance.primary, "#ffffff", 0.5) };
  }
  const theme = [...COLOR_THEMES, ...library.themes].find(item => item.key === appearance.theme) ?? DEFAULT_THEME;
  return appearance.accent && theme.key !== "default" ? { ...theme, accent: appearance.accent } : theme;
}

const SURFACE_DARK = "#18211f";
export type Vars = Record<string, string>;

export function themeVars(theme: ColorTheme, dark: boolean): Vars {
  const { primary, accent } = theme;
  if (!dark) {
    if (theme.key === "default") return {}; // globals.css as it is
    const fill = fillOf(primary);
    const tint = mix(primary, "#ffffff", 0.12);
    return {
      "--primary": primary, "--primary-fill": fill, "--primary-hover": darken(fill, 0.14), "--primary-dark": readable(primary, tint, "#000000", 4.8),
      "--primary-tint": tint, "--primary-soft": mix(primary, "#ffffff", 0.06), "--mint": mix(accent, "#ffffff", 0.75), "--accent": accent,
      "--canvas": theme.tint ?? mix(primary, "#f4f5f5", 0.035), "--brand-ink": mix(primary, "#000000", 0.45), "--deep": mix(primary, "#000000", 0.5),
      "--ring": `${primary}26`, "--brand-line": `${primary}40`, "--brand-line-strong": `${primary}66`, "--shadow-primary": `0 2px 10px ${primary}3d`,
    };
  }
  const tint = mix(primary, SURFACE_DARK, 0.3);
  return {
    "--surface": mix(primary, "#191f1f", 0.05), "--surface-alt": mix(primary, "#212828", 0.07),
    "--primary": readable(primary, SURFACE_DARK, "#ffffff", 3.2), "--primary-fill": fillOf(primary), "--primary-hover": darken(fillOf(primary), 0.16),
    "--primary-dark": readable(primary, tint, "#ffffff", 5), "--primary-tint": tint, "--primary-soft": mix(primary, SURFACE_DARK, 0.16),
    "--mint": readable(accent, SURFACE_DARK, "#ffffff", 6), "--accent": accent, "--canvas": mix(primary, "#0e1413", 0.06), "--deep": mix(primary, "#000000", 0.42),
    "--ring": `${primary}55`, "--brand-line": `${primary}80`, "--brand-line-strong": `${primary}b3`, "--shadow-primary": "none",
  };
}

export const FONT_SCALE: Record<Appearance["font"], number> = { s: 0.93, m: 1, l: 1.12, xl: 1.25 };

/** Everything the page needs to take her look before React runs (the script in app/layout.tsx reads it). */
export type Look = { light: Vars; dark: Vars; mode: Appearance["mode"]; scale: number };
export const LOOK_KEY = "rasd:look";

export function lookOf(appearance: Appearance, library: Pick<Library, "themes">): Look {
  const theme = themeOf(appearance, library);
  return { light: themeVars(theme, false), dark: themeVars(theme, true), mode: appearance.mode, scale: FONT_SCALE[appearance.font] };
}

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;
let applied: string[] = [];

/** Puts a look on the page; null = the platform's own (sign-in pages, signing out). Returns whether it is dark. */
export function applyLook(look: Look | null) {
  const root = document.documentElement;
  const dark = Boolean(look) && (look!.mode === "dark" || (look!.mode === "system" && systemDark()));
  const vars: Vars = look ? { ...(dark ? look.dark : look.light), "--fs": String(look.scale) } : {};
  // The boot script may have set some before this module loaded.
  for (const name of new Set([...applied, ...Array.from(root.style).filter(name => name.startsWith("--"))])) if (!(name in vars)) root.style.removeProperty(name);
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
  applied = Object.keys(vars);
  if (dark) root.dataset.mode = "dark"; else delete root.dataset.mode;
  return dark;
}
export function rememberLook(look: Look | null) {
  try { if (look) localStorage.setItem(LOOK_KEY, JSON.stringify(look)); else localStorage.removeItem(LOOK_KEY); } catch { /* private mode */ }
}

/** Runs in <head>: her last look on this device, before the first paint, on her pages only. */
export const LOOK_SCRIPT = `(function(){try{if(!/^\\/(cluster|district)(\\/|$)/.test(location.pathname))return;var l=JSON.parse(localStorage.getItem("${LOOK_KEY}")||"null");if(!l)return;var r=document.documentElement,d=l.mode==="dark"||(l.mode==="system"&&matchMedia("(prefers-color-scheme: dark)").matches),v=d?l.dark:l.light;for(var k in v)r.style.setProperty(k,v[k]);r.style.setProperty("--fs",l.scale);if(d)r.dataset.mode="dark"}catch(e){}})()`;
