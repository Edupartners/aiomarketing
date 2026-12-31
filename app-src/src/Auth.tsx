import { useEffect, useRef, useState } from "react";
import { track } from "./Cookies";
import { sb } from "./supabase";
import { Field, read, useApp } from "./ui";
import type { Profile, Role } from "./types";
import { TERMS } from "./Legal";
import { clearSaved, loadSaved, type Saved } from "./Start";

const cz: [RegExp, string][] = [
  [/invalid login/i, "E-mail nebo heslo nesouhlasí."], [/not confirmed/i, "Nejdřív potvrďte registraci odkazem v e-mailu."], [/already registered/i, "Tento e-mail už účet má. Přihlaste se."],
  [/different from the old/i, "Nové heslo musí být jiné než to staré."], [/pwned|leaked|known to be/i, "Toto heslo uniklo na internet u jiné služby. Zvolte prosím jiné."],
  [/at least|weak|password should/i, "Heslo je příliš slabé. Zvolte aspoň 10 znaků."], [/rate limit|seconds/i, "Příliš mnoho pokusů za sebou. Zkuste to za chvíli."],
  [/fetch|network/i, "Nepodařilo se spojit se serverem. Zkontrolujte připojení."], [/aio_projects_terminy/, "Dokončení nemůže být dřív než datum zakázky."], [/violates check constraint|invalid input|value too long/i, "Některý údaj nemá správný tvar. Zkontrolujte formulář."],
  [/row-level|permission denied/i, "K tomu nemáte oprávnění."], [/JWT|session/i, "Přihlášení vypršelo. Přihlaste se prosím znovu."],
];
export const cesky = (m: string) => cz.find(([r]) => r.test(m))?.[1] ?? m;
const back = () => window.location.origin + window.location.pathname;
type Msg = { bad: boolean; text: string } | null;
const Note = ({ m }: { m: Msg }) => m && <p role={m.bad ? "alert" : "status"} className={m.bad ? "note bad" : "note"}>{m.text}</p>;

export function Register({ firm, garant, saved, demo }: { firm: boolean; garant?: boolean; saved?: Saved | null; demo?: boolean }) {
  const [msg, setMsg] = useState<Msg>(null), [busy, setBusy] = useState(false), [sent, setSent] = useState(false);
  if (sent) return <div className="note"><strong>Podívejte se do e-mailu</strong><br />Poslali jsme vám odkaz k potvrzení. Otevřít ho můžete i na mobilu. Potom se <a href="#prihlaseni">přihlaste</a>. Pokud už u nás nebo na micek.academy účet máte, e-mail nepřijde a stačí se přihlásit.</div>;
  return <form onSubmit={async (e) => {
    const f = read(e);
    if (demo) return setMsg({ bad: false, text: "V ukázce se účet nezakládá. Nahoře přepněte na „Klient“ a uvidíte, co následuje." });
    setBusy(true); setMsg(null);
    const { data, error } = await sb.auth.signUp({ email: String(f.email), password: String(f.password), options: { emailRedirectTo: back(), data: { app: "aio", role: firm ? "klient" : "absolvent", garant: garant || undefined, audit: saved?.run.id, web: saved?.run.url, goal: saved?.goal } } });
    setBusy(false);
    if (error) return setMsg({ bad: true, text: cesky(error.message) });
    track("sign_up", { method: firm ? "firma" : garant ? "garant" : "specialista" });
    if (!data.session) setSent(true);
  }}>
    <Field label="E-mail"><input name="email" type="email" required autoComplete="email" /></Field>
    <Field label="Heslo" hint="Aspoň 10 znaků. Nepoužívejte heslo odjinud."><input name="password" type="password" required minLength={10} autoComplete="new-password" /></Field>
    <Note m={msg} /><button className="btn primary wide" disabled={busy}>Založit účet zdarma</button>
    <p className="meta">Už účet máte? <a href="#prihlaseni">Přihlaste se</a>.</p></form>;
}

