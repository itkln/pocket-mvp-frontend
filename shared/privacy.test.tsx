import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Privacy } from "../apps/vendor/app/privacy";
import { privacyCopy, privacyDetails } from "../apps/vendor/app/privacy-copy";

it.each(["ru", "en", "ua", "sk"] as const)(
  "explains the data in %s and marks what is not filled in",
  (locale) => {
    const { container } = render(<Privacy locale={locale} />);
    const copy = privacyCopy[locale];
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(copy.title);
    expect(copy.sections).toHaveLength(privacyCopy.ru.sections.length);
    expect(container.textContent).toContain("Telegram");
    // Every gap is either filled in or marked; no raw "{name}" is shown.
    expect(container.textContent).not.toMatch(/[{}]|undefined/);
    const missing = Object.values(privacyDetails).some((value) => !value);
    expect(Boolean(screen.queryByText(copy.draft))).toBe(missing);
  },
);
