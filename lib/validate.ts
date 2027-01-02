// Shared by the browser forms and the server.
export const CLASSES = ["Plus One", "Plus Two"];

export const SECTORS = [
  "Randathani East",
  "Randathani West",
  "Puthanathani",
  "Parammalangadi",
  "Valavannoor",
  "Vettichira",
  "Athavanad",
  "Kalpakanchery",
  "Kanmanam",
  "Pattarnadakkavu",
  "Thirunavaya",
  "Thuvvakkad",
];

export const FIELDS = ["name", "phone", "school", "class", "sector", "unit"] as const;
export type Field = (typeof FIELDS)[number];
export type StudentInput = Record<Field, string>;
export type Errors = Partial<Record<Field, string>>;

const MAX: Partial<Record<Field, number>> = { name: 60, school: 80, unit: 40 };

const tidy = (value: unknown) =>
  String(value ?? "")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

export function normalizePhone(value: unknown) {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.length > 10 ? digits.replace(/^(0091|91|0)(?=\d{10}$)/, "") : digits;
}

export const isPhone = (phone: string) => /^[6-9]\d{9}$/.test(phone);

/** "M. Ali", "m ali" and "M  ALI" are treated as the same name. */
export const nameKey = (name: unknown) =>
  tidy(name).toLowerCase().replace(/[.'\s-]+/g, " ").trim();

export function validateStudent(input: Record<string, unknown>) {
  const data: StudentInput = {
    name: tidy(input.name),
    phone: normalizePhone(input.phone),
    school: tidy(input.school),
    class: tidy(input.class),
    sector: tidy(input.sector),
    unit: tidy(input.unit),
  };
  const errors: Errors = {};

  for (const field of ["name", "school", "unit"] as const) {
    if (data[field].length < 2) errors[field] = `Enter your ${field}.`;
    else if (data[field].length > MAX[field]!) errors[field] = `Use ${MAX[field]} characters or fewer.`;
    else if (!/^[\x20-\x7E]+$/.test(data[field])) errors[field] = "Please type this in English.";
  }
  if (!errors.name && !/^[A-Za-z][A-Za-z .'-]*$/.test(data.name)) {
    errors.name = "Use English letters only.";
  }
  if (!isPhone(data.phone)) errors.phone = "Enter a valid 10-digit mobile number.";
  if (!CLASSES.includes(data.class)) errors.class = "Choose your class.";
  if (!SECTORS.includes(data.sector)) errors.sector = "Choose your sector.";

  return { data, errors, ok: Object.keys(errors).length === 0 };
}