export function Login({ from }: { from: string }) {
  const [lost, setLost] = useState(false), [msg, setMsg] = useState<Msg>(from === "bad" ? { bad: true, text: "Odkaz z e-mailu už neplatí, nebo jste ho použili. Zkuste se přihlásit. Když to nepůjde, klikněte na Zapomenuté heslo." } : null), [busy, setBusy] = useState(false);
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
  if (from === "ok") return <main className="gate"><h1>E-mail je ověřený</h1><p>Teď se přihlaste e-mailem a heslem, které jste si zvolili při registraci.</p>{form}<p className="meta">Měníte zapomenuté heslo? Otevřete odkaz v prohlížeči, ve kterém jste o něj požádali.</p></main>;
  return <main className="entry"><section><h1>Registrace</h1><p className="meta">Jsem tu poprvé. Účet je zdarma.</p>
      <div className="choices"><a href="#registrace-firma">Jsem firma / podnikatel<small>Chci, aby mě zákazníci našli</small></a><a href="#registrace">Jsem specialista Edu Partners<small>Mám certifikát z kurzu a chci praxi na skutečných zakázkách</small></a></div></section>
    <section><h2>Přihlášení</h2><p className="meta">Už účet mám. Platí i účet z micek.academy.</p>{form}<p className="meta"><a href="#kontrola">Chci jen zkontrolovat web</a></p></section></main>;
}

export const RegisterPage = ({ firm, garant, demo }: { firm: boolean; garant?: boolean; demo: boolean }) => <main className="gate"><h1>{firm ? "Účet pro firmu nebo podnikatele" : garant ? "Staňte se garantem kvality" : "Získejte praxi na skutečných zakázkách"}</h1><p>{firm ? "Založíte ho za minutu a zdarma." : garant ? "Pro lektory Edu Partners. Hlídáte, aby práce specialistů měla úroveň, a na webu představíte svůj obor." : "Pro specialisty z kurzů Edu Partners. Berete si úkoly, které vám sednou, zkušenější kolega vám dá zpětnou vazbu a odměna se dělí podle hodin."}</p><Register firm={firm} garant={garant} demo={demo} /></main>;

export function NewPassword({ done }: { done: () => void }) {
  const [msg, setMsg] = useState<Msg>(null);
  return <main className="gate"><h1>Nové heslo</h1><form onSubmit={async (e) => { const f = read(e); const { error } = await sb.auth.updateUser({ password: String(f.password) }); if (error) setMsg({ bad: true, text: cesky(error.message) }); else done(); }}>
    <Field label="Nové heslo" hint="Aspoň 10 znaků."><input name="password" type="password" minLength={10} required autoComplete="new-password" /></Field><Note m={msg} /><button className="btn primary wide">Uložit heslo</button></form></main>;
}

