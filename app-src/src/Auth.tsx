import { useState } from "react";
import { sb } from "./supabase";
import { Field, read, useApp } from "./ui";
import type { Role } from "./types";
import { TERMS } from "./Legal";
import { clearSaved, loadSaved, type Saved } from "./Start";

const cz: [RegExp, string][] = [
  [/invalid login/i, "E-mail nebo heslo nesouhlasí."], [/not confirmed/i, "Nejdřív potvrďte registraci odkazem v e-mailu."], [/already registered/i, "Tento e-mail už účet má. Přihlaste se."],
  [/different from the old/i, "Nové heslo musí být jiné než to staré."], [/pwned|leaked|known to be/i, "Toto heslo uniklo na internet u jiné služby. Zvolte prosím jiné."],
  [/at least|weak|password should/i, "Heslo je příliš slabé. Zvolte aspoň 10 znaků."], [/rate limit|seconds/i, "Příliš mnoho pokusů za sebou. Zkuste to za chvíli."],
  [/fetch|network/i, "Nepodařilo se spojit se serverem. Zkontrolujte připojení."], [/violates check constraint|invalid input|value too long/i, "Některý údaj nemá správný tvar. Zkontrolujte formulář."],
  [/row-level|permission denied/i, "K tomu nemáte oprávnění."], [/JWT|session/i, "Přihlášení vypršelo. Přihlaste se prosím znovu."],
];
export const cesky = (m: string) => cz.find(([r]) => r.test(m))?.[1] ?? m;
const back = () => window.location.origin + window.location.pathname;
type Msg = { bad: boolean; text: string } | null;
const Note = ({ m }: { m: Msg }) => m && <p role={m.bad ? "alert" : "status"} className={m.bad ? "note bad" : "note"}>{m.text}</p>;

export function Register({ firm, saved, demo }: { firm: boolean; saved?: Saved | null; demo?: boolean }) {
  const [msg, setMsg] = useState<Msg>(null), [busy, setBusy] = useState(false), [sent, setSent] = useState(false);
  if (sent) return <div className="note"><strong>Podívejte se do e-mailu</strong><br />Poslali jsme vám odkaz k potvrzení. Potom se tady <a href="#prihlaseni">přihlaste</a>. Pokud už u nás nebo na micek.academy účet máte, e-mail nepřijde a stačí se přihlásit.</div>;
  return <form onSubmit={async (e) => {
    const f = read(e);
    if (demo) return setMsg({ bad: false, text: "V ukázce se účet nezakládá. Nahoře přepněte na „Klient“ a uvidíte, co následuje." });
    setBusy(true); setMsg(null);
    const { data, error } = await sb.auth.signUp({ email: String(f.email), password: String(f.password), options: { emailRedirectTo: back(), data: { app: "aio", role: firm ? "klient" : "absolvent", audit: saved?.run.id, web: saved?.run.url, goal: saved?.goal } } });
    setBusy(false);
    if (error) return setMsg({ bad: true, text: cesky(error.message) });
    if (!data.session) setSent(true);
  }}>
    <Field label="E-mail"><input name="email" type="email" required autoComplete="email" /></Field>
    <Field label="Heslo" hint="Aspoň 10 znaků. Nepoužívejte heslo odjinud."><input name="password" type="password" required minLength={10} autoComplete="new-password" /></Field>
    <Note m={msg} /><button className="btn primary wide" disabled={busy}>Založit účet zdarma</button>
    <p className="meta">Už účet máte? <a href="#prihlaseni">Přihlaste se</a>.</p></form>;
}

