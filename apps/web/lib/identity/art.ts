// The ready-made backgrounds and the occasions' ornaments, drawn as tiny SVGs in the colours asked for: nothing to download,
// sharp on every screen, and always in tune with the chosen theme.
import type { CSSProperties } from "react";

type Draw = (color: string) => { width: number; height: number; body: string; scene?: boolean };
const star = (cx: number, cy: number, r: number) => `<rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}"/><rect x="${cx - r}" y="${cy - r}" width="${2 * r}" height="${2 * r}" transform="rotate(45 ${cx} ${cy})"/>`;
const outline = (color: string, width: number, body: string) => `<g fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;
const solid = (color: string, body: string) => `<g fill="${color}">${body}</g>`;
const palm = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0C-5-34-3-66 4-96l6 1C4-64 3-32 5 0z"/>${[-160, -130, -95, -60, -30, 5, -190]
  .map(angle => `<path transform="translate(7 -97) rotate(${angle})" d="M0 0C14-13 38-13 56 2 38-4 16 0 0 0z"/>`).join("")}</g>`;
const lantern = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-40v14M-8-20L0-28l8 8M-10-20h20l4 10-4 24h-20l-4-24zM-7 14h14l3 8h-20zM0-20v34"/></g>`;
const book = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-10C-8-18-22-18-30-14V12c8-4 22-4 30 4 8-8 22-8 30-4v-26C22-18 8-18 0-10zM0-10v26"/></g>`;

const DRAWINGS: Record<string, Draw> = {
  dots: c => ({ width: 44, height: 44, body: solid(c, `<circle cx="6" cy="6" r="3.4"/><circle cx="28" cy="6" r="2"/><circle cx="17" cy="17" r="2.6"/><circle cx="39" cy="17" r="1.4"/><circle cx="6" cy="28" r="2"/><circle cx="28" cy="28" r="3"/><circle cx="17" cy="39" r="1.4"/><circle cx="39" cy="39" r="2.2"/>`) }),
  lines: c => ({ width: 32, height: 32, body: outline(c, 1, `<path d="M-8 24L24-8M0 40L40 0M-8 8L8-8"/>`) }),
  hexagons: c => ({ width: 56, height: 100, body: outline(c, 1.6, `<path d="M28 66L0 50V16L28 0l28 16v34zM28 66v34"/>`) }),
  mosaic: c => ({ width: 88, height: 88, body: outline(c, 1.4, `${star(44, 44, 16)}<path d="M0 0l21 21M88 0L67 21M0 88l21-21M88 88L67 67M44 0v21M44 88V67M0 44h21M88 44H67"/>`) }),
  stars: c => ({ width: 92, height: 92, body: outline(c, 1.5, `${star(24, 24, 11)}${star(70, 70, 7)}`) + solid(c, `<circle cx="70" cy="24" r="1.8"/><circle cx="24" cy="70" r="1.8"/>`) }),
  najdi: c => ({ width: 64, height: 76, body: solid(c, `<path d="M4 20L16 2l12 18zM36 20L48 2l12 18zM20 58L32 40l12 18zM-12 58L0 40l12 18zM52 58L64 40l12 18z"/>`) + outline(c, 1.4, `<path d="M0 28h64M0 66h64"/>`) }),
  arches: c => ({ width: 84, height: 104, body: outline(c, 1.5, `<path d="M8 104V52C8 30 26 18 42 6c16 12 34 24 34 46v52M20 104V56c0-16 11-24 22-33 11 9 22 17 22 33v48"/>`) + solid(c, `<circle cx="42" cy="60" r="2.4"/>`) }),
  sadu: c => ({ width: 72, height: 84, body: solid(c, `<path d="M0 22L12 8l12 14zM24 22L36 8l12 14zM48 22L60 8l12 14zM0 26l12 14 12-14zM24 26l12 14 12-14zM48 26l12 14 12-14z"/><path d="M12 56l9 9-9 9-9-9zM36 56l9 9-9 9-9-9zM60 56l9 9-9 9-9-9z"/>`) + outline(c, 1.6, `<path d="M0 3h72M0 46h72M0 50h72M0 80h72"/>`) }),
  qatt: c => ({ width: 80, height: 80, body: outline(c, 2, `<path d="M0 14L10 4l10 10L30 4l10 10L50 4l10 10L70 4l10 10M0 24l10-10 10 10 10-10 10 10 10-10 10 10 10-10 10 10"/><path d="M0 74h80"/>`) + solid(c, `<path d="M20 34l14 16-14 16L6 50zM60 34l14 16-14 16-14-16z"/><path d="M40 42l5 8-5 8-5-8z"/>`) }),
  waves: c => ({ width: 160, height: 44, body: outline(c, 1.6, `<path d="M0 12c20 0 20-9 40-9s20 9 40 9 20-9 40-9 20 9 40 9M0 34c20 0 20-9 40-9s20 9 40 9 20-9 40-9 20 9 40 9"/>`) }),
  books: c => ({ width: 168, height: 120, body: outline(c, 1.8, book(44, 34, 1) + book(128, 88, 0.8)) + solid(c, `<circle cx="120" cy="24" r="2"/><circle cx="40" cy="92" r="2"/>`) }),
  lanterns: c => ({ width: 180, height: 132, body: outline(c, 1.8, lantern(40, 46, 1) + lantern(128, 40, 0.75)) + solid(c, `<circle cx="84" cy="26" r="1.8"/><circle cx="88" cy="96" r="2.2"/><circle cx="160" cy="100" r="1.6"/><circle cx="16" cy="112" r="1.6"/>`) }),
  crescent: c => ({ width: 190, height: 150, body: solid(c, `<path d="M58 22a34 34 0 1 0 22 58A28 28 0 1 1 58 22z"/><circle cx="130" cy="30" r="2"/><circle cx="160" cy="76" r="2.6"/><circle cx="112" cy="116" r="2"/>`) + outline(c, 1.4, star(146, 116, 7)) }),
  dunes: c => ({ width: 1200, height: 260, scene: true, body: `<g fill="${c}"><path fill-opacity=".45" d="M0 150c180-70 330-60 520 0s420 40 680-50v160H0z"/><path fill-opacity=".6" d="M0 200c240-70 420-20 640 0s380-30 560-60v120H0z"/><path d="M0 236c260-40 460-10 700 0s340-10 500-30v54H0z"/></g>` }),
  palms: c => ({ width: 1200, height: 240, scene: true, body: `<g fill="${c}">${palm(120, 228, 1.5)}${palm(230, 232, 1)}${palm(980, 230, 1.7)}${palm(1100, 232, 1.1)}${palm(880, 234, 0.8)}<path d="M0 226c300-18 600-4 1200-2v16H0z"/></g>` }),
  shapes: c => ({ width: 1200, height: 800, scene: true, body: `<g fill="${c}"><circle cx="140" cy="660" r="240" fill-opacity=".5"/><circle cx="1090" cy="140" r="200" fill-opacity=".6"/><path fill-opacity=".45" d="M560 800c40-180 240-220 420-160 90 30 170 20 220-40v200z"/><circle cx="720" cy="90" r="60" fill-opacity=".4"/></g>` }),
  paper: c => ({ width: 12, height: 12, body: solid(c, `<circle cx="2" cy="2" r=".8"/><circle cx="8" cy="8" r=".8"/>`) }),
};

