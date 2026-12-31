import { useState } from "react";
import { Due, Empty, Field, Reveal, Section, den, iso, late, hod, href, kc, read, useApp } from "./ui";
import type { Client, Data, Profile } from "./types";
import { Chat, Docs } from "./Client";
import { AddFirm, Shares, TaskCard } from "./Graduate";
import { SKILLS } from "./Auth";
import { Barometer, Findings, History } from "./Start";
import { SERVICES } from "./services";

const ST: Record<Profile["status"], string> = { ceka: "Ke schválení", schvaleny: "Schválený", pozastaveny: "Zrušený" };

export function Graduates() {
  const { data, api, run, busy } = useApp();
  const [skill, setSkill] = useState(""), [st, setSt] = useState(""), [tag, setTag] = useState(""), [q, setQ] = useState(""), [edit, setEdit] = useState(""), [only, setOnly] = useState(false);
  const noteOf = (u: string) => data.notes.find((n) => n.user_id === u), tags = [...new Set(data.notes.flatMap((n) => n.tags))].sort((a, b) => a.localeCompare(b, "cs"));
  const text = (p: Profile) => [p.full_name, p.email, p.course, noteOf(p.user_id)?.note, ...(noteOf(p.user_id)?.tags ?? [])].join(" ").toLowerCase();
  const all = data.profiles.filter((p) => p.role === "absolvent"), list = all.filter((p) => (!only || p.garant || !!p.bio) && (!skill || p.skill === skill) && (!st || p.status === st) && (!tag || (tag === "-" ? !noteOf(p.user_id)?.tags.length : noteOf(p.user_id)?.tags.includes(tag))) && text(p).includes(q.toLowerCase())).sort((a, b) => Number(b.status === "ceka") - Number(a.status === "ceka"));
  const count = (u: string) => new Set(data.tasks.filter((t) => t.assignee === u).map((t) => t.project_id)).size;
  return <Section title="Specialisté" side={<div className="filters"><input className="search" type="search" aria-label="Hledat specialistu nebo poznámku" placeholder="Hledat" value={q} onChange={(e) => setQ(e.target.value)} /><select aria-label="Štítek" value={tag} onChange={(e) => setTag(e.target.value)}><option value="">Všechny štítky</option>{tags.map((t) => <option key={t}>{t}</option>)}<option value="-">Bez štítku</option></select><button type="button" className="btn" aria-pressed={only} onClick={() => setOnly(!only)}>Jen garanti</button><select aria-label="Dovednost" value={skill} onChange={(e) => setSkill(e.target.value)}><option value="">Všechny dovednosti</option>{SKILLS.map((s) => <option key={s}>{s}</option>)}</select>
    <select aria-label="Stav" value={st} onChange={(e) => setSt(e.target.value)}><option value="">Všechny stavy</option>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>}>
    {list.length ? <div className="scroll"><table><thead><tr><th>Jméno</th><th>Kurz</th><th>Umí nejlépe</th><th className="r">Týdně</th><th className="r">Zakázky</th><th>Stav</th><th></th></tr></thead><tbody>{list.map((p) => <tr key={p.user_id}>
      <td>{p.photo && <img className="face" src={p.photo} alt="" width="48" height="48" />}<strong>{p.full_name}</strong>{p.garant ? <> <span className="tag schvaleny">Garant</span></> : p.bio && <> <span className="tag ceka">Chce být garant</span></>}<small><a href={"mailto:" + p.email}>{p.email}</a>{p.phone && <> · {p.phone}</>}</small>
        {edit === p.user_id ? <NoteForm user={p.user_id} tags={tags} close={() => setEdit("")} /> : <><p className="labels">{noteOf(p.user_id)?.tags.map((t) => <button key={t} type="button" className="label" title={"Ukázat všechny se štítkem " + t} onClick={() => setTag(t)}>{t}</button>)}<button type="button" className="link" onClick={() => setEdit(p.user_id)}>{noteOf(p.user_id) ? "Upravit poznámku" : "Přidat štítek nebo poznámku"}</button></p>{noteOf(p.user_id)?.note && <p className="private">{noteOf(p.user_id)!.note}</p>}</>}</td><td>{p.course} {p.course_year}{p.bio && <small>{p.bio}</small>}</td>
      <td>{p.skill}{(p.wants_calls || p.portfolio_url) && <small>{p.wants_calls && "chce volat firmám "}{p.portfolio_url && <a href={href(p.portfolio_url)} target="_blank" rel="noreferrer">ukázka práce</a>}</small>}</td>
      <td className="r">{hod(p.hours_week ?? 0)}</td><td className="r">{count(p.user_id)}</td><td><span className={"tag " + p.status}>{ST[p.status]}</span></td>
      <td className="r">{p.status === "schvaleny" ? <button className="link" disabled={busy} onClick={() => run(() => api.setStatus(p.user_id, "pozastaveny"), "Přístup je zrušený.")}>Zrušit přístup</button> : <button className="btn primary" disabled={busy} onClick={() => run(() => api.setStatus(p.user_id, "schvaleny"), p.full_name + " má přístup k úkolům.")}>{p.status === "ceka" ? "Schválit" : "Obnovit"}</button>}
        {p.garant ? <><br /><button className="link" disabled={busy} onClick={() => run(() => api.setGarant(p.user_id, false), p.full_name + " už není garant.")}>Odebrat garanta</button></> : <><br /><button className={p.bio ? "btn primary" : "link"} disabled={busy} onClick={() => run(() => api.setGarant(p.user_id, true), p.full_name + " je garant.")}>Udělat garantem</button></>}</td></tr>)}</tbody></table></div> : <Empty>Nikdo tu není.</Empty>}
  </Section>;
}

