import { expect, it } from "vitest";
import { invalidLegalFields, readLegalDetails } from "./legal-details";

const details = {
  name: "Bistro s. r. o.",
  address: "Hlavná 1",
  ico: "56 046 804",
  dic: "2122172448",
  ic_dph: "sk2122172448",
};

it("accepts full details, details without VAT, and none at all", () => {
  expect(invalidLegalFields(details)).toEqual([]);
  expect(invalidLegalFields({ ...details, ic_dph: "" })).toEqual([]);
  expect(invalidLegalFields(readLegalDetails(null))).toEqual([]);
  expect(
    invalidLegalFields({ ...details, ico: "12345678", dic: "CZ12345678", ic_dph: "" }, "CZ"),
  ).toEqual([]);
});

it("names the fields that cannot be saved", () => {
  expect(invalidLegalFields({ ...readLegalDetails(null), name: "Bistro" })).toEqual([
    "address",
    "ico",
    "dic",
  ]);
  expect(
    invalidLegalFields({ ...details, ico: "56046805", dic: "1", ic_dph: "SK2122172449" }),
  ).toEqual(["ico", "dic", "ic_dph"]);
});
