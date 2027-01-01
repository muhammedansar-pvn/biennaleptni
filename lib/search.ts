import "server-only";
import { nameKey, normalizePhone } from "./validate";

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Matches any part of the name, the phone number or the registration ID. */
export function searchFilter(query: string) {
  const text = query.trim().slice(0, 60);
  const matches: object[] = [{ regId: { $regex: escapeRegex(text), $options: "i" } }];
  const name = nameKey(text); // stored in lower case, so this ignores case
  if (name) matches.push({ nameKey: { $regex: escapeRegex(name) } });
  const digits = normalizePhone(text);
  if (digits.length >= 3 && !/[a-z]/i.test(text)) matches.push({ phone: { $regex: digits } });
  return { $or: matches };
}