export function Login() {
  const [lost, setLost] = useState(false), [msg, setMsg] = useState<Msg>(null), [busy, setBusy] = useState(false);
  const form = <form onSubmit={async (e) => {
      const f = read(e), email = String(f.email); setBusy(true); setMsg(null);
      const { error } = lost ? await sb.auth.resetPasswordForEmail(email, { redirectTo: back() }) : await sb.auth.signInWithPassword({ email, password: String(f.password) });
      setBusy(false);
      if (error) setMsg({ bad: true, text: cesky(error.message) }); else if (lost) setMsg({ bad: false, text: "Pokud u nás tento e-mail máte, odkaz je na cestě. Otevřete ho ve stejném prohlížeči." });
    }}><Field label="E-mail"><input name="email" type="email" required autoComplete="email" /></Field>
      {!lost && <Field label="Heslo"><input name="password" type="password" required autoComplete="current-password" /></Field>}
      <Note m={msg} /><button className="btn primary wide" disabled={busy}>{lost ? "Poslat odkaz" : "Přihlásit se"}</button>
      <button type="button" className="link" onClick={() => { setLost(!lost); setMsg(null); }}>{lost ? "Zpět na přihlášení" : "Zapomenuté heslo"}</button></form>;
  if (lost) return <main className="gate"><h1>Zapomenuté heslo</h1>{form}</main>;
  return <main className="entry"><section><h1>Registrace</h1><p className="meta">Jsem tu poprvé. Účet je zdarma.</p>
      <div className="choices"><a href="#registrace-firma">Jsem firma<small>Chci, aby nás zákazníci našli</small></a><a href="#registrace">Jsem absolvent kurzu Edu Partners<small>Chci praxi na skutečných zakázkách</small></a></div></section>
    <section><h2>Přihlášení</h2><p className="meta">Už účet mám. Platí i účet z micek.academy.</p>{form}</section></main>;
}

export const RegisterPage = ({ firm, demo }: { firm: boolean; demo: boolean }) => <main className="gate"><h1>{firm ? "Účet pro firmu" : "Získejte praxi na skutečných zakázkách"}</h1><p>{firm ? "Založíte ho za minutu a zdarma." : "Pro absolventy kurzů Edu Partners. Berete si úkoly, které vám sednou, zkušenější kolega vám dá zpětnou vazbu a odměna se dělí podle hodin."}</p><Register firm={firm} demo={demo} /></main>;

export function NewPassword({ done }: { done: () => void }) {
  const [msg, setMsg] = useState<Msg>(null);
  return <main className="gate"><h1>Nové heslo</h1><form onSubmit={async (e) => { const f = read(e); const { error } = await sb.auth.updateUser({ password: String(f.password) }); if (error) setMsg({ bad: true, text: cesky(error.message) }); else done(); }}>
    <Field label="Nové heslo" hint="Aspoň 10 znaků."><input name="password" type="password" minLength={10} required autoComplete="new-password" /></Field><Note m={msg} /><button className="btn primary wide">Uložit heslo</button></form></main>;
}

/** Fotku ořízne a zmenší už prohlížeč. Tím z ní zmizí i údaje o místě pořízení. */
async function shrink(file: File) {
  const src = URL.createObjectURL(file), img = new Image();
  try { img.src = src; await img.decode(); } finally { URL.revokeObjectURL(src); }
  const s = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement("canvas"), x = c.getContext("2d")!;
  c.width = c.height = 320; x.fillStyle = "#fff"; x.fillRect(0, 0, 320, 320);
  x.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 4, s, s, 0, 0, 320, 320);
  for (const q of [0.8, 0.6, 0.4]) { const out = c.toDataURL("image/jpeg", q); if (out.length <= 60000) return out; }
  throw new Error();
}
function PhotoField({ value }: { value: string }) {
  const [photo, setPhoto] = useState(value), [bad, setBad] = useState(false);
  return <div className="photo">{photo && <img src={photo} alt="Vaše fotka" width="96" height="96" />}<input type="hidden" name="photo" value={photo} />
    <div><Field label="Fotka" hint={bad ? "Tuhle fotku se nepodařilo načíst. Zkuste JPG nebo PNG." : "Nepovinné. Stačí z mobilu, ořízneme ji na čtverec."}><input type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setPhoto(await shrink(f)); setBad(false); } catch { setBad(true); } }} /></Field>
      {photo && <button type="button" className="link" onClick={() => setPhoto("")}>Odebrat fotku</button>}</div></div>;
}

