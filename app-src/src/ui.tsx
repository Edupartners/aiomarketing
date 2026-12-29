import { createContext, useContext, useState, type FormEvent, type ReactNode } from "react";
import type { Api, Data, Form } from "./types";

export interface Ctx { data: Data; api: Api; run: (job: () => Promise<void>, done?: string) => Promise<boolean>; busy: boolean }
export const AppCtx = createContext<Ctx>(null!);
export const useApp = () => useContext(AppCtx);

export const kc = (n: number) => n.toLocaleString("cs-CZ", { maximumFractionDigits: 0 }) + "\u00a0Kč";
export const hod = (n: number) => n.toLocaleString("cs-CZ", { maximumFractionDigits: 2 }) + "\u00a0h";
export const den = (s: string) => new Date(s).toLocaleDateString("cs-CZ");
export const href = (w: string) => (/^https?:\/\//i.test(w) ? w : "https://" + w);

/** Přečte formulář: prázdná pole jako null, zaškrtávátka jako true/false. */
export function read(e: FormEvent<HTMLFormElement>): Form {
  e.preventDefault();
  const out: Form = {};
  for (const el of Array.from(e.currentTarget.elements)) {
    if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement) || !el.name) continue;
    out[el.name] = el instanceof HTMLInputElement && el.type === "checkbox" ? el.checked : el.value.trim() || null;
  }
  return out;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
export function Section({ title, side, children }: { title: string; side?: ReactNode; children: ReactNode }) {
  return <section className="sec"><header><h2>{title}</h2>{side}</header>{children}</section>;
}
export const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>;

/** Tlačítko, které na místě rozbalí formulář. */
export function Reveal({ label, primary, link, children }: { label: string; primary?: boolean; link?: boolean; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  if (!open) return <button type="button" className={link ? "link" : "btn" + (primary ? " primary" : "")} onClick={() => setOpen(true)}>{label}</button>;
  return <div className="reveal">{children(() => setOpen(false))}<button type="button" className="link" onClick={() => setOpen(false)}>Zavřít bez uložení</button></div>;
}

/** Den jako RRRR-MM-DD podle místního času, posunutý o počet dní. */
export const iso = (plus = 0, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() + plus); return d.toLocaleDateString("sv-SE"); };
export const late = (p: { status: string; due_on: string | null }) => p.status === "bezi" && !!p.due_on && p.due_on < iso();
export function Due({ p }: { p: { status: string; started_on: string; due_on: string | null } }) {
  return <>{p.due_on ? "Dokončit do " + den(p.due_on) : "Termín dokončení není daný"}{late(p) && <> <span className="tag late">Po termínu</span></>}</>;
}
