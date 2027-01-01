"use client";

import { useEffect, useRef, useState } from "react";
import RegistrationForm from "@/components/RegistrationForm";
import type { CheckInResult, StaffStudent } from "@/lib/checkin";
import { send } from "@/lib/post";

type Notice = { kind: "success" | "error" | "info"; text: string; student?: StaffStudent };

export default function CounterDesk() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ query: string; students: StaffStudent[]; more: boolean } | null>(null);
  const [searchError, setSearchError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirming, setConfirming] = useState<StaffStudent | null>(null);
  const [registering, setRegistering] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const sending = useRef(false);
  const box = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const text = query.trim();
  const ready = text.length >= 2;

  useEffect(() => {
    if (text.length < 2) {
      setResults(null);
      setSearchError("");
      return;
    }
    let current = true; // ignores answers that arrive after the text has changed
    const timer = setTimeout(async () => {
      const result = await send("/api/staff/search", { query: text });
      if (!current) return;
      setSearchError(result.error ?? "");
      setResults(result.error ? null : { query: text, ...result });
    }, 250);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [text, refresh]);

  useEffect(() => {
    if (confirming) dialog.current?.showModal();
    else dialog.current?.close();
  }, [confirming]);

  function reset() {
    setQuery("");
    setResults(null);
    setRegistering(false);
    setTimeout(() => box.current?.focus());
  }

  function finish(result: CheckInResult) {
    if (result.status === "ok") {
      setNotice({ kind: "success", text: "Checked in", student: result.student });
      return reset();
    }
    setNotice({
      kind: "error",
      text: result.status === "already"
        ? `${result.student.name}: already entered at ${result.student.enteredText}`
        : "This registration no longer exists.",
    });
    setRefresh((n) => n + 1);
  }

  /** Runs one action at a time, so a double tap sends one request. */
  async function once(action: () => Promise<void>) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    await action();
    sending.current = false;
    setBusy(false);
  }

  const confirmCheckIn = () =>
    once(async () => {
      const result = await send("/api/staff/checkin", { id: confirming!.id });
      dialog.current?.close(); // close first, or it takes the focus back from the search box
      setConfirming(null);
      if (result.error) setNotice({ kind: "error", text: result.error });
      else finish(result);
    });

  const undo = (student: StaffStudent) =>
    once(async () => {
      if (!confirm(`Undo the check-in of ${student.name} (${student.regId})?`)) return;
      const result = await send("/api/staff/undo", { id: student.id, enteredAt: student.enteredAt });
      setNotice(result.error
        ? { kind: "error", text: result.error }
        : { kind: "info", text: `Check-in undone for ${student.name} (${student.regId}).` });
      setRefresh((n) => n + 1);
      box.current?.focus();
    });

  return (
    <>
      <label htmlFor="search" className="mb-1 block font-bold">Name, phone or ID</label>
      <input
        ref={box}
        id="search"
        type="search"
        autoFocus
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={60}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setRegistering(false);
          if (event.target.value) setNotice(null);
        }}
        className="field min-h-16 text-2xl"
      />

      <div aria-live="polite">
        {notice && (
          <div className={`mt-4 flex items-center justify-between gap-4 border border-black p-4 ${
            notice.kind === "success" ? "bg-green text-white" : notice.kind === "error" ? "bg-red font-bold text-white" : "bg-white"
          }`}>
            <div className="[overflow-wrap:anywhere]">
              {notice.text}
              {notice.student && (
                <>
                  <p className="text-2xl font-bold">{notice.student.name}</p>
                  <p>{notice.student.regId}, {notice.student.enteredText}</p>
                </>
              )}
            </div>
            {notice.student && (
              <button onClick={() => undo(notice.student!)} disabled={busy} className="btn btn-plain shrink-0">Undo</button>
            )}
          </div>
        )}
        {searchError && <p className="alert mt-4">{searchError}</p>}
        {ready && !searchError && results?.query !== text && <p className="mt-4">Searching...</p>}
        {results?.query === text && !registering && results.students.length === 0 && (
          <p className="mt-4 text-lg font-bold">No student found for &ldquo;{text}&rdquo;.</p>
        )}
      </div>

      {results && ready && !registering && (
        <>
          <ul className="mt-4 border-t border-black">
            {results.students.map((student) => (
              <li key={student.id} className="grid gap-3 border-x border-b border-black p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <div className="[overflow-wrap:anywhere]">
                  <p className="text-xl font-bold">{student.name}</p>
                  <p>{student.school}</p>
                  <p>{student.class}, {student.sector}</p>
                  <p>{student.regId}, phone ending <strong>{student.phoneEnd}</strong></p>
                </div>
                {student.enteredAt ? (
                  <div className="flex items-center justify-between gap-4">
                    <strong>Entered at {student.enteredText}</strong>
                    <button onClick={() => undo(student)} disabled={busy} className="min-h-12 px-2 underline">Undo</button>
                  </div>
                ) : (
                  <button onClick={() => setConfirming(student)} disabled={busy} className="btn min-h-16 text-xl">Check in</button>
                )}
              </li>
            ))}
          </ul>
          {results.more && <p className="mt-3">Only the first 20 are shown. Type more to narrow the list.</p>}
          {results.query === text && (
            <button onClick={() => { setRegistering(true); setNotice(null); }}
              className={`btn mt-4 w-full ${results.students.length ? "btn-plain" : ""}`}>
              {results.students.length ? "Not in this list? Register now" : "Register now"}
            </button>
          )}
        </>
      )}

      {registering && (
        <section className="mt-6 border-t border-black pt-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-2xl font-bold">Register and check in</h2>
            <button onClick={() => setRegistering(false)} className="min-h-12 px-2 font-bold underline">Cancel</button>
          </div>
          <RegistrationForm
            endpoint="/api/staff/spot"
            initial={/\d/.test(text) ? { phone: /[a-z]/i.test(text) ? "" : text } : { name: text }}
            submitLabel="Register and check in"
            onDone={(result) => {
              if (result.status !== "duplicate") return finish(result);
              setNotice({ kind: "info", text: "This student is already registered. Check them in below." });
              setRegistering(false);
              setQuery(result.student.regId);
            }}
          />
        </section>
      )}

      <dialog ref={dialog} onClose={() => setConfirming(null)} aria-label="Confirm check-in"
        className="m-auto w-[min(32rem,calc(100%-1rem))] border border-black bg-cream p-5 backdrop:bg-black/60">
        {confirming && (
          <>
            <p>Check in this student?</p>
            <p className="my-3 text-3xl font-bold [overflow-wrap:anywhere]">{confirming.name}</p>
            <p>{confirming.school}</p>
            <p>{confirming.regId}, phone ending <strong>{confirming.phoneEnd}</strong></p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button onClick={() => setConfirming(null)} disabled={busy} className="btn btn-plain min-h-16">Cancel</button>
              <button onClick={confirmCheckIn} disabled={busy} autoFocus className="btn min-h-16">{busy ? "Please wait..." : "Yes, check in"}</button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
