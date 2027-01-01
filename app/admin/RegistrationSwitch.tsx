"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/post";

export default function RegistrationSwitch({ open }: { open: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (!confirm(open ? "Close online registration? Counter staff can still register students." : "Open online registration?")) return;
    setBusy(true);
    const result = await send("/api/admin/settings", { registrationOpen: !open });
    setBusy(false);
    if (result.error) return alert(result.error);
    router.refresh();
  }

  return (
    <div className="flex items-center justify-between gap-3">
      <span>Online registration is <strong>{open ? "open" : "closed"}</strong></span>
      <button onClick={toggle} disabled={busy} className="btn">{busy ? "Saving..." : open ? "Close" : "Open"}</button>
    </div>
  );
}