/** Soukromé: štítky a poznámku vidí jen správce, specialista ne. */
function NoteForm({ user, tags, close }: { user: string; tags: string[]; close: () => void }) {
  const { data, api, run, busy } = useApp(), old = data.notes.find((n) => n.user_id === user);
  const [mine, setMine] = useState(old?.tags ?? []), [fresh, setFresh] = useState("");
  const add = (list: string[]) => [...list, ...fresh.split(",").map((t) => t.trim().slice(0, 40)).filter((t) => t && !list.some((x) => x.toLowerCase() === t.toLowerCase()))];
  const flip = (t: string) => setMine((m) => m.includes(t) ? m.filter((x) => x !== t) : [...m, t]);
  return <form className="reveal" onSubmit={async (e) => { const f = read(e); if (await run(() => api.saveNote({ user_id: user, tags: add(mine), note: f.note as string | null }), "Poznámka je uložená.")) close(); }}>
    <p className="labels">{[...new Set([...tags, ...mine])].map((t) => <button key={t} type="button" className="label" aria-pressed={mine.includes(t)} onClick={() => flip(t)}>{t}</button>)}</p>
    <Field label="Nový štítek" hint="Víc štítků oddělte čárkou."><input value={fresh} maxLength={200} placeholder="např. Umí volat" onChange={(e) => setFresh(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setMine(add(mine)); setFresh(""); } }} /></Field>
    <Field label="Poznámka" hint="Vidíte ji jen vy jako správce."><textarea name="note" rows={3} maxLength={4000} defaultValue={old?.note ?? ""} /></Field>
    <button className="btn primary" disabled={busy}>Uložit</button><button type="button" className="link" onClick={close}>Zavřít bez uložení</button></form>;
}

/** Fáze klienta se počítá z toho, co se opravdu stalo. Ručně se nic nepřepíná. */
export function stage(d: Data, c: Client): [string, string] {
  const p = d.projects.filter((x) => x.client_id === c.id);
  if (p.some((x) => x.status === "bezi")) return ["zakazka", "Běží zakázka"];
  if (d.interests.some((i) => i.client_id === c.id)) return ["zajem", "Má zájem"];
  if (p.length) return ["hotovo", "Hotový klient"];
  if (d.audits.some((a) => a.client_id === c.id)) return ["audit", "Má kontrolu"];
  return ["novy", "Nový"];
}

