"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { send } from "@/lib/post";
import { CLASSES, FIELDS, SECTORS, validateStudent, type Errors, type Field, type StudentInput } from "@/lib/validate";

const LABELS: Record<Field, [label: string, props?: React.ComponentProps<"input">]> = {
  name: ["Name (in English)", { autoComplete: "name", autoCapitalize: "words", maxLength: 60 }],
  phone: ["Mobile number", { type: "tel", autoComplete: "tel", inputMode: "tel", maxLength: 16 }],
  school: ["School", { autoCapitalize: "words", maxLength: 80 }],
  class: ["Class"],
  sector: ["Sector"],
  unit: ["Unit", { autoCapitalize: "words", maxLength: 40 }],
};

const OPTIONS: Partial<Record<Field, string[]>> = { class: CLASSES, sector: SECTORS };

type Props = {
  endpoint: string;
  method?: string;
  initial?: Partial<StudentInput>;
  submitLabel: string;
  /** Asks this question before sending. */
  confirmText?: string;
  /** Called after success. The button stays busy until the promise settles. */
  onDone: (result: any) => void | Promise<void>;
};

export default function RegistrationForm({ endpoint, method, initial, submitLabel, confirmText, onDone }: Props) {
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState("");
  const [duplicate, setDuplicate] = useState(false);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false); // blocks a second tap before React re-renders

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    const { data, errors, ok } = validateStudent(Object.fromEntries(new FormData(form)));
    setErrors(errors);
    setMessage("");
    setDuplicate(false);
    if (!ok) {
      const first = FIELDS.find((field) => errors[field])!;
      (form.elements.namedItem(first) as HTMLElement).focus();
      return;
    }
    if (confirmText && !confirm(confirmText)) return;

    sending.current = true;
    setBusy(true);
    const result = await send(endpoint, data, method);
    if (result.error) {
      setErrors(result.errors ?? {});
      setMessage(result.error);
      setDuplicate(Boolean(result.duplicate));
    } else {
      await onDone(result);
    }
    sending.current = false;
    setBusy(false);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {FIELDS.map((field) => {
        const [label, props] = LABELS[field];
        const options = OPTIONS[field];
        const saved = initial?.[field] ?? "";
        const unlisted = Boolean(options && saved && !options.includes(saved));
        const common = {
          id: field,
          name: field,
          defaultValue: unlisted ? "" : saved,
          className: "field",
          "aria-invalid": Boolean(errors[field]),
          "aria-describedby": errors[field] ? `${field}-error` : undefined,
        };
        return (
          <div key={field}>
            <label htmlFor={field} className="mb-1 block font-bold">{label}</label>
            {options ? (
              <select {...common}>
                <option value="" disabled>Choose your {field}</option>
                {options.map((option) => <option key={option}>{option}</option>)}
              </select>
            ) : (
              <input {...common} {...props} />
            )}
            {unlisted && <p className="mt-1">Saved as &ldquo;{saved}&rdquo;, which is not in the list.</p>}
            {errors[field] && <p id={`${field}-error`} className="mt-1 font-bold text-red">{errors[field]}</p>}
          </div>
        );
      })}
      {message && (
        <p role="alert" className="alert">
          {message} {duplicate && <Link href="/find-pass" className="underline">Find your pass</Link>}
        </p>
      )}
      <button disabled={busy} className="btn w-full">{busy ? "Please wait..." : submitLabel}</button>
    </form>
  );
}
