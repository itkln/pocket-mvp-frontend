"use client";

import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from "react";
import type { Locale } from "@pocket/features/pocket/locales";
import { APIError } from "@pocket/lib/api-client";
import {
  contactChannels,
  isContact,
  sendPilotRequest,
  type ContactChannel,
  type PilotIntent,
} from "@pocket/lib/pilot-requests-api";
import type { LandingCopy } from "./landing-copy";
import { privacyCopy, privacyPath } from "./privacy-copy";
import s from "./landing-form.module.css";

type Field = "name" | "contact" | "consent";

const channels: Record<ContactChannel, { label: string; input: ComponentProps<"input"> }> = {
  telegram: { label: "Telegram", input: { type: "text", placeholder: "@username" } },
  whatsapp: {
    label: "WhatsApp",
    input: { type: "tel", autoComplete: "tel", placeholder: "+421 900 000 000" },
  },
  email: {
    label: "E-mail",
    input: { type: "email", autoComplete: "email", placeholder: "name@example.com" },
  },
};

// Visitors leave their contacts here instead of registering: to try the pilot or to be contacted.
export function LandingForm({ copy, locale }: { copy: LandingCopy["form"]; locale: Locale }) {
  const [intent, setIntent] = useState<PilotIntent>("pilot");
  const [channel, setChannel] = useState<ContactChannel>("telegram");
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [failure, setFailure] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<PilotIntent | null>(null);
  const done = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (sent) done.current?.focus();
  }, [sent]);

  const clear = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }));
  const problem = (field: Field) =>
    errors[field]
      ? { "aria-invalid": true, "aria-describedby": `pilot-${field}-error` }
      : undefined;
  const message = (field: Field) =>
    errors[field] && (
      <small id={`pilot-${field}-error`} className={s.error}>
        {errors[field]}
      </small>
    );

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    const consent = data.get("consent") === "on";
    const found: Partial<Record<Field, string>> = {};
    if (!text("name")) found.name = copy.errors.name;
    if (!isContact(channel, text("contact"))) found.contact = copy.errors.contact[channel];
    if (!consent) found.consent = copy.errors.consent;
    setErrors(found);
    setFailure("");
    const first = Object.keys(found)[0];
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setSending(true);
    try {
      await sendPilotRequest({
        intent,
        name: text("name"),
        channel,
        contact: text("contact"),
        venue: text("venue"),
        message: text("message"),
        locale,
        consent,
        website: text("website"),
      });
      setSent(intent);
    } catch (error) {
      const code = error instanceof APIError ? error.status : 0;
      if (code === 422) setErrors({ contact: copy.errors.contact[channel] });
      else setFailure(code === 429 ? copy.errors.limit : copy.errors.send);
    } finally {
      setSending(false);
    }
  };

  if (sent)
    return (
      <div className={`${s.card} ${s.done}`}>
        <span className={s.tick} aria-hidden="true">
          ✓
        </span>
        <h3 ref={done} tabIndex={-1}>
          {copy.doneTitle}
        </h3>
        <p>{sent === "pilot" ? copy.donePilot : copy.doneContact}</p>
        <button type="button" className={s.again} onClick={() => setSent(null)}>
          {copy.again}
        </button>
      </div>
    );

  return (
    <form className={s.card} onSubmit={submit} noValidate>
      <fieldset className={s.intent}>
        <legend>{copy.intent}</legend>
        {(["pilot", "contact"] as const).map((value) => (
          <label key={value}>
            <input
              type="radio"
              name="intent"
              value={value}
              checked={intent === value}
              onChange={() => setIntent(value)}
            />
            <span>{value === "pilot" ? copy.pilot : copy.contactMe}</span>
          </label>
        ))}
      </fieldset>
      <div className={s.pair}>
        <label className={s.field}>
          <span>{copy.name}</span>
          <input
            name="name"
            autoComplete="name"
            maxLength={100}
            required
            onChange={() => clear("name")}
            {...problem("name")}
          />
          {message("name")}
        </label>
        <label className={s.field}>
          <span>{copy.venue}</span>
          <input name="venue" autoComplete="organization" maxLength={120} />
        </label>
      </div>
      <fieldset className={`${s.intent} ${s.channels}`}>
        <legend>{copy.channel}</legend>
        {contactChannels.map((value) => (
          <label key={value}>
            <input
              type="radio"
              name="channel"
              value={value}
              checked={channel === value}
              onChange={() => {
                setChannel(value);
                clear("contact");
              }}
            />
            <span>{channels[value].label}</span>
          </label>
        ))}
      </fieldset>
      <label className={s.field}>
        <span>{copy.contact[channel]}</span>
        {/* Keyed: a contact of one channel means nothing in another. */}
        <input
          key={channel}
          name="contact"
          autoCapitalize="none"
          spellCheck={false}
          {...channels[channel].input}
          maxLength={254}
          required
          onChange={() => clear("contact")}
          {...problem("contact")}
        />
        {message("contact")}
      </label>
      <label className={s.field}>
        <span>{intent === "pilot" ? copy.wishes : copy.message}</span>
        <textarea name="message" rows={3} maxLength={1000} />
      </label>
      <label className={s.trap} aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <div className={s.field}>
        <label className={s.consent}>
          <input
            type="checkbox"
            name="consent"
            required
            onChange={() => clear("consent")}
            {...problem("consent")}
          />
          <span>{copy.consent}</span>
        </label>
        {message("consent")}
        <a className={s.privacy} href={privacyPath(locale)} target="_blank" rel="noopener">
          {privacyCopy[locale].title}
        </a>
      </div>
      {failure && (
        <p role="alert" className={s.error}>
          {failure}
        </p>
      )}
      <button type="submit" className={s.submit} disabled={sending}>
        {sending ? copy.sending : intent === "pilot" ? copy.submitPilot : copy.submitContact}
      </button>
    </form>
  );
}
