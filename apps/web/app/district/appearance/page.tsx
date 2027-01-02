"use client";

import { HeadCardEditor } from "../../../components/district/identity/head-card-editor";
import { AppearanceEditor } from "../../../components/identity/appearance-editor";

export default function HeadAppearancePage() {
  return (
    <div className="d-page">
      <header className="d-page-head"><h1>تخصيص المظهر</h1></header>
      <p className="muted">ترين كل تغيير في الألوان والخلفية مباشرة، ولا يُحفظ حتى تضغطي «حفظ». يظهر لك وحدك.</p>
      <HeadCardEditor />
      <AppearanceEditor />
    </div>
  );
}
