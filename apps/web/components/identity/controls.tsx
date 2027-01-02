"use client";

import { ITEM_COLORS, isHex } from "@rasd/schemas";
import { Check, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { ReactNode, useId, useRef, useState } from "react";
import { errorText } from "../../lib/api";
import { uploadPicture, usePicture, type PicturePurpose } from "../../lib/identity/images";

/** One of a few, side by side. */
export function Choice<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly { key: T; label: string; icon?: ReactNode }[]; onChange: (value: T) => void;
}) {
  return (
    <div className="ctl">
      <span className="field-label">{label}</span>
      <div className="ctl-segments" role="group" aria-label={label}>
        {options.map(option => (
          <button key={option.key} type="button" className={value === option.key ? "is-on" : ""} aria-pressed={value === option.key} onClick={() => onChange(option.key)}>
            {option.icon}{option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Switch({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) {
  return (
    <label className="ctl-switch">
      <span><b>{label}</b>{hint && <small>{hint}</small>}</span>
      <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)} />
      <i aria-hidden />
    </label>
  );
}

export function Range({ label, value, min, max, step = 5, onChange, low, high }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void; low: string; high: string;
}) {
  const id = useId();
  return (
    <div className="ctl">
      <label className="field-label" htmlFor={id}>{label}</label>
      <input id={id} className="ctl-range" type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))} />
      <span className="ctl-range-ends" aria-hidden><small>{low}</small><small>{high}</small></span>
    </div>
  );
}

/** Ready colours and any other one. `onClear`: back to the default colour. */
export function ColorPicker({ label, value, onChange, onClear, clearLabel = "الافتراضي", colors = ITEM_COLORS }: {
  label: string; value: string | null | undefined; onChange: (color: string) => void; onClear?: () => void; clearLabel?: string; colors?: readonly string[];
}) {
  const custom = Boolean(value) && !colors.includes(value!);
  return (
    <div className="ctl" role="group" aria-label={label}>
      <span className="field-label">{label}</span>
      <div className="ctl-colors">
        {onClear && <button type="button" className={`ctl-default${value ? "" : " is-on"}`} aria-pressed={!value} onClick={onClear}>{clearLabel}</button>}
        {colors.map(color => (
          <button key={color} type="button" className="ctl-color" style={{ background: color }} aria-label={`اللون ${color}`} aria-pressed={value === color} onClick={() => onChange(color)}>
            {value === color && <Check aria-hidden />}
          </button>
        ))}
        <label className={`ctl-color is-any${custom ? " is-on" : ""}`} style={custom ? { background: value! } : undefined} title="لون آخر">
          <span className="sr-only">{label}: لون آخر</span>
          <input type="color" value={isHex(value) ? value : "#0f6068"} onChange={event => onChange(event.target.value)} />
        </label>
      </div>
    </div>
  );
}

/** Choose, replace or remove one optional picture. It is made light and uploaded at once; `onChange` gets its id. */
export function PictureField({ label, hint, imageId, purpose, platform, transparent, wide, onChange }: {
  label: string; hint?: string; imageId: string | null; purpose: PicturePurpose; platform?: boolean; transparent?: boolean; wide?: boolean;
  onChange: (id: string | null) => void | Promise<void>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const picture = usePicture(imageId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try { await job(); } catch (reason) { setError(errorText(reason)); } finally { setBusy(false); }
  };
  const choose = (file: File | undefined) => {
    if (input.current) input.current.value = "";
    if (file) void run(async () => { await onChange(await uploadPicture(file, purpose, { platform, transparent })); });
  };
  return (
    <div className="ctl">
      <span className="field-label">{label}</span>
      <div className={`ctl-picture${wide ? " is-wide" : ""}${transparent ? " is-logo" : ""}`}>
        <button type="button" className="ctl-picture-box" onClick={() => input.current?.click()} disabled={busy} aria-label={imageId ? `تغيير ${label}` : `إضافة ${label}`}>
          {busy ? <LoaderCircle className="fb-spin" aria-hidden /> : picture ? <img src={picture} alt="" /> : <ImagePlus aria-hidden />}
        </button>
        <div className="ctl-picture-side">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => input.current?.click()} disabled={busy}>{busy ? "جارٍ الرفع…" : imageId ? "تغيير" : "اختيار صورة"}</button>
          {imageId && <button type="button" className="btn btn-ghost btn-sm fb-danger" disabled={busy} onClick={() => void run(async () => { await onChange(null); })}><Trash2 aria-hidden />إزالة</button>}
          {hint && <small className="field-hint">{hint}</small>}
        </div>
      </div>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/heic,image/heif" hidden onChange={event => choose(event.target.files?.[0])} />
      {error && <p className="field-error" role="alert">{error}</p>}
    </div>
  );
}
