import { useState } from "react";
import { Empty, Field, Section, den, kc, read, useApp } from "./ui";
import { GOALS, PLAIN_TASK, SERVICES, type Service } from "./services";
import { Barometer, Findings, History } from "./Start";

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

const cena = (s: Service) => (s.unit === "od" ? "od " : "") + kc(s.price) + (s.unit === "mesic" ? " měsíčně" : s.unit === "hodina" ? " za hodinu" : "");

function Picker() {
  const { data, api, run, busy } = useApp();
  const saved = data.interests.map((i) => i.service);
  const [on, setOn] = useState<string[]>(() => saved.length || data.projects.length ? saved : GOALS.find((g) => g.label === data.clients[0]?.goal)?.pick ?? []);
  const bad = (data.audits[0]?.items ?? []).filter((i) => i.status !== "ok").map((i) => i.key);
  // Co už pro klienta děláme, se znovu nenabízí
  const offer = SERVICES.filter((s) => !data.projects.some((p) => p.status === "bezi" && p.name.startsWith(s.name + ":")));
  const picked = offer.filter((s) => on.includes(s.name));
  const sum = (u: Service["unit"][]) => picked.filter((s) => u.includes(s.unit)).reduce((a, s) => a + s.price, 0);
  const once = sum(["jednou", "od"]), month = sum(["mesic"]), hourly = picked.some((s) => s.unit === "hodina");
  const same = on.length === saved.length && on.every((x) => saved.includes(x));
  return <Section title={data.projects.length ? "Co dalšího chcete vyřešit?" : "Co chcete vyřešit?"}>
    <p className="lead">Zapněte, co se vás týká. Nic tím neobjednáváte, nejdřív se vám ozveme.</p>
    <ul className="switches">{offer.map((s) => { const active = on.includes(s.name); return <li key={s.name} className={active ? "on" : ""}>
      <label><input type="checkbox" role="switch" checked={active} onChange={() => setOn(active ? on.filter((x) => x !== s.name) : [...on, s.name])} />
        <span className="txt"><strong>{s.want}</strong>{s.check?.some((c) => bad.includes(c)) && <em className="tag">Pomůže vašemu výsledku</em>}<span>{s.solves}</span></span><span className="cost">{cena(s)}</span></label></li>; })}</ul>
    <div className="total" aria-live="polite"><p>{picked.length === 0 ? "Zatím nemáte nic vybrané." : <><strong>{[once > 0 && (picked.some((s) => s.unit === "od") ? "od " : "") + kc(once) + " jednorázově", month > 0 && kc(month) + " měsíčně", hourly && "texty a grafika podle rozsahu"].filter(Boolean).join(" + ")}</strong><br />Ceny jsou bez DPH.</>}</p>
      <button className="btn primary" disabled={busy || same} onClick={() => run(() => api.call("aio_set_wants", { p_services: on }), "Výběr máme. Ozveme se vám.")}>{same && saved.length ? "Výběr je odeslaný" : "Odeslat výběr"}</button></div>
    <p className="meta">Potřebujete něco jiného? Napište nám to vlastními slovy v záložce Zprávy.</p>
  </Section>;
}

export function ClientHome() {
  const { data, api, run, busy } = useApp();
  const c = data.clients[0];
  if (!c) return <Empty>K účtu není připojená firma. Napište na michal.micek@edu-partners.cz.</Empty>;
  const a = data.audits[0], web = a?.url ?? c.web;
  const again = (u: string) => run(async () => { const r = await api.audit(u); await api.call("aio_attach_audit", { p_run: r.id, p_client: null }); }, "Kontrola je hotová.");
  return <>
    {data.projects.map((p) => { const t = data.tasks.filter((x) => x.project_id === p.id), done = t.filter((x) => x.status === "hotovo").length; return (
      <Section key={p.id} title={"Co pro vás děláme"} side={<p className="meta">{p.status === "bezi" && p.due_on && <>Předpokládané dokončení {den(p.due_on)} · </>}Hotovo {done} z {t.length}</p>}>
        <progress max={t.length} value={done}>{done} z {t.length}</progress>
        <details><summary>{SERVICES.find((s) => p.name.startsWith(s.name))?.want ?? p.name}</summary><ol className="steps">{t.map((x) => <li key={x.id} className={x.status}><span>{PLAIN_TASK[x.title] ?? x.title}</span><span className="state">{x.status === "hotovo" ? "Hotovo" : x.status === "volne" ? "Čeká" : "Pracujeme na tom"}</span></li>)}</ol></details>
      </Section>); })}
    <Section title="Jak vás vidí umělá inteligence" side={web && <button className="btn" disabled={busy} onClick={() => again(web)}>{busy ? "Kontroluji…" : "Zkontrolovat znovu"}</button>}>
      {a ? <div className="split"><Barometer score={a.score} before={data.audits[1]?.score} /><Findings items={a.items} /></div>
        : web ? <p>Web ještě nemáme zkontrolovaný. Spusťte kontrolu tlačítkem.</p>
        : <form className="inline" onSubmit={(e) => { const f = read(e); void again(String(f.web)); }}><Field label="Adresa webu"><input name="web" placeholder="www.vasefirma.cz" required maxLength={300} /></Field><button className="btn primary" disabled={busy}>Zkontrolovat</button></form>}
      <History list={data.audits} /><Docs client={c.id} kind="audit" />
    </Section>
    <Picker />
  </>;
}

export function ClientReports() {
  const { data } = useApp();
  const c = data.clients[0];
  return <Section title="Kolik lidí k vám přišlo a co je zajímalo">{c && data.documents.some((d) => d.kind === "report") ? <Docs client={c.id} kind="report" />
    : <p>Tady najdete každý měsíc přehled: kolik lidí na web přišlo, na co se dívali a kolik jich kliklo na telefon. První přijde po celém měsíci měření. Se zapnutím vám pomůže poradce ve zprávách.</p>}</Section>;
}

export function ClientChat() {
  const { data } = useApp();
  const c = data.clients[0], amb = data.projects.map((p) => p.ambassador && data.team[p.ambassador]).find(Boolean);
  return <Section title="Zprávy" side={amb ? <p className="meta">Váš poradce: {amb}</p> : undefined}>{c && <Chat client={c.id} />}</Section>;
}
