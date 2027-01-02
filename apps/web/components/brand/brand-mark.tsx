"use client";

import { useContext } from "react";
import { logoUrl } from "../../lib/identity/images";
import { IdentityContext } from "../identity/provider";

/** The رَصد logo on its tile; the tile's size and look come from `className` (lg-mark, m-brand-mark, d-brand-tile). */
export function BrandMark({ className }: { className: string }) {
  const logo = useContext(IdentityContext)?.identity.institution.platformLogoId;
  return <span className={className} aria-hidden><img src={logo ? logoUrl(logo) : "/logo.svg"} alt="" /></span>;
}
