import { useState } from "react";
import { Empty, Field, Reveal, Section, den, hod, href, kc, read, useApp } from "./ui";
import type { AuditItem, Light, Profile } from "./types";
import { AuditView, Chat, Docs } from "./Client";
import { Shares, TaskCard } from "./Graduate";
import { SKILLS } from "./Auth";

const ST: Record<Profile["status"], string> = { ceka: "Čeká na schválení", schvaleny: "Schválený", pozastaveny: "Pozastavený" };

export function Graduates() {
  const { data, api, run, busy } = useApp();
  const [skill, setSkill] = useState(""), [st, setSt] = useState("");
  const all = data.profiles.filter((p) => p.role === "absolvent");
  const list = all.filter((p) => (!skill || p.skill === skill) && (!st || p.status === st));
  const count = (u: string) => new Set(data.tasks.filter((t) => t.assignee === u).map((t) => t.project_id)).size;
  return <Section title="Absolventi" side={<p className="meta">{all.length} přihlášených, {all.filter((p) => p.status === "ceka").length} čeká</p>}>
    <div className="filters"><Field label="Dovednost"><select value={skill} onChange={(e) => setSkill(e.target.value)}><option value="">Všechny</option>{SKILLS.map((s) => <option key={s}>{s}</option>)}</select></Field>
      <Field label="Stav"><select value={st} onChange={(e) => setSt(e.target.value)}><option value="">Všechny</option>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field></div>
    {list.length ? <div className="scroll"><table><thead><tr><th>Jméno</th><th>Kurz</th><th>Umí nejlépe</th><th className="r">Týdně</th><th className="r">Zakázky</th><th>Stav</th><th></th></tr></thead><tbody>{list.map((p) => <tr key={p.user_id}>
      <td><strong>{p.full_name}</strong><br /><a href={"mailto:" + p.email}>{p.email}</a>{p.phone && <><br />{p.phone}</>}</td><td>{p.course} {p.course_year}</td>
      <td>{p.skill}{p.wants_calls && <><br /><span className="meta">chce volat firmám</span></>}{p.portfolio_url && <><br /><a href={href(p.portfolio_url)} target="_blank" rel="noreferrer">ukázka práce</a></>}</td>
      <td className="r">{hod(p.hours_week ?? 0)}</td><td className="r">{count(p.user_id)}</td><td><span className={"tag " + p.status}>{ST[p.status]}</span></td>
      <td>{p.status === "schvaleny" ? <button className="link" disabled={busy} onClick={() => run(() => api.setStatus(p.user_id, "pozastaveny"))}>Pozastavit</button> : <button className="btn primary" disabled={busy} onClick={() => run(() => api.setStatus(p.user_id, "schvaleny"), p.full_name + " má přístup k nástěnce.")}>Schválit</button>}</td></tr>)}</tbody></table></div> : <Empty>Nikdo tu zatím není.</Empty>}
  </Section>;
}

const CHECKS = ["Dostupnost webu pro AI", "Údaje o firmě", "Strukturovaná data", "Texty a odpovědi", "Zmínky mimo web"];

