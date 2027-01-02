"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function RefreshButton() {
  const router = useRouter();
  const [loading, start] = useTransition();
  return (
    <button onClick={() => start(() => router.refresh())} disabled={loading} className="btn btn-plain">
      {loading ? "Loading..." : "Refresh"}
    </button>
  );
}

export function SectorPicker({ sector, options }: { sector: string; options: string[] }) {
  const router = useRouter();
  const [chosen, setChosen] = useState(sector);
  const [loading, start] = useTransition();
  return (
    <div>
      <label htmlFor="sector" className="mb-1 block font-bold">Sector</label>
      <select
        id="sector"
        value={chosen}
        className="field"
        onChange={(event) => {
          const next = event.target.value;
          setChosen(next);
          start(() => router.replace(`/admin/reports?${new URLSearchParams({ sector: next })}`, { scroll: false }));
        }}
      >
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
      {loading && <p role="status" className="mt-1">Loading...</p>}
    </div>
  );
}
