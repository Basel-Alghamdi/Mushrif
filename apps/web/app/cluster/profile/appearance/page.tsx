"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { AppearanceEditor } from "../../../../components/identity/appearance-editor";
import { useMember } from "../../../../components/member/context";

export default function AppearancePage() {
  const { ws } = useMember();
  return (
    <div className="m-page">
      <Link href="/cluster/profile" className="m-back"><ArrowRight aria-hidden />بياناتي</Link>
      <header className="m-head">
        <h1>تخصيص المظهر</h1>
        <p className="m-status">ترين كل تغيير مباشرة، ولا يُحفظ حتى تضغطي «حفظ». يظهر لك وحدك على كل أجهزتك.</p>
      </header>
      <AppearanceEditor folders={ws.folders} />
    </div>
  );
}