function AmbassadorSelect({ value, name, onChange }: { value?: string; name?: string; onChange?: (v: string) => void }) {
  const { data } = useApp();
  return <select name={name} defaultValue={onChange ? undefined : value} value={onChange ? value : undefined} onChange={onChange && ((e) => onChange(e.target.value))}><option value="">Zatím nikdo</option>{Object.entries(data.team).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>;
}

export function Clients() {
  const { data, api, run, busy } = useApp();
  if (!data.clients.length) return <Section title="Klienti"><Empty>Zatím žádná firma. Přibude registrací nebo ji zapíše konzultant.</Empty></Section>;
  return <>{data.clients.map((c) => { const audit = data.audits.find((a) => a.client_id === c.id), wants = data.interests.filter((i) => i.client_id === c.id); return (
    <Section key={c.id} title={c.company} side={<p className="meta">{c.user_id ? "Má účet" : "Bez účtu"} · od {den(c.created_at)}</p>}>
      <p>{c.web && <><a href={href(c.web)} target="_blank" rel="noreferrer">{c.web}</a> · </>}{[c.contact_name, c.email, c.phone].filter(Boolean).join(" · ")}{c.brought_by && <> · přivedl: {data.profiles.find((p) => p.user_id === c.brought_by)?.full_name}</>}</p>
      {c.note && <p className="note">{c.note}</p>}{wants.length > 0 && <p className="note"><strong>Má zájem o:</strong> {wants.map((w) => w.service).join(", ")}</p>}
      {audit && <details><summary>Poslední audit z {den(audit.created_at)}</summary><AuditView a={audit} /></details>}<Docs client={c.id} kind="audit" /><Docs client={c.id} kind="report" />
      <details><summary>Zprávy ({data.messages.filter((m) => m.client_id === c.id).length})</summary><Chat client={c.id} /></details>
      <div className="acts">
        <Reveal primary={!audit} label={audit ? "Nový audit" : "Zapsat audit"}>{(close) => <form onSubmit={async (e) => {
          const f = read(e), items: AuditItem[] = CHECKS.map((title, i) => ({ title, status: f["s" + i] as Light, note: String(f["n" + i] ?? "") }));
          if (await run(() => api.addAudit(c.id, String(f.summary ?? ""), items), "Audit vidí klient v portálu.")) close(); }}>
          <Field label="Shrnutí pro majitele"><textarea name="summary" rows={2} required /></Field>
          {CHECKS.map((t, i) => <div key={t} className="two"><Field label={t}><select name={"s" + i} defaultValue="pozor"><option value="ok">V pořádku</option><option value="pozor">Zlepšit</option><option value="chyba">Chybí</option></select></Field><Field label="Poznámka"><input name={"n" + i} /></Field></div>)}
          <button className="btn primary" disabled={busy}>Zveřejnit klientovi</button></form>}</Reveal>
        <Reveal label="Nahrát PDF">{(close) => <form onSubmit={async (e) => { const file = (e.currentTarget.elements.namedItem("file") as HTMLInputElement).files![0], f = read(e); if (await run(() => api.addDoc(c.id, f.kind as "audit", String(f.title), file), "Soubor je v portálu klienta.")) close(); }}>
          <div className="two"><Field label="Typ"><select name="kind"><option value="audit">Audit</option><option value="report">Měsíční report</option></select></Field><Field label="Název"><input name="title" required maxLength={120} /></Field></div>
          <Field label="PDF"><input name="file" type="file" accept="application/pdf" required /></Field><button className="btn primary" disabled={busy}>Nahrát</button></form>}</Reveal>
        <Reveal label="Založit zakázku">{(close) => <form onSubmit={async (e) => { const f = read(e); if (await run(() => api.call("aio_new_geo_project", { p_client: c.id, p_price: Number(f.price), p_ambassador: f.ambassador }), "Úkoly jsou na nástěnce.")) close(); }}>
          <p>Založí GEO Visible balíček se šesti úkoly na 20 hodin.</p>
          <div className="two"><Field label="Cena bez DPH"><input name="price" type="number" min={0} step={1} defaultValue={10000} required /></Field><Field label="Ambasador"><AmbassadorSelect name="ambassador" /></Field></div>
          <button className="btn primary" disabled={busy}>Zvládneme to, založit</button></form>}</Reveal>
      </div></Section>); })}</>;
}

export function Projects() {
  const { data, api, run, busy } = useApp();
  if (!data.projects.length) return <Section title="Zakázky"><Empty>Zatím žádná zakázka. Založíte ji u klienta.</Empty></Section>;
  return <>{data.projects.map((p) => { const lead = data.clients.find((c) => c.id === p.client_id)?.brought_by, people = (Number(p.price) * Number(p.people_pct)) / 100; return (
    <Section key={p.id} title={p.name} side={<p className="meta">od {den(p.created_at)}</p>}>
      <dl className="facts"><div><dt>Cena bez DPH</dt><dd>{kc(Number(p.price))}</dd></div><div><dt>Lidem ({Number(p.people_pct)} %)</dt><dd>{kc(people)}</dd></div><div><dt>Edu Partners</dt><dd>{kc(Number(p.price) - people)}</dd></div></dl>
      {lead && <p className="note">Klienta přivedl: {data.profiles.find((x) => x.user_id === lead)?.full_name}. Provize zatím není v aplikaci nastavená.</p>}
      <div className="filters"><Field label="Ambasador"><AmbassadorSelect value={p.ambassador ?? ""} onChange={(v) => run(() => api.setProject(p.id, { ambassador: v || null }))} /></Field>
        <Field label="Stav"><select value={p.status} disabled={busy} onChange={(e) => run(() => api.setProject(p.id, { status: e.target.value as "bezi" }))}><option value="bezi">Běží</option><option value="hotovo">Hotovo</option><option value="zaplaceno">Zaplaceno klientem</option></select></Field></div>
      <h3>Podíly</h3><Shares project={p.id} />
      <details open={data.tasks.some((t) => t.project_id === p.id && t.status === "kontrola")}><summary>Úkoly</summary><div className="board">{data.tasks.filter((t) => t.project_id === p.id).map((t) => <TaskCard key={t.id} t={t} />)}</div></details>
    </Section>); })}</>;
}
