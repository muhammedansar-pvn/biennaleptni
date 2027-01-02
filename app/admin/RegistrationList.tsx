"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import RegistrationForm from "@/components/RegistrationForm";
import { send } from "@/lib/post";
import type { StudentInput } from "@/lib/validate";

type Student = StudentInput & { id: string; regId: string; token: string; entry: string };

export default function RegistrationList({ students }: { students: Student[] }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState("");

  useEffect(() => {
    if (editing) dialog.current?.showModal();
    else dialog.current?.close();
  }, [editing]);

  async function remove(student: Student) {
    if (!confirm(`Delete ${student.name} (${student.regId})? Their pass will stop working. This cannot be undone.`)) return;
    setDeleting(student.id);
    const result = await send(`/api/admin/registrations/${student.id}`, {}, "DELETE");
    setDeleting("");
    if (result.error) alert(result.error);
    router.refresh();
  }

  if (!students.length) return <p className="p-4">No registrations found.</p>;

  return (
    <>
      <ul>
        {students.map((student) => (
          <li key={student.id} className="grid gap-3 border-b border-black p-4 md:grid-cols-[1fr_auto]">
            <div className="[overflow-wrap:anywhere]">
              <p className="text-lg font-bold">{student.name}</p>
              <p>{student.regId} | {student.phone} | {student.class}</p>
              <p>{student.school}</p>
              <p>{student.sector}, {student.unit}</p>
              <p className={student.entry ? "font-bold" : ""}>{student.entry || "Not entered"}</p>
            </div>
            <div className="grid grid-cols-3 gap-2 self-center">
              <a href={`/ticket/${student.token}`} target="_blank" rel="noreferrer" className="btn btn-plain px-4">Pass</a>
              <button onClick={() => setEditing(student)} className="btn btn-plain px-4">Edit</button>
              <button onClick={() => remove(student)} disabled={deleting === student.id} className="btn bg-red px-4">
                {deleting === student.id ? "..." : "Delete"}
              </button>
              {student.entry && (
                <a href={`/api/admin/certificates/${student.id}`} className="btn btn-plain col-span-3 min-h-12 px-4 text-base">Download certificate</a>
              )}
            </div>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} onClose={() => setEditing(null)} aria-label="Edit registration"
        className="m-auto w-[min(32rem,calc(100%-1rem))] border border-black bg-cream p-5 backdrop:bg-black/60">
        {editing && (
          <>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-2xl font-bold">Edit {editing.regId}</h2>
              <button onClick={() => setEditing(null)} className="min-h-12 px-3 font-bold underline">Cancel</button>
            </div>
            <RegistrationForm
              key={editing.id}
              endpoint={`/api/admin/registrations/${editing.id}`}
              method="PATCH"
              initial={editing}
              submitLabel="Save changes"
              confirmText={`Save changes to ${editing.regId}?`}
              onDone={() => {
                setEditing(null);
                router.refresh();
              }}
            />
          </>
        )}
      </dialog>
    </>
  );
}
