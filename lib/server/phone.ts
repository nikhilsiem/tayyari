// Indian mobile numbers: one canonical form (+91 and 10 digits starting 6-9) for storage and lookups,
// and a masked form for screens and logs (a phone number is personal data: never log it whole).

export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let d = raw.replace(/[\s\-().]/g, "");
  if (d.startsWith("+91")) d = d.slice(3);
  else if (d.startsWith("0091")) d = d.slice(4);
  else if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? `+91${d}` : null;
}

/** "+919876543210" -> "+91 98xxxxxx10" */
export function maskPhone(phone: string): string {
  const d = phone.replace(/^\+91/, "");
  return d.length === 10 ? `+91 ${d.slice(0, 2)}xxxxxx${d.slice(8)}` : "xxxxxx";
}