const cache = new Map<string, CSSProperties>();

/** An ornament in one colour (8-digit hex sets its strength). */
export function ornament(key: string, color: string): CSSProperties {
  const id = `${key}|${color}`;
  const known = cache.get(id);
  if (known) return known;
  const draw = DRAWINGS[key];
  if (!draw) return {};
  const { width, height, body, scene } = draw(color);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"${scene ? ` preserveAspectRatio="xMidYMax slice"` : ""}>${body}</svg>`;
  const style: CSSProperties = {
    backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
    ...(scene ? { backgroundSize: key === "shapes" ? "cover" : "max(100%, 720px) auto", backgroundPosition: "center bottom", backgroundRepeat: "no-repeat" } : { backgroundRepeat: "repeat" }),
  };
  if (cache.size > 300) cache.clear();
  cache.set(id, style);
  return style;
}

/** A ready-made page background in the theme's colours. */
export function backdrop(key: string, primary: string, accent: string): CSSProperties {
  switch (key) {
    case "dawn": return { backgroundImage: `linear-gradient(200deg, ${accent}73, ${primary}1f 45%, transparent 80%)` };
    case "mist": return { backgroundImage: `radial-gradient(60% 50% at 85% 10%, ${accent}80, transparent), radial-gradient(55% 50% at 10% 90%, ${primary}33, transparent)` };
    case "solid": return { backgroundColor: `${accent}40` };
    case "solid-deep": return { backgroundColor: `${primary}33` };
    case "edge": return { backgroundImage: `linear-gradient(180deg, ${primary}38, transparent 260px)` };
    case "paper": return ornament(key, `${primary}2e`);
    case "dunes": case "palms": case "shapes": return ornament(key, `${primary}33`);
    default: return ornament(key, `${primary}2b`);
  }
}
