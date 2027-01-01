"use client";

import { useRef, useState } from "react";
import { send } from "@/lib/post";

export default function LoginForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    const result = await send("/api/login", Object.fromEntries(new FormData(event.currentTarget)));
    if (result.url) return window.location.assign(result.url);
    setError(result.error);
    sending.current = false;
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label htmlFor="password" className="mb-1 block font-bold">Password</label>
        <input id="password" name="password" type="password" required autoFocus autoComplete="current-password" className="field" />
      </div>
      {error && <p role="alert" className="alert">{error}</p>}
      <button disabled={busy} className="btn w-full">{busy ? "Logging in..." : "Log in"}</button>
    </form>
  );
}