export function Clients({ id }: { id?: string }) {
  const { data } = useApp();
  const [q, setQ] = useState("");
  const one = data.clients.find((c) => c.id === id);
  if (one) return <ClientDetail key={one.id} c={one} />;
  const list = data.clients.filter((c) => (c.company + " " + (c.web ?? "") + " " + (c.contact_name ?? "")).toLowerCase().includes(q.toLowerCase()));
  return <Section title="Klienti" side={<input className="search" type="search" aria-label="Hledat klienta" placeholder="Hledat" value={q} onChange={(e) => setQ(e.target.value)} />}>
    <AddFirm />
    {list.length ? <div className="scroll"><table className="rows"><thead><tr><th>Firma</th><th>Fáze</th><th className="r">Barometr</th><th>Chce</th><th>Od</th></tr></thead><tbody>{list.map((c) => { const [k, l] = stage(data, c), a = data.audits.find((x) => x.client_id === c.id), w = data.interests.filter((i) => i.client_id === c.id); return <tr key={c.id} onClick={() => { location.hash = "klienti/" + c.id; }}>
      <td><a href={"#klienti/" + c.id}><strong>{c.company}</strong></a><small>{c.contact_name ?? c.web ?? "bez kontaktu"}</small></td><td><span className={"tag " + k}>{l}</span></td><td className="r">{a ? a.score + " %" : "–"}</td><td>{w.length ? w[0].service + (w.length > 1 ? ` a další (${w.length - 1})` : "") : "–"}</td><td>{den(c.created_at)}</td></tr>; })}</tbody></table></div>
      : <Empty>{data.clients.length ? "Nic takového tu není." : "Zatím žádná firma. Přibude registrací, nebo ji zapíšete tady."}</Empty>}</Section>;
}

/** Účet si firma zakládá sama: heslo zná jen ona a sama potvrdí podmínky. Spojí se podle ověřeného e-mailu. */
function Invite({ c }: { c: Client }) {
  const { run } = useApp();
  if (!c.email) return <p className="meta">Firma nemá účet. Doplňte její e-mail a půjde pozvat.</p>;
  const text = `Dobrý den,

připravili jsme vám účet v AIO marketing. Uvidíte v něm, jak pokračuje práce na vašem webu, najdete tam soubory a můžete nám psát.

1. Otevřete https://aiomarketing.cz/app/#registrace-firma
2. Zaregistrujte se e-mailem ${c.email}. Na jiný e-mail by se účet s vaší zakázkou nespojil.
3. Potvrďte odkaz, který vám přijde do e-mailu.

Kdybyste si nevěděli rady, zavolejte na 606 663 826.

Michal Míček
Edu Partners`;
  return <><p className="meta">Firma nemá účet. Pracovat můžete i bez něj. Až se zaregistruje s e-mailem {c.email}, uvidí tu své zakázky, kontrolu webu, soubory i zprávy.</p>
    <p className="filters"><a className="btn" href={`mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent("Váš účet v AIO marketing")}&body=${encodeURIComponent(text)}`}>Napsat pozvánku</a><button type="button" className="btn" onClick={() => run(() => navigator.clipboard.writeText(text), "Pozvánka je zkopírovaná.")}>Zkopírovat pozvánku</button></p></>;
}