/** Fotku ořízne a zmenší už prohlížeč. Tím z ní zmizí i údaje o místě pořízení. */
async function shrink(file: File) {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const s = Math.min(img.width, img.height), c = document.createElement("canvas"), x = c.getContext("2d")!;
  c.width = c.height = 320; x.fillStyle = "#fff"; x.fillRect(0, 0, 320, 320); x.imageSmoothingQuality = "high";
  x.drawImage(img, (img.width - s) / 2, (img.height - s) / 4, s, s, 0, 0, 320, 320); img.close();
  for (const q of [0.75, 0.6, 0.45, 0.3]) { const out = c.toDataURL("image/jpeg", q); if (out.length <= 32000 || q === 0.3 && out.length <= 60000) return out; }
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

/** Profil lektora, který hlídá kvalitu. Na webu se ukáže, až ho správce potvrdí jako garanta. */
export function GarantFields({ v }: { v?: Profile }) {
  return <><PhotoField value={v?.photo ?? ""} /><Field label="Váš obor" hint="Krátce, objeví se pod jménem."><input name="skill" required maxLength={80} defaultValue={v?.skill ?? ""} placeholder="Weby ve WordPressu" /></Field>
    <Field label="Vaše zkušenosti" hint="Dvě až čtyři věty: co učíte, co jste dělali a pro koho. Nejvýš 700 znaků."><textarea name="bio" rows={5} required minLength={40} maxLength={700} defaultValue={v?.bio ?? ""} /></Field>
    <Field label="Váš web nebo LinkedIn" hint="Nepovinné, celá adresa včetně https://"><input name="portfolio_url" type="url" pattern="https?://.*" maxLength={300} defaultValue={v?.portfolio_url ?? ""} /></Field>
    <label className="check"><input type="checkbox" name="public_profile" defaultChecked={v?.public_profile} /><span>Souhlasím se zveřejněním na stránce Lidé: fotka, jméno, obor, zkušenosti a odkaz. Kdykoli to vypnu v profilu.</span></label></>;
}

const inviteToken = () => /^#pozvanka\/([0-9a-f-]{36})$/.exec(location.hash)?.[1];
const Terms = () => <><label className="check"><input type="checkbox" name="consent" required /><span>Jednám za firmu nebo jako podnikatel a souhlasím s <a href="#podminky" target="_blank">obchodními podmínkami</a>. Vím, že na zakázkách pracují absolventi, kteří získávají praxi.</span></label>
  <p className="meta">Jak s údaji zacházíme, najdete v <a href="#soukromi" target="_blank">ochraně osobních údajů</a>.</p></>;
type Info = { company: string; contact_name: string | null; email: string | null };

/** Zástupce firmy otevřel pozvánku. Údaje už zapsal správce, chybí jen heslo a souhlas. */
export function InvitePage() {
  const token = inviteToken(), [info, setInfo] = useState<Info | null | undefined>(), [msg, setMsg] = useState<Msg>(null), [busy, setBusy] = useState(false), [sent, setSent] = useState(""), [have, setHave] = useState(false);
  useEffect(() => { if (!token) return setInfo(null); void sb.rpc("aio_invite_info", { p_token: token }).then(({ data, error }) => { if (error) setMsg({ bad: true, text: cesky(error.message) }); setInfo(data?.[0] ?? null); }); }, [token]);
  if (info === undefined) return <main className="gate"><p role="status">Načítám…</p></main>;
  if (!info) return <main className="gate"><h1>Pozvánka už neplatí</h1><p>Buď už ji někdo použil, nebo uplynulo 30 dní. Pokud účet máte, <a href="#prihlaseni">přihlaste se</a>. Jinak zavolejte na 606 663 826 a pošleme novou.</p><Note m={msg} /></main>;
  if (sent) return <main className="gate"><h1>Podívejte se do e-mailu</h1><p>Na {sent} jsme poslali odkaz. Kliknutím potvrdíte, že je e-mail váš, a firma {info.company} bude vaše.</p><p className="meta">Pokud už účet na micek.academy máte, e-mail nepřijde. <button className="link" onClick={() => { setSent(""); setHave(true); }}>Přihlaste se</button> svým stávajícím heslem.</p></main>;
  return <main className="gate"><h1>{info.company}</h1><p>{have ? "Přihlaste se účtem, který už máte, a firmu k němu připojíme." : "Účet je připravený. Zvolte si heslo a můžete dovnitř."}</p>
    <form onSubmit={async (e) => {
      const f = read(e), email = String(f.email), password = String(f.password); setBusy(true); setMsg(null);
      const { data, error } = have ? await sb.auth.signInWithPassword({ email, password }) : await sb.auth.signUp({ email, password, options: { emailRedirectTo: back(), data: { app: "aio", role: "klient", invite: token, name: f.full_name, terms: TERMS } } });
      setBusy(false);
      if (error) return setMsg({ bad: true, text: cesky(error.message) });
      if (!have) { track("sign_up", { method: "pozvanka" }); if (!data.session) setSent(email); }
    }} key={String(have)}>
      {!have && <Field label="Jméno a příjmení"><input name="full_name" required minLength={2} maxLength={120} autoComplete="name" defaultValue={info.contact_name ?? ""} /></Field>}
      <Field label="E-mail"><input name="email" type="email" required autoComplete="email" defaultValue={info.email ?? ""} /></Field>
      <Field label="Heslo" hint={have ? undefined : "Aspoň 10 znaků. Nepoužívejte heslo odjinud."}><input name="password" type="password" required minLength={have ? undefined : 10} autoComplete={have ? "current-password" : "new-password"} /></Field>
      {!have && <Terms />}<Note m={msg} /><button className="btn primary wide" disabled={busy}>{have ? "Přihlásit se" : "Vytvořit účet"}</button></form>
    <p><button className="link" onClick={() => { setHave(!have); setMsg(null); }}>{have ? "Účet ještě nemám" : "Už mám účet na AIO marketing nebo micek.academy"}</button></p></main>;
}

/** Po potvrzení e-mailu se firma připojí sama. Kdo se přihlásil starším účtem, potvrdí ještě podmínky. */
function AcceptInvite({ token, onFail }: { token: string; onFail: () => void }) {
  const { api, data, run, busy } = useApp(), m = data.meta, auto = m.invite === token && !!m.terms, tried = useRef(false), [bad, setBad] = useState(false);
  const accept = async (name: string | null, terms: string) => { if (await run(() => api.call("aio_accept_invite", { p_token: token, p_name: name, p_terms: terms }), "Vítejte, účet je připravený.")) location.hash = ""; else setBad(true); };
  useEffect(() => { if (auto && !tried.current) { tried.current = true; void accept(m.name ?? null, m.terms!); } }, []);
  if (bad) return <main className="gate"><h1>Firmu se nepodařilo připojit</h1><p>Zavolejte na 606 663 826 a pošleme novou pozvánku. Nebo firmu založte sami.</p><button className="btn" onClick={onFail}>Založit firmu ručně</button></main>;
  if (auto) return <main className="gate"><p role="status">Připravuji váš účet…</p></main>;
  return <main className="gate"><h1>Připojit firmu k účtu</h1><p>Jste přihlášení jako {data.email}.</p><form onSubmit={(e) => { read(e); void accept(m.name ?? null, TERMS); }}><Terms /><button className="btn primary wide" disabled={busy}>Připojit firmu</button></form></main>;
}

export function Onboarding() {
  const { data } = useApp(), [skip, setSkip] = useState(false), token = inviteToken() ?? data.meta.invite;
  return token && !skip ? <AcceptInvite token={token} onFail={() => { location.hash = ""; setSkip(true); }} /> : <Questions />;
}

function Questions() {
  const { run, api, data, busy } = useApp();
  const m = data.meta, saved = loadSaved(), audit = saved?.run.id ?? m.audit ?? null, web = saved?.run.url ?? m.web ?? "", goal = saved?.goal ?? m.goal ?? null;
  const [garant, setGarant] = useState(m.garant === true || location.hash === "#garant");
  const [role, setRole] = useState<Role | null>(location.hash === "#garant" ? "absolvent" : m.role ?? (audit ? "klient" : null));
  if (!role) return <main className="gate"><h1>Kdo jste?</h1><div className="choices"><button onClick={() => setRole("klient")}>Firma nebo podnikatel, který chce být vidět</button><button onClick={() => { setGarant(false); setRole("absolvent"); }}>Specialista Edu Partners, který chce praxi</button><button onClick={() => { setGarant(true); setRole("absolvent"); }}>Lektor Edu Partners, který bude hlídat kvalitu</button></div></main>;
  const firm = role === "klient";
  return <main className="gate"><h1>{firm ? "Poslední krok" : garant ? "Váš profil garanta" : "Řekněte nám o sobě"}</h1>
    <form onSubmit={async (e) => { const p = { ...read(e), role, audit, goal, terms_version: TERMS }; if (await run(async () => { await api.call("aio_register", { p }); if (!firm) await api.call("aio_update_profile", { p }); })) clearSaved(); }}>
      {firm && <Field label="Firma"><input name="company" required minLength={2} maxLength={160} autoComplete="organization" /></Field>}
      <Field label="Jméno a příjmení"><input name="full_name" required minLength={2} maxLength={120} autoComplete="name" /></Field>
      <Field label="Telefon" hint={firm ? "Nepovinné. Zavoláme, jen když si něco vyberete." : undefined}><input name="phone" type="tel" maxLength={40} required={!firm} autoComplete="tel" /></Field>
      {firm ? <Field label="Web" hint="Pokud žádný nemáte, nechte prázdné."><input name="web" maxLength={300} defaultValue={web} /></Field> : garant ? <GarantFields /> : <ProfileFields />}
      {!firm && !garant && <label className="check"><input type="checkbox" name="certificate" required /><span>Absolvoval/a jsem kurz Edu Partners a mám z něj certifikát. Na požádání ho doložím.</span></label>}
      <label className="check"><input type="checkbox" name="consent" required /><span>{firm ? <>Jednám za firmu nebo jako podnikatel a souhlasím s <a href="#podminky" target="_blank">obchodními podmínkami</a>. Vím, že na zakázkách pracují absolventi, kteří získávají praxi.</> : <>Údaje klientů a jejich přístupy nikomu nepředám a použiju je jen pro práci na zakázce.</>}</span></label>
      <p className="meta">Jak s údaji zacházíme, najdete v <a href="#soukromi" target="_blank">ochraně osobních údajů</a>.</p>
      <button className="btn primary wide" disabled={busy}>{firm ? "Ukázat celý výsledek" : garant ? "Odeslat profil" : "Chci se zapojit"}</button></form>
    <p><button className="link" onClick={() => setRole(null)}>{firm ? "Nejsem firma ani podnikatel" : garant ? "Nejsem lektor" : "Nejsem specialista"}</button></p></main>;
}
