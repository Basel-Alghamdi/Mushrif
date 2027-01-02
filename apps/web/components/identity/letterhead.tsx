"use client";

import type { Institution } from "@rasd/schemas";
import { logoUrl } from "../../lib/identity/images";
import { useIdentity } from "./provider";

/** شعار وزارة التعليم as the ministry publishes it: in colour on light pages, its white version on dark ones. */
export function MinistryLogo({ institution, onDark = false, className = "" }: { institution: Institution; onDark?: boolean; className?: string }) {
  if (institution.ministryLogoId) return <img className={`lh-ministry is-custom ${className}`} src={logoUrl(institution.ministryLogoId)} alt="شعار وزارة التعليم" />;
  if (onDark) return <img className={`lh-ministry ${className}`} src="/brand/moe-logo-white.svg" alt="شعار وزارة التعليم" width={108} height={84} />;
  return (
    <>
      <img className={`lh-ministry for-light ${className}`} src="/brand/moe-logo.png" alt="شعار وزارة التعليم" width={110} height={84} />
      <img className={`lh-ministry for-dark ${className}`} src="/brand/moe-logo-white.svg" alt="" aria-hidden width={108} height={84} />
    </>
  );
}

export function PlatformLogo({ institution, className = "" }: { institution: Institution; className?: string }) {
  return <img className={`lh-platform ${className}`} src={institution.platformLogoId ? logoUrl(institution.platformLogoId) : "/logo.svg"} alt="شعار منصة رَصد" width={64} height={64} />;
}

/** الترويسة الرسمية: the ministry's logo, the letterhead, and رَصد's logo in balance. Nothing of the user's look changes it. */
export function LetterheadView({ institution, formal = false }: { institution: Institution; formal?: boolean }) {
  const { lines } = institution;
  return (
    <header className={`lh${formal ? " is-formal" : ""}`}>
      <span className="lh-logo"><MinistryLogo institution={institution} onDark={formal} /></span>
      <p className="lh-lines">{lines.map((line, index) => <span key={index} className={index === lines.length - 1 && index > 0 ? "is-scope" : undefined}>{line}</span>)}</p>
      <span className="lh-logo is-platform"><PlatformLogo institution={institution} /><b>رَصد</b></span>
    </header>
  );
}

export function Letterhead({ formal }: { formal?: boolean }) {
  return <LetterheadView institution={useIdentity().identity.institution} formal={formal} />;
}

/** The same letterhead in one quiet line, on the pages inside. */
export function LetterheadStrip() {
  const { institution } = useIdentity().identity;
  return <p className="lh-strip" aria-label={institution.lines.join("، ")}>{institution.lines.map((line, index) => <span key={index}>{line}</span>)}</p>;
}
