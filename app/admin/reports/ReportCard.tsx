"use client";

import { useEffect, useRef, useState } from "react";

/** WhatsApp publishes no exact limit, so this is deliberately cautious. Longer reports are copied instead. */
const MAX_LINK = 2000;

type Props = { id: string; title: string; text: string; children?: React.ReactNode };

export default function ReportCard({ id, title, text, children }: Props) {
  const preview = useRef<HTMLPreElement>(null);
  const [message, setMessage] = useState("");
  const link = `https://wa.me/?text=${encodeURIComponent(text)}`;

  useEffect(() => setMessage(""), [text]);

  async function copy(done: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(done);
    } catch {
      // Copying is blocked in some in-app browsers: select the text so it can be copied by hand.
      window.getSelection()?.selectAllChildren(preview.current!);
      setMessage("Could not copy automatically. The text is selected: copy it, then paste it in WhatsApp.");
    }
  }

  return (
    <section aria-labelledby={`${id}-title`} className="space-y-4 border-b border-black p-4">
      <h2 id={`${id}-title`} className="text-xl font-bold">{title}</h2>
      {children}
      <pre ref={preview} data-report={id} tabIndex={0}
        className="max-h-96 overflow-y-auto border border-black bg-white p-3 font-sans whitespace-pre-wrap [overflow-wrap:anywhere]">{text}</pre>
      <div className="grid gap-3 sm:grid-cols-2">
        {link.length <= MAX_LINK ? (
          <a href={link} target="_blank" rel="noopener noreferrer" className="btn">Share on WhatsApp</a>
        ) : (
          <button onClick={() => copy("Copied. Paste it in WhatsApp")} className="btn">Share on WhatsApp</button>
        )}
        <button onClick={() => copy("Copied")} className="btn btn-plain">Copy text</button>
      </div>
      <p role="status" className="font-bold empty:hidden">{message}</p>
    </section>
  );
}