function ClientDetail({ c }: { c: Client }) {
  const { data, api, run, busy } = useApp();
  const audits = data.audits.filter((a) => a.client_id === c.id), a = audits[0], wants = data.interests.filter((i) => i.client_id === c.id), web = a?.url ?? c.web, orders = data.projects.filter((p) => p.client_id === c.id);
  const owner = data.profiles.find((p) => p.user_id === c.user_id), [service, setService] = useState(wants[0]?.service ?? SERVICES[0].name);
  return <><p><a href="#klienti">Zpět na klienty</a></p>
    <Section title={c.company} side={<span className={"tag " + stage(data, c)[0]}>{stage(data, c)[1]}</span>}>
      <dl className="info">{([["Kontakt", c.contact_name], ["E-mail", c.email && <a href={"mailto:" + c.email}>{c.email}</a>], ["Telefon", c.phone && <a href={"tel:" + c.phone.replace(/\s/g, "")}>{c.phone}</a>], ["Web", c.web && <a href={href(c.web)} target="_blank" rel="noreferrer">{c.web.replace(/^https?:\/\//, "")}</a>], ["Trápí ho", c.goal], ["Přivedl", data.profiles.find((p) => p.user_id === c.brought_by)?.full_name], ["Poznámka", c.note]] as const).filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {owner ? <p>{owner.status === "pozastaveny" ? <><span className="tag pozastaveny">Účet je zrušený</span> <button className="link" disabled={busy} onClick={() => run(() => api.setStatus(owner.user_id, "schvaleny"), "Účet je obnovený.")}>Obnovit účet</button></> : <Reveal label="Zrušit účet" link>{(close) => <><p>Firma se do portálu nedostane. Údaje zůstanou a účet můžete obnovit.</p><button className="btn danger" disabled={busy} onClick={async () => { if (await run(() => api.setStatus(owner.user_id, "pozastaveny"), "Účet je zrušený.")) close(); }}>Ano, zrušit účet</button></>}</Reveal>}</p> : <Invite c={c} />}
      <Reveal label="Upravit údaje" link>{(close) => <form onSubmit={async (e) => { if (await run(() => api.setClient(c.id, read(e)), "Údaje jsou uložené.")) close(); }}>
        <div className="two"><Field label="Firma"><input name="company" required minLength={2} maxLength={160} defaultValue={c.company} /></Field><Field label="Web"><input name="web" maxLength={300} defaultValue={c.web ?? ""} /></Field>
          <Field label="Kontaktní osoba"><input name="contact_name" maxLength={120} defaultValue={c.contact_name ?? ""} /></Field>{!c.user_id && <Field label="E-mail" hint="Podle něj se firma spojí s účtem."><input name="email" type="email" maxLength={200} defaultValue={c.email ?? ""} /></Field>}<Field label="Telefon"><input name="phone" type="tel" maxLength={40} defaultValue={c.phone ?? ""} /></Field></div>
        <Field label="Poznámka" hint="S účtem ji může vidět i firma, nic soukromého sem nepište."><textarea name="note" rows={3} maxLength={2000} defaultValue={c.note ?? ""} /></Field><button className="btn primary" disabled={busy}>Uložit údaje</button></form>}</Reveal>
    </Section>
    <Section title="Zakázky">{wants.length > 0 && <p className="note"><strong>Vybral si:</strong> {wants.map((w) => w.service).join(", ")}</p>}
      {orders.map((p) => <p key={p.id}><a href="#zakazky">{p.name}</a> · {kc(Number(p.price))} · {den(p.started_on)} · <Due p={p} /></p>)}
      <Reveal primary={wants.length > 0} label="Založit zakázku">{(close) => <form onSubmit={async (e) => { const f = read(e); if (await run(() => api.call("aio_new_project", { p_client: c.id, p_service: service, p_price: Number(f.price), p_ambassador: f.ambassador, p_start: f.start, p_due: f.due }), "Zakázka běží, úkoly jsou volné.")) close(); }}>
        <div className="two"><Field label="Služba"><select value={service} onChange={(e) => setService(e.target.value)}>{SERVICES.map((s) => <option key={s.name}>{s.name}</option>)}</select></Field><Field label="Cena bez DPH"><input key={service} name="price" type="number" min={0} defaultValue={SERVICES.find((s) => s.name === service)?.price} required /></Field><Field label="Ambasador"><Ambassador name="ambassador" /></Field><Field label="Datum zakázky"><input name="start" type="date" defaultValue={iso()} required /></Field><Field label="Předpokládané dokončení"><input name="due" type="date" defaultValue={iso(30)} required /></Field></div>
        <p className="meta">Zakládejte, až klient potvrdí nabídku a víte, že na to máte lidi.</p><button className="btn primary" disabled={busy}>Založit</button></form>}</Reveal></Section>
    <Section title="Kontrola webu" side={web && <button className="btn" disabled={busy} onClick={() => run(async () => { const r = await api.audit(web); await api.call("aio_attach_audit", { p_run: r.id, p_client: c.id }); }, "Kontrola je hotová.")}>{busy ? "Kontroluji…" : a ? "Zkontrolovat znovu" : "Zkontrolovat web"}</button>}>
      {a ? <div className="split"><Barometer score={a.score} before={audits[1]?.score} /><Findings items={a.items} /></div> : <Empty>{web ? "Web ještě není zkontrolovaný." : "Firma nemá zapsaný web."}</Empty>}<History list={audits} /></Section>
    <Section title="Soubory"><Docs client={c.id} kind="audit" /><Docs client={c.id} kind="report" />
      <Reveal label="Nahrát PDF">{(close) => <form onSubmit={async (e) => { const file = (e.currentTarget.elements.namedItem("file") as HTMLInputElement).files![0], f = read(e); if (await run(() => api.addDoc(c.id, f.kind as "audit", String(f.title), file), "Klient soubor vidí.")) close(); }}>
        <div className="two"><Field label="Typ"><select name="kind"><option value="report">Měsíční report</option><option value="audit">Audit</option></select></Field><Field label="Název"><input name="title" required maxLength={120} /></Field><Field label="PDF, nejvýš 20 MB"><input name="file" type="file" accept="application/pdf" required /></Field></div><button className="btn primary" disabled={busy}>Nahrát</button></form>}</Reveal></Section>
    <Section title="Zprávy"><Chat client={c.id} /></Section></>;
}

function Ambassador({ value, name, onChange }: { value?: string; name?: string; onChange?: (v: string) => void }) {
  const { data } = useApp();
  return <select name={name} aria-label="Ambasador" {...(onChange ? { value, onChange: (e: { target: { value: string } }) => onChange(e.target.value) } : {})}><option value="">Zatím nikdo</option>{Object.entries(data.team).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>;
}

export function Projects() {
  const { data, api, run, busy } = useApp();
  if (!data.projects.length) return <Section title="Zakázky"><Empty>Zatím žádná zakázka. Založíte ji u klienta.</Empty></Section>;
  return <>{data.projects.map((p) => { const lead = data.clients.find((c) => c.id === p.client_id)?.brought_by, people = (Number(p.price) * Number(p.people_pct)) / 100, tasks = data.tasks.filter((t) => t.project_id === p.id); return (
    <Section key={p.id} title={p.name} side={<div className="filters"><Ambassador value={p.ambassador ?? ""} onChange={(v) => run(() => api.setProject(p.id, { ambassador: v || null }))} /><select aria-label="Stav zakázky" value={p.status} disabled={busy} onChange={(e) => run(() => api.setProject(p.id, { status: e.target.value as "bezi" }))}><option value="bezi">Běží</option><option value="hotovo">Hotovo</option><option value="zaplaceno">Zaplaceno</option></select></div>}>
      <dl className="facts"><div><dt>Datum zakázky</dt><dd>{den(p.started_on)}</dd></div><div><dt>Předpokládané dokončení</dt><dd>{p.due_on ? den(p.due_on) : "–"} {late(p) && <span className="tag late">Po termínu</span>}</dd></div><div><dt>Cena bez DPH</dt><dd>{kc(Number(p.price))}</dd></div><div><dt>Lidem ({Number(p.people_pct)} %)</dt><dd>{kc(people)}</dd></div><div><dt>Edu Partners</dt><dd>{kc(Number(p.price) - people)}</dd></div><div><dt>Úkoly</dt><dd>{tasks.filter((t) => t.status === "hotovo").length} z {tasks.length}</dd></div></dl>
      <Reveal label="Změnit termín" link>{(close) => <form onSubmit={async (e) => { const f = read(e); if (await run(() => api.setProject(p.id, { started_on: String(f.start), due_on: f.due as string | null }), "Termín je uložený.")) close(); }}>
        <div className="two"><Field label="Datum zakázky"><input name="start" type="date" defaultValue={p.started_on} required /></Field><Field label="Předpokládané dokončení"><input name="due" type="date" defaultValue={p.due_on ?? ""} /></Field></div><button className="btn primary" disabled={busy}>Uložit termín</button></form>}</Reveal>
      {lead && <p className="meta">Klienta přivedl: {data.profiles.find((x) => x.user_id === lead)?.full_name}. Provize se zatím nepočítá.</p>}
      <details open={tasks.some((t) => t.status === "kontrola")}><summary>Úkoly</summary><div className="board">{tasks.map((t) => <TaskCard key={t.id} t={t} />)}</div></details>
      <details><summary>Podíly</summary><Shares project={p.id} /></details>
    </Section>); })}</>;
}
