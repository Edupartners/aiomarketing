import { Empty, Field, Section, den, read, useApp } from "./ui";
import type { Audit, Light } from "./types";

const LIGHT: Record<Light, string> = { ok: "V pořádku", pozor: "Zlepšit", chyba: "Chybí" };

export function AuditView({ a }: { a: Audit }) {
  return <div className="audit">{a.summary && <p className="lead">{a.summary}</p>}
    <ul>{a.items.map((i) => <li key={i.title} className={i.status}><strong>{i.title}</strong><span className="light">{LIGHT[i.status]}</span><p>{i.note}</p></li>)}</ul><p className="meta">Audit ze dne {den(a.created_at)}</p></div>;
}

export function Chat({ client }: { client: string }) {
  const { data, api, run, busy } = useApp();
  const list = data.messages.filter((m) => m.client_id === client);
  return <div className="chat">{list.map((m) => <div key={m.id} className={m.author === data.uid ? "msg me" : "msg"}><p className="meta">{m.author_name}, {den(m.created_at)}</p><p>{m.body}</p></div>)}
    {!list.length && <Empty>Zatím žádné zprávy.</Empty>}
    <form onSubmit={async (e) => { const el = e.currentTarget, f = read(e); if (await run(() => api.call("aio_send", { p_client: client, p_body: f.body }))) el.reset(); }}>
      <Field label="Nová zpráva"><textarea name="body" rows={3} required maxLength={4000} /></Field><button className="btn primary" disabled={busy}>Odeslat zprávu</button></form></div>;
}

export function Docs({ client, kind }: { client: string; kind: "audit" | "report" }) {
  const { data, api, run } = useApp();
  const list = data.documents.filter((d) => d.client_id === client && d.kind === kind);
  return <>{list.map((d) => <button key={d.id} className="doc" onClick={() => run(() => api.openDoc(d))}><strong>{d.title}</strong><span>Stáhnout PDF · {den(d.created_at)}</span></button>)}</>;
}

const OFFER: [string, string, string][] = [
  ["GEO Visible balíček", "10 000 Kč", "Podrobný audit, technické opravy, strukturovaná data, texty pro AI a kontrola před a po. Nejvýš pět stránek webu."],
  ["Měsíční péče a report", "399 Kč měsíčně", "Report z Google Analytics a až 30 minut úprav webu každý měsíc. Zaváděcí cena."],
];
const EXTRA = ["Google Analytics", "SEO webu", "Profil firmy na sítích", "Texty a grafika", "Jednoduchý web"];

export function ClientHome() {
  const { data, api, run, busy } = useApp();
  const c = data.clients[0];
  if (!c) return <Empty>K účtu není připojená firma. Napište na michal.micek@edu-partners.cz.</Empty>;
  const audit = data.audits[0];
  const wants = (s: string) => data.interests.some((i) => i.service === s);
  const want = (s: string) => run(() => api.call("aio_want", { p_service: s }), "Děkujeme, ozveme se vám.");
  return <>
    <Section title="Výsledek GEO auditu">
      {audit ? <AuditView a={audit} /> : <p className="note">Audit webu {c.web} připravujeme. Výsledek uvidíte tady.</p>}
      <Docs client={c.id} kind="audit" />
    </Section>
    {data.projects.map((p) => { const t = data.tasks.filter((x) => x.project_id === p.id), done = t.filter((x) => x.status === "hotovo").length; return (
      <Section key={p.id} title="Jak pokračujeme" side={<p className="meta">Hotovo {done} z {t.length}</p>}>
        <progress max={t.length} value={done}>{done} z {t.length}</progress>
        <ol className="steps">{t.map((x) => <li key={x.id} className={x.status}><strong>{x.title}</strong><span>{x.status === "hotovo" ? "Hotovo" : x.status === "volne" ? "Čeká" : "Pracujeme na tom"}</span></li>)}</ol>
      </Section>); })}
    <Section title="Co vám můžeme nabídnout">
      <div className="offer">{OFFER.map(([n, price, text]) => <div key={n}><h3>{n}</h3><p className="price">{price}</p><p>{text}</p>
        <button className="btn primary" disabled={busy || wants(n)} onClick={() => want(n)}>{wants(n) ? "Zájem máme zapsaný" : "Mám zájem"}</button></div>)}</div>
      <p className="meta">Ceny jsou bez DPH. Tlačítkem nic neobjednáváte, jen se vám ozveme. Že vás AI doporučí, poctivě zaručit nejde.</p>
      <h3>Doplňky</h3><div className="extras">{EXTRA.map((s) => <button key={s} className="btn" disabled={busy || wants(s)} onClick={() => want(s)}>{s}{wants(s) ? " ✓" : ""}</button>)}</div>
    </Section>
  </>;
}

export function ClientReports() {
  const { data } = useApp();
  const c = data.clients[0];
  return <Section title="Měsíční reporty">{c && data.documents.some((d) => d.kind === "report") ? <Docs client={c.id} kind="report" />
    : <p>Report z Google Analytics se tu objeví po prvním celém měsíci měření. Potřebujeme k tomu přístup ke čtení vašich dat. Pomůže vám s tím váš poradce ve zprávách.</p>}</Section>;
}

export function ClientChat() {
  const { data } = useApp();
  const c = data.clients[0], amb = data.projects.map((p) => p.ambassador && data.team[p.ambassador]).find(Boolean);
  return <Section title="Zprávy" side={amb ? <p className="meta">Váš poradce: {amb}</p> : undefined}>{c && <Chat client={c.id} />}</Section>;
}
