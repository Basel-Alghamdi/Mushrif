"use client";

import { ClipboardList, FolderOpen, House, School, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode, useCallback, useEffect } from "react";
import { BrandMark } from "../brand/brand-mark";
import { Letterhead, LetterheadStrip, MinistryLogo } from "../identity/letterhead";
import { Portrait } from "../identity/pro-card";
import { NotifyContext, useIdentity } from "../identity/provider";
import { useMember } from "./context";
import { displayName } from "./model";
import { SaveIndicator } from "./ui";

type NavItem = { href: string; label: string; icon: LucideIcon };

const NAV: NavItem[] = [
  { href: "/cluster", label: "اليوم", icon: House },
  { href: "/cluster/schools", label: "مدارسي", icon: School },
  { href: "/cluster/files", label: "ملفاتي", icon: FolderOpen },
  { href: "/cluster/reports", label: "تقاريري", icon: ClipboardList },
  { href: "/cluster/profile", label: "بياناتي", icon: UserRound },
];

const isActive = (pathname: string, href: string) =>
  href === "/cluster" ? pathname === "/cluster" : pathname === href || pathname.startsWith(`${href}/`);

export function MemberShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/cluster";
  const { me, ws, saveState, retry, flush, notify } = useMember();
  const { institution, card } = useIdentity().identity;
  const say = useCallback((text: string, tone: "ok" | "error" = "ok") => notify(text, { tone }), [notify]);
  const name = displayName(ws, me.name);

  // Leaving a box sends what she typed right away (the pause timer is only for while she is still typing).
  useEffect(() => {
    const send = (event: FocusEvent) => { if ((event.target as Element | null)?.matches?.("input,textarea")) flush(); };
    document.addEventListener("focusout", send);
    return () => document.removeEventListener("focusout", send);
  }, [flush]);

  return (
    <NotifyContext.Provider value={say}>
    <div className="m-shell">
      <header className="m-top">
        <Link href="/cluster" className="m-brand" aria-label="رَصد — اليوم">
          <BrandMark className="m-brand-mark" />
          <span className="m-brand-name">رَصد</span>
        </Link>
        <span className="m-top-end">
          <SaveIndicator state={saveState} onRetry={retry} />
          {pathname !== "/cluster" && <MinistryLogo institution={institution} className="lh-mini" />}
        </span>
      </header>

      <aside className="m-side" aria-label="القائمة">
        <nav className="m-side-nav">
          {NAV.map(item => (
            <Link key={item.href} href={item.href} className={`m-side-link${isActive(pathname, item.href) ? " is-active" : ""}`}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}>
              <item.icon aria-hidden />{item.label}
            </Link>
          ))}
        </nav>
        <div className="m-side-user">
          <Portrait name={name} photoId={card.photoId} avatarIcon={card.avatarIcon} className="is-small" />
          <span>
            <b>{name}</b>
            <small dir="ltr">{me.email}</small>
          </span>
        </div>
      </aside>

      <main className="m-main" id="main">
        {pathname === "/cluster" ? <Letterhead /> : <LetterheadStrip />}
        {children}
      </main>

      <nav className="m-tabs" aria-label="التنقل">
        {NAV.map(item => (
          <Link key={item.href} href={item.href} className={`m-tab${isActive(pathname, item.href) ? " is-active" : ""}`}
            aria-current={isActive(pathname, item.href) ? "page" : undefined}>
            <item.icon aria-hidden />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
    </NotifyContext.Provider>
  );
}
