import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { landingCopy } from "../apps/vendor/app/landing-copy";
import { LandingForm } from "../apps/vendor/app/landing-form";
import { isContact, type ContactChannel } from "../lib/pilot-requests-api";

const copy = landingCopy.ru.form;
const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
const contactField = (channel: ContactChannel) =>
  screen.getByRole("textbox", { name: new RegExp(`^${copy.contact[channel]}`) });
const fill = () => {
  fireEvent.change(screen.getByLabelText(copy.name), { target: { value: " Анна " } });
  fireEvent.click(screen.getByRole("radio", { name: "E-mail" }));
  fireEvent.change(contactField("email"), { target: { value: "a@b.sk" } });
  fireEvent.click(screen.getByLabelText(copy.consent));
};

it("asks for a name, a contact and consent before sending", () => {
  render(<LandingForm copy={copy} locale="ru" />);
  fireEvent.click(screen.getByRole("button", { name: copy.submitPilot }));
  for (const text of [copy.errors.name, copy.errors.contact.telegram, copy.errors.consent])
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
    channel: "email",
    contact: "a@b.sk",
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
  expect((contactField("email") as HTMLInputElement).value).toBe("a@b.sk");
});

it("starts the contact over when the channel changes", () => {
  render(<LandingForm copy={copy} locale="ru" />);
  fireEvent.click(screen.getByRole("button", { name: copy.submitPilot }));
  expect(screen.getByText(copy.errors.contact.telegram)).toBeTruthy();
  fireEvent.change(contactField("telegram"), { target: { value: "@anna_k" } });
  fireEvent.click(screen.getByRole("radio", { name: "WhatsApp" }));
  const phone = contactField("whatsapp") as HTMLInputElement;
  expect([phone.value, phone.type]).toEqual(["", "tel"]);
  fireEvent.change(phone, { target: { value: "0900 123 456" } });
  fireEvent.click(screen.getByRole("button", { name: copy.submitPilot }));
  expect(screen.getByText(copy.errors.contact.whatsapp)).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: "Telegram" }));
  expect(screen.queryByText(copy.errors.contact.whatsapp)).toBeNull();
});

it("checks the contact against its channel", () => {
  for (const [channel, value, ok] of [
    ["email", " a@b.sk ", true],
    ["email", "+421 900 123 456", false],
    ["whatsapp", "+421 900 123-456", true],
    ["whatsapp", "0900 123 456", false],
    ["telegram", "@anna_k", true],
    ["telegram", "https://t.me/anna_k", true],
    ["telegram", "+421900123456", true],
    ["telegram", "call me", false],
    ["telegram", "", false],
  ] as const)
    expect([value, isContact(channel, value)]).toEqual([value, ok]);
});