export const SKILLS = ["Texty", "Technika webu", "Grafika", "Sociální sítě", "Analytika a data", "Obchod a komunikace"];
export function ProfileFields({ v }: { v?: { course?: string | null; course_year?: number | null; skill?: string | null; hours_week?: number | null; wants_calls?: boolean; portfolio_url?: string | null; public_profile?: boolean; photo?: string | null } }) {
  return <><PhotoField value={v?.photo ?? ""} /><div className="two">
    <Field label="Absolvovaný kurz"><input name="course" required maxLength={160} defaultValue={v?.course ?? ""} placeholder="Specialista internetového obchodu" /></Field>
    <Field label="Rok"><input name="course_year" type="number" min={2011} max={2100} required defaultValue={v?.course_year ?? new Date().getFullYear()} /></Field>
    <Field label="Co vám jde nejlépe"><select name="skill" defaultValue={v?.skill ?? SKILLS[0]}>{SKILLS.map((s) => <option key={s}>{s}</option>)}</select></Field>
    <Field label="Hodin týdně"><input name="hours_week" type="number" min={0} max={60} required defaultValue={v?.hours_week ?? 5} /></Field></div>
    <Field label="Odkaz na ukázku práce" hint="Nepovinné, celá adresa včetně https://"><input name="portfolio_url" type="url" pattern="https?://.*" maxLength={300} defaultValue={v?.portfolio_url ?? ""} /></Field>
    <label className="check"><input type="checkbox" name="wants_calls" defaultChecked={v?.wants_calls} /><span>Chci i oslovovat firmy</span></label>
    <label className="check"><input type="checkbox" name="public_profile" defaultChecked={v?.public_profile} /><span>Souhlasím se zveřejněním na stránce Lidé: fotka, jméno, kurz, co mi jde nejlépe a odkaz na práci. Nepovinné, kdykoli to vypnu v profilu.</span></label></>;
}

export function Onboarding() {
  const { run, api, data, busy } = useApp();
  const m = data.meta, saved = loadSaved(), audit = saved?.run.id ?? m.audit ?? null, web = saved?.run.url ?? m.web ?? "", goal = saved?.goal ?? m.goal ?? null;
  const [role, setRole] = useState<Role | null>(m.role ?? (audit ? "klient" : null));
  if (!role) return <main className="gate"><h1>Kdo jste?</h1><div className="choices"><button onClick={() => setRole("klient")}>Firma, která chce být vidět</button><button onClick={() => setRole("absolvent")}>Absolvent kurzu, který chce praxi</button></div></main>;
  const firm = role === "klient";
  return <main className="gate"><h1>{firm ? "Poslední krok" : "Řekněte nám o sobě"}</h1>
    <form onSubmit={async (e) => { const p = { ...read(e), role, audit, goal, terms_version: TERMS }; if (await run(async () => { await api.call("aio_register", { p }); if (!firm) await api.call("aio_update_profile", { p }); })) clearSaved(); }}>
      {firm && <Field label="Firma"><input name="company" required minLength={2} maxLength={160} autoComplete="organization" /></Field>}
      <Field label="Jméno a příjmení"><input name="full_name" required minLength={2} maxLength={120} autoComplete="name" /></Field>
      <Field label="Telefon" hint={firm ? "Nepovinné. Zavoláme, jen když si něco vyberete." : undefined}><input name="phone" type="tel" maxLength={40} required={!firm} autoComplete="tel" /></Field>
      {firm ? <Field label="Web" hint="Pokud žádný nemáte, nechte prázdné."><input name="web" maxLength={300} defaultValue={web} /></Field> : <ProfileFields />}
      {!firm && <label className="check"><input type="checkbox" name="certificate" required /><span>Absolvoval/a jsem kurz Edu Partners a mám z něj certifikát. Na požádání ho doložím.</span></label>}
      <label className="check"><input type="checkbox" name="consent" required /><span>{firm ? <>Jednám za firmu nebo jako podnikatel a souhlasím s <a href="#podminky" target="_blank">obchodními podmínkami</a>. Vím, že na zakázkách pracují absolventi, kteří získávají praxi.</> : <>Údaje klientů a jejich přístupy nikomu nepředám a použiju je jen pro práci na zakázce.</>}</span></label>
      <p className="meta">Jak s údaji zacházíme, najdete v <a href="#soukromi" target="_blank">ochraně osobních údajů</a>.</p>
      <button className="btn primary wide" disabled={busy}>{firm ? "Ukázat celý výsledek" : "Chci se zapojit"}</button></form>
    <p><button className="link" onClick={() => setRole(null)}>{firm ? "Nejsem firma" : "Nejsem absolvent"}</button></p></main>;
}
