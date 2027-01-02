"use client";

import {
  DEFAULT_APPEARANCE, DEFAULT_LETTERHEAD, DEFAULT_PHRASES, EMPTY_CARD, EMPTY_LIBRARY, riyadhDate,
  type Appearance, type Identity, type ProfessionalCard,
} from "@rasd/schemas";
import { createContext, CSSProperties, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../lib/api";
import { backdrop } from "../../lib/identity/art";
import { usePicture } from "../../lib/identity/images";
import { applyLook, lookOf, rememberLook, themeOf } from "../../lib/identity/theme";
import { enforceSessionOnly, supabase } from "../../lib/supabase";

/** What the pages show until the answer arrives, or if it never does: the platform works without this layer. */
const BASIC: Identity = {
  today: riyadhDate(), institution: { lines: DEFAULT_LETTERHEAD, ministryLogoId: null, platformLogoId: null }, statement: { vision: "", mission: "", values: "" },
  years: [], occasion: null, announcements: [], phrases: DEFAULT_PHRASES, library: EMPTY_LIBRARY, appearance: DEFAULT_APPEARANCE, card: EMPTY_CARD, admin: false,
};

type Value = {
  identity: Identity;
  ready: boolean;
  /** Her look as the page shows it now: the draft she is trying, or the saved one. */
  appearance: Appearance;
  /** «معاينة»: shows a look without saving it; null goes back to the saved one. */
  tryOut: (appearance: Appearance | null) => void;
  /** Saves parts of her look (shown at once; put back if the server refuses). */
  saveAppearance: (parts: Partial<Appearance>) => Promise<void>;
  resetAppearance: () => Promise<void>;
  saveCard: (parts: Partial<ProfessionalCard>) => Promise<void>;
  reload: () => Promise<void>;
};

export const IdentityContext = createContext<Value | null>(null);
export function useIdentity() {
  const value = useContext(IdentityContext);
  if (!value) throw new Error("useIdentity must be used inside <IdentityProvider>");
  return value;
}

const REFRESH_AFTER_MS = 5 * 60_000;

/** Loads the three layers of the identity beside the page's own data, and keeps her look on the page. */
export function IdentityProvider({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState<Identity | null>(null);
  const [draft, setDraft] = useState<Appearance | null>(null);
  const latest = useRef<Identity | null>(null);
  const loadedAt = useRef(0);
  const saving = useRef<Promise<unknown>>(Promise.resolve());
  const busy = useRef(0);

  const put = useCallback((change: (identity: Identity) => Identity) => {
    latest.current = change(latest.current ?? BASIC);
    setLoaded(latest.current);
  }, []);

  const reload = useCallback(async () => {
    const answer = await api.get<Identity>("/identity");
    if (busy.current) return; // a change of hers is on its way: what it returns is newer
    loadedAt.current = Date.now();
    put(() => answer);
  }, [put]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      await enforceSessionOnly();
      const { data } = await supabase.auth.getSession();
      if (data.session && !cancelled) await reload();
    };
    load().catch(() => { /* the basic identity stays; asked again below */ });
    // The date, the occasion and the messages change at midnight in Riyadh, also on a page left open.
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      if (latest.current?.today === riyadhDate() && Date.now() - loadedAt.current < REFRESH_AFTER_MS) return;
      load().catch(() => {});
    };
    const midnight = window.setInterval(() => { if (latest.current?.today !== riyadhDate()) refresh(); }, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { cancelled = true; window.clearInterval(midnight); document.removeEventListener("visibilitychange", refresh); };
  }, [reload]);

  const identity = loaded ?? BASIC;
  const appearance = draft ?? identity.appearance;
  const { library } = identity;

  // Until the answer arrives the look remembered on this device (app/layout.tsx) stays on the page.
  const ready = loaded !== null;
  useEffect(() => {
    if (!ready && !draft) return;
    const look = lookOf(appearance, library);
    applyLook(look);
    if (!draft) rememberLook(look);
    if (appearance.mode !== "system") return;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => applyLook(look);
    query.addEventListener("change", follow);
    return () => query.removeEventListener("change", follow);
  }, [ready, draft, appearance, library]);
  useEffect(() => () => { applyLook(null); }, []);

  /** One change at a time, in the order she made them. */
  const change = useCallback(<T,>(send: () => Promise<T>, undo: () => void): Promise<T> => {
    busy.current += 1;
    const run = async () => { try { return await send(); } catch (error) { undo(); throw error; } finally { busy.current -= 1; } };
    const next = saving.current.then(run, run);
    saving.current = next.catch(() => {});
    return next;
  }, []);

  const saveAppearance = useCallback(async (parts: Partial<Appearance>) => {
    const before = latest.current?.appearance ?? DEFAULT_APPEARANCE;
    const old = Object.fromEntries(Object.keys(parts).map(key => [key, before[key as keyof Appearance]]));
    put(now => ({ ...now, appearance: { ...now.appearance, ...parts } }));
    await change(() => api.patch<Appearance>("/me/appearance", parts), () => put(now => ({ ...now, appearance: { ...now.appearance, ...old } })));
  }, [change, put]);

  const resetAppearance = useCallback(async () => {
    const before = latest.current?.appearance ?? DEFAULT_APPEARANCE;
    put(now => ({ ...now, appearance: DEFAULT_APPEARANCE }));
    await change(() => api.del("/me/appearance"), () => put(now => ({ ...now, appearance: before })));
  }, [change, put]);

  const saveCard = useCallback(async (parts: Partial<ProfessionalCard>) => {
    const card = await change(() => api.patch<ProfessionalCard>("/me/card", parts), () => {});
    put(now => ({ ...now, card }));
  }, [change, put]);

  const value = useMemo<Value>(() => ({ identity, ready, appearance, tryOut: setDraft, saveAppearance, resetAppearance, saveCard, reload }),
    [identity, ready, appearance, saveAppearance, resetAppearance, saveCard, reload]);

  return (
    <IdentityContext.Provider value={value}>
      <Backdrop appearance={appearance} identity={identity} />
      {children}
    </IdentityContext.Provider>
  );
}

/** Her page background, behind everything. Its strength is capped so that text on the page always reads well. */
function Backdrop({ appearance, identity }: { appearance: Appearance; identity: Identity }) {
  const { kind, preset, imageId, opacity, brightness } = appearance.background;
  const picture = usePicture(kind === "image" ? imageId : null);
  const theme = themeOf(appearance, identity.library);
  if (kind === "none" || (kind === "image" && !picture)) return null;
  const style: CSSProperties = kind === "image"
    ? { backgroundImage: `url("${picture}")`, backgroundSize: "cover", backgroundPosition: "center", opacity: opacity / 100 * 0.34 }
    : { ...backdrop(preset!, theme.primary, theme.accent), opacity: opacity / 100 };
  return <div className="id-backdrop" style={{ ...style, filter: brightness === 100 ? undefined : `brightness(${brightness / 100})` }} aria-hidden />;
}

// ───────── short messages, from whichever workspace the page is in ─────────
type Notify = (text: string, tone?: "ok" | "error") => void;
export const NotifyContext = createContext<Notify>(() => {});
export const useNotify = () => useContext(NotifyContext);
