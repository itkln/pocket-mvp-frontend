import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { landingCopy } from "../apps/vendor/app/landing-copy";
import { LandingForm } from "../apps/vendor/app/landing-form";
import { isEmail } from "../lib/pilot-requests-api";

const copy = landingCopy.ru.form;
const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
const fill = () => {
  fireEvent.change(screen.getByLabelText(copy.name), { target: { value: " Анна " } });
  fireEvent.change(screen.getByLabelText(copy.email), { target: { value: "a@b.sk" } });
  fireEvent.click(screen.getByLabelText(copy.consent));
};

it("asks for a name, a contact and consent before sending", () => {
  render(<LandingForm copy={copy} locale="ru" />);
  fireEvent.click(screen.getByRole("button", { name: copy.submitPilot }));
  for (const text of [copy.errors.name, copy.errors.email, copy.errors.consent])
    expect(screen.getByText(text)).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByRole("textbox", { name: /Имя/ }));
  expect(fetchMock).not.toHaveBeenCalled();
});

it("sends the chosen intent and confirms", async () => {
  fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
  render(<LandingForm copy={copy} locale="ru" />);
  fireEvent.click(screen.getByLabelText(copy.contactMe));
  fill();
  fireEvent.click(screen.getByRole("button", { name: copy.submitContact }));
  expect(await screen.findByText(copy.doneContact)).toBeTruthy();
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
    intent: "contact",
    name: "Анна",
    email: "a@b.sk",
    venue: "",
    message: "",
    locale: "ru",
    consent: true,
    website: "",
  });
});

it("keeps what was typed when sending fails", async () => {
  fetchMock.mockRejectedValue(new TypeError("offline"));
  render(<LandingForm copy={copy} locale="ru" />);
  fill();
  fireEvent.click(screen.getByRole("button", { name: copy.submitPilot }));
  expect((await screen.findByRole("alert")).textContent).toBe(copy.errors.send);
  expect((screen.getByLabelText(copy.email) as HTMLInputElement).value).toBe("a@b.sk");
});

it("accepts only an email", () => {
  for (const ok of ["a@b.sk", " anna@example.com "]) expect(isEmail(ok)).toBe(true);
  for (const bad of ["", "call me", "a@", "+421 900 123 456"]) expect(isEmail(bad)).toBe(false);
});
