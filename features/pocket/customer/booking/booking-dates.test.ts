import { describe, expect, it } from "vitest";
import { translate } from "../../i18n";
import { dishesLabel, guestsLabel } from "./booking-dates";

describe("guestsLabel", () => {
  it.each([
    ["ru", 1, "1 гость"],
    ["ru", 3, "3 гостя"],
    ["ru", 5, "5 гостей"],
    ["en", 1, "1 guest"],
    ["en", 2, "2 guests"],
    ["ua", 4, "4 гості"],
    ["ua", 12, "12 гостей"],
    ["sk", 1, "1 hosť"],
    ["sk", 3, "3 hostia"],
    ["sk", 20, "20 hostí"],
  ] as const)("%s, %i guests", (locale, count, expected) => {
    expect(guestsLabel((source, params) => translate(source, locale, params), count, locale)).toBe(
      expected,
    );
  });
});

describe("dishesLabel", () => {
  it.each([
    ["ru", 1, "1 блюдо"],
    ["ru", 2, "2 блюда"],
    ["ru", 5, "5 блюд"],
    ["en", 1, "1 dish"],
    ["en", 3, "3 dishes"],
    ["ua", 1, "1 страва"],
    ["ua", 3, "3 страви"],
    ["ua", 11, "11 страв"],
    ["sk", 1, "1 jedlo"],
    ["sk", 4, "4 jedlá"],
    ["sk", 6, "6 jedál"],
  ] as const)("%s, %i dishes", (locale, count, expected) => {
    expect(dishesLabel((source, params) => translate(source, locale, params), count, locale)).toBe(
      expected,
    );
  });
});
