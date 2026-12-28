import { useState } from "react";
import { sb } from "./supabase";
import { Field, read, useApp } from "./ui";
import type { Role } from "./types";

const cz: [RegExp, string][] = [
  [/invalid login/i, "E-mail nebo heslo nesouhlasí."],
  [/not confirmed/i, "Nejdřív potvrďte registraci odkazem v e-mailu."],
  [/already registered/i, "Tento e-mail už účet má. Přihlaste se."],
  [/at least|weak|password should/i, "Heslo je příliš slabé. Zvolte aspoň 8 znaků."],
  [/rate limit|seconds/i, "Příliš mnoho pokusů za sebou. Zkuste to za chvíli."],
  [/fetch|network/i, "Nepodařilo se spojit se serverem. Zkontrolujte připojení."],
];
export const cesky = (m: string) => cz.find(([r]) => r.test(m))?.[1] ?? m;

const back = () => window.location.origin + window.location.pathname;

export function Login({ start }: { start: "prihlaseni" | "registrace" }) {
  const [mode, setMode] = useState<"prihlaseni" | "registrace" | "heslo">(start);
  const [msg, setMsg] = useState<{ bad: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const go = (m: typeof mode) => { setMode(m); setMsg(null); };
  return (
    <main className="gate">
      <h1>{mode === "registrace" ? "Založte si účet" : mode === "heslo" ? "Nové heslo" : "Přihlášení"}</h1>
      <p className="lead">{mode === "registrace"
        ? "Pro absolventy kurzů Edu Partners, kteří chtějí praxi, i\u00a0pro firmy, které chtějí být vidět v\u00a0AI."
        : mode === "heslo" ? "Pošleme vám odkaz, přes který si heslo změníte." : "Máte účet na micek.academy? Přihlaste se stejným e-mailem a\u00a0heslem."}</p>
      <form onSubmit={async (e) => {
        const f = read(e); setBusy(true); setMsg(null);
        const email = String(f.email), password = String(f.password ?? "");
        const r = mode === "registrace"
          ? await sb.auth.signUp({ email, password, options: { emailRedirectTo: back(), data: { app: "aio" } } })
          : mode === "heslo" ? await sb.auth.resetPasswordForEmail(email, { redirectTo: back() })
          : await sb.auth.signInWithPassword({ email, password });
        setBusy(false);
        if (r.error) return setMsg({ bad: true, text: cesky(r.error.message) });
        if (mode === "registrace" && !(r.data as { session: unknown }).session)
          setMsg({ bad: false, text: "Poslali jsme vám e-mail. Potvrďte v něm registraci a\u00a0pak se tady přihlaste. Pokud už účet máte, nový e-mail nepřijde a\u00a0stačí se přihlásit." });
        if (mode === "heslo") setMsg({ bad: false, text: "Pokud u\u00a0nás tento e-mail máte, odkaz je na cestě." });
      }}>
        <Field label="E-mail"><input name="email" type="email" required autoComplete="email" /></Field>
        {mode !== "heslo" && <Field label="Heslo" hint={mode === "registrace" ? "Aspoň 8 znaků." : undefined}>
          <input name="password" type="password" required minLength={mode === "registrace" ? 8 : 1} autoComplete={mode === "registrace" ? "new-password" : "current-password"} /></Field>}
        {msg && <p role="alert" className={msg.bad ? "note bad" : "note"}>{msg.text}</p>}
        <button className="btn primary" disabled={busy}>{mode === "registrace" ? "Založit účet" : mode === "heslo" ? "Poslat odkaz" : "Přihlásit se"}</button>
      </form>
      <p className="switch">
        {mode !== "prihlaseni" && <button className="link" onClick={() => go("prihlaseni")}>Už účet mám, přihlásit</button>}
        {mode !== "registrace" && <button className="link" onClick={() => go("registrace")}>Nemám účet, zaregistrovat</button>}
        {mode === "prihlaseni" && <button className="link" onClick={() => go("heslo")}>Zapomenuté heslo</button>}
      </p>
    </main>
  );
}

export function NewPassword({ done }: { done: () => void }) {
  const [msg, setMsg] = useState("");
  return (
    <main className="gate"><h1>Nastavte si nové heslo</h1>
      <form onSubmit={async (e) => { const f = read(e); const { error } = await sb.auth.updateUser({ password: String(f.password) }); if (error) setMsg(cesky(error.message)); else done(); }}>
        <Field label="Nové heslo" hint="Aspoň 8 znaků."><input name="password" type="password" minLength={8} required autoComplete="new-password" /></Field>
        {msg && <p role="alert" className="note bad">{msg}</p>}
        <button className="btn primary">Uložit heslo</button>
      </form>
    </main>
  );
}

export const SKILLS = ["Texty", "Technika webu", "Grafika", "Sociální sítě", "Analytika a data", "Obchod a komunikace"];

export function ProfileFields({ v }: { v?: { course?: string | null; course_year?: number | null; skill?: string | null; hours_week?: number | null; wants_calls?: boolean; portfolio_url?: string | null } }) {
  return <>
    <div className="two">
      <Field label="Který kurz jste absolvovali"><input name="course" required maxLength={160} defaultValue={v?.course ?? ""} placeholder="Specialista internetového obchodu" /></Field>
      <Field label="Rok"><input name="course_year" type="number" min={2011} max={2100} required defaultValue={v?.course_year ?? new Date().getFullYear()} /></Field>
      <Field label="Co vám jde nejlépe"><select name="skill" defaultValue={v?.skill ?? SKILLS[0]}>{SKILLS.map((s) => <option key={s}>{s}</option>)}</select></Field>
      <Field label="Kolik hodin týdně máte"><input name="hours_week" type="number" min={0} max={60} required defaultValue={v?.hours_week ?? 5} /></Field>
    </div>
    <Field label="Odkaz na ukázku práce" hint="Nepovinné. Celá adresa včetně https://"><input name="portfolio_url" type="url" pattern="https?://.*" maxLength={300} defaultValue={v?.portfolio_url ?? ""} /></Field>
    <label className="check"><input type="checkbox" name="wants_calls" defaultChecked={v?.wants_calls} /><span>Chci i oslovovat firmy a nabízet jim audit zdarma</span></label>
  </>;
}

export function Onboarding() {
  const { run, api, data, busy } = useApp();
  const [role, setRole] = useState<Role>("absolvent");
  return (
    <main className="gate wide">
      <h1>Kdo jste?</h1>
      <p className="lead">Účet {data.email} je připravený. Zbývá pár údajů.</p>
      <div className="pick" role="radiogroup" aria-label="Typ účtu">
        <button type="button" role="radio" aria-checked={role === "absolvent"} onClick={() => setRole("absolvent")}><strong>Absolvent kurzu</strong>Chci praxi na skutečných zakázkách.</button>
        <button type="button" role="radio" aria-checked={role === "klient"} onClick={() => setRole("klient")}><strong>Firma</strong>Chci, aby nás našla umělá inteligence.</button>
      </div>
      <form key={role} onSubmit={(e) => { const p = { ...read(e), role }; void run(() => api.call("aio_register", { p })); }}>
        <div className="two">
          <Field label="Jméno a příjmení"><input name="full_name" required minLength={2} maxLength={120} autoComplete="name" /></Field>
          <Field label="Telefon"><input name="phone" type="tel" maxLength={40} required={role === "absolvent"} autoComplete="tel" /></Field>
        </div>
        {role === "absolvent" ? <ProfileFields /> : <div className="two">
          <Field label="Název firmy"><input name="company" required minLength={2} maxLength={160} autoComplete="organization" /></Field>
          <Field label="Adresa webu" hint="Podle ní připravíme audit zdarma."><input name="web" required maxLength={300} placeholder="www.vasefirma.cz" /></Field>
        </div>}
        {role === "absolvent" && <p className="note">Začínáme jednou zkušební zakázkou. Jde hlavně o praxi, odměna se dělí podle hodin.</p>}
        <label className="check"><input type="checkbox" name="consent" required /><span>Souhlasím, aby Edu Partners s.r.o. (IČO 28660757) zpracovala tyto údaje kvůli {role === "absolvent" ? "zapojení do zakázek AIO marketingu" : "přípravě auditu a nabídky"}. Souhlas můžu kdykoli odvolat na michal.micek@edu-partners.cz.</span></label>
        <button className="btn primary" disabled={busy}>{role === "absolvent" ? "Chci se zapojit" : "Chci audit zdarma"}</button>
      </form>
    </main>
  );
}
