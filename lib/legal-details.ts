// The company behind a venue, stored in venue.settings.legal; the rules match the backend's
// internal/legaldetails.
export const legalFields = ["name", "address", "ico", "dic", "ic_dph"] as const;
export type LegalField = (typeof legalFields)[number];
export type LegalDetails = Record<LegalField, string>;

export const readLegalDetails = (value: unknown): LegalDetails => {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const text = (field: LegalField) => (typeof raw[field] === "string" ? String(raw[field]) : "");
  return {
    name: text("name"),
    address: text("address"),
    ico: text("ico"),
    dic: text("dic"),
    ic_dph: text("ic_dph"),
  };
};

const compact = (value: string) => value.replace(/\s+/g, "").toUpperCase();

// The eighth digit of a Slovak IČO is a checksum of the first seven.
const validIco = (value: string) =>
  /^\d{8}$/.test(value) &&
  Number(value[7]) ===
    (11 -
      ([...value.slice(0, 7)].reduce((sum, digit, i) => sum + Number(digit) * (8 - i), 0) % 11)) %
      10;

// Fields that cannot be saved. Nothing filled in is fine: the details are optional, but not half
// of them.
export function invalidLegalFields(details: LegalDetails, country = "SK"): LegalField[] {
  if (legalFields.every((field) => !details[field].trim())) return [];
  const slovak = country === "SK";
  const [ico, dic, vat] = [details.ico, details.dic, details.ic_dph].map(compact);
  const foreign = /^[A-Z0-9/-]{4,20}$/;
  const valid: Record<LegalField, boolean> = {
    name: Boolean(details.name.trim()),
    address: Boolean(details.address.trim()),
    ico: slovak ? validIco(ico) : foreign.test(ico),
    dic: slovak ? /^\d{10}$/.test(dic) : foreign.test(dic),
    ic_dph:
      !vat ||
      (slovak
        ? /^SK\d{10}$/.test(vat) && Number(vat.slice(2)) % 11 === 0
        : /^[A-Z]{2}[A-Z0-9]{2,13}$/.test(vat)),
  };
  return legalFields.filter((field) => !valid[field]);
}
