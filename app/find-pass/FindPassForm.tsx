"use client";

import { useRef, useState } from "react";
import { send } from "@/lib/post";

export default function FindPassForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    const result = await send("/api/find-pass", Object.fromEntries(new FormData(event.currentTarget)));
    if (result.url) return window.location.assign(result.url);
    setError(result.error);
    sending.current = false;
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <p>Enter the same name and mobile number you registered with.</p>
      <div>
        <label htmlFor="name" className="mb-1 block font-bold">Name</label>
        <input id="name" name="name" required maxLength={60} autoComplete="name" autoCapitalize="words" className="field" />
      </div>
      <div>
        <label htmlFor="phone" className="mb-1 block font-bold">Mobile number</label>
        <input id="phone" name="phone" type="tel" required maxLength={16} autoComplete="tel" className="field" />
      </div>
      {error && <p role="alert" className="alert">{error}</p>}
      <button disabled={busy} className="btn w-full">{busy ? "Searching..." : "Open my pass"}</button>
    </form>
  );
}
