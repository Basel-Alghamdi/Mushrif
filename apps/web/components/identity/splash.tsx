import { DEFAULT_LETTERHEAD } from "@rasd/schemas";

/** شاشة الافتتاح: shown only while the page really loads — it never makes anyone wait. */
export function Splash({ text }: { text: string }) {
  return (
    <div className="splash" role="status">
      <div className="splash-logos">
        <img className="lh-ministry for-light" src="/brand/moe-logo.png" alt="وزارة التعليم" width={110} height={84} />
        <img className="lh-ministry for-dark" src="/brand/moe-logo-white.svg" alt="" aria-hidden width={108} height={84} />
        <i aria-hidden />
        <img className="splash-mark" src="/logo.svg" alt="رَصد" width={72} height={72} />
      </div>
      <b>رَصد</b>
      <p>منصة الملفات الإشرافية</p>
      <span className="splash-bar" aria-hidden><i /></span>
      <small>{text}</small>
      <span className="sr-only">{DEFAULT_LETTERHEAD[1]}</span>
    </div>
  );
}
