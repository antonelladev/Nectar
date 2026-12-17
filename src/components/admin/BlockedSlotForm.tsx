"use client";
import { useState } from "react";
import { ActionForm, Submit, type ActionResult } from "./ActionForm";
import { Field, inputCls } from "./ui";

/** Offset (ms) of `tz` from UTC at instant `t`. */
function tzOffset(t: number, tz: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(new Date(t)).map((p) => [p.type, p.value]),
  );
  return Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second) - t;
}

/** Interprets a datetime-local value as wall time in the store's time zone and returns ISO UTC. */
export function zonedToIso(local: string, tz: string) {
  if (!local) return "";
  const [d, t] = local.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [h, min] = t.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, day, h, min);
  let utc = guess - tzOffset(guess, tz);
  utc = guess - tzOffset(utc, tz);
  return new Date(utc).toISOString();
}

export function BlockedSlotForm({ action, timezone }: { action: (prev: ActionResult, fd: FormData) => Promise<ActionResult>; timezone: string }) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  return (
    <ActionForm action={action} resetOnSuccess className="grid items-end gap-3 md:grid-cols-[1fr_1fr_1.5fr_auto]">
      <input type="hidden" name="starts_at" value={zonedToIso(start, timezone)} />
      <input type="hidden" name="ends_at" value={zonedToIso(end, timezone)} />
      <Field label="From"><input type="datetime-local" required value={start} onChange={(e) => setStart(e.target.value)} className={inputCls} /></Field>
      <Field label="Until"><input type="datetime-local" required min={start} value={end} onChange={(e) => setEnd(e.target.value)} className={inputCls} /></Field>
      <Field label="Reason (staff only)"><input name="reason" maxLength={120} placeholder="e.g. Staff training" className={inputCls} /></Field>
      <Submit>Block time</Submit>
    </ActionForm>
  );
}
