"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/post";

type Props = {
  status: "soon" | "open" | "closed";
  summary: string;
  start: string;
  end: string;
  templateMissing: boolean;
  /** Sectors with checked-in students. */
  sectors: { name: string; entered: number }[];
};

export default function CertificatePanel({ status, summary, start, end, templateMissing, sectors }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});
  const [sector, setSector] = useState("");
  const total = sectors.reduce((sum, item) => sum + item.entered, 0);

  async function save(body: object, ok: string) {
    if (busy) return;
    setBusy(true);
    setMessage({});
    const result = await send("/api/admin/certificate-window", body);
    setBusy(false);
    setMessage(result.error ? { error: result.error } : { ok });
    router.refresh();
  }

  return (
    <section aria-labelledby="certificates" className="space-y-4 border-b border-black p-4">
      <h2 id="certificates" className="text-xl font-bold">Certificates</h2>
      {templateMissing && (
        <p role="alert" className="alert">
          The template is missing, so certificates use a plain placeholder. Add public/certificate-template.png and deploy again.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>Student download is <strong>{status === "open" ? "open" : "closed"}</strong>. {summary}</p>
        {status === "open" ? (
          <button disabled={busy} className="btn bg-red"
            onClick={() => confirm("Close certificate download for students now?") && save({ action: "close" }, "Download closed.")}>
            Close now
          </button>
        ) : (
          <button disabled={busy} className="btn"
            onClick={() => confirm("Let checked-in students download certificates now?") && save({ action: "open" }, "Download opened.")}>
            Open now
          </button>
        )}
      </div>

      <form
        key={`${start}|${end}`}
        className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          save({ action: "schedule", ...Object.fromEntries(new FormData(event.currentTarget)) }, "Times saved.");
        }}
      >
        <label className="font-bold">Start (Indian time)
          <input type="datetime-local" name="start" defaultValue={start} className="field mt-1 min-w-0 appearance-none font-normal" />
        </label>
        <label className="font-bold">End (Indian time)
          <input type="datetime-local" name="end" defaultValue={end} className="field mt-1 min-w-0 appearance-none font-normal" />
        </label>
        <button disabled={busy} className="btn btn-plain">{busy ? "Saving..." : "Save times"}</button>
      </form>
      <p role="status" className={message.error ? "font-bold text-red" : "font-bold"}>{message.error ?? message.ok}</p>

      <div className="grid gap-3 border-t border-black pt-4 sm:grid-cols-[1fr_auto_auto]">
        <select value={sector} onChange={(event) => setSector(event.target.value)} aria-label="Sector for certificates" className="field">
          <option value="">All sectors ({total} checked in)</option>
          {sectors.map((item) => <option key={item.name} value={item.name}>{item.name} ({item.entered})</option>)}
        </select>
        {total > 0 ? (
          <a href={`/api/admin/certificates${sector ? `?${new URLSearchParams({ sector })}` : ""}`} className="btn">Download all</a>
        ) : (
          <button disabled className="btn">Download all</button>
        )}
        <a href="/api/admin/certificates?preview=1" target="_blank" className="btn btn-plain">Preview</a>
      </div>
      <p className="text-sm">&ldquo;Download all&rdquo; is one PDF with a page for each checked-in student. It works even when student download is closed.</p>
    </section>
  );
}
