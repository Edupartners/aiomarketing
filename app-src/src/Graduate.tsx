import { useEffect, useState } from "react";
import { Empty, Field, Reveal, Section, hod, kc, read, useApp, den } from "./ui";
import type { Client, Share, Task } from "./types";
import { GarantFields, ProfileFields } from "./Auth";
import { Chat } from "./Client";

export function TaskCard({ t }: { t: Task }) {
  const { data, api, run, busy } = useApp();
  const project = data.projects.find((p) => p.id === t.project_id);
  const mine = t.assignee === data.uid;
  const logged = data.time.filter((x) => x.task_id === t.id).reduce((a, b) => a + Number(b.hours), 0);
  const canReview = t.status === "kontrola" && (data.admin || (project?.ambassador === data.uid && !mine));
  return (
    <article className={"task" + (mine ? " mine" : "")}>
      <h4>{t.title}</h4>
      <p className="meta">{project?.name}</p>
      {t.description && <p>{t.description}</p>}
      <p className="meta">Odhad {hod(Number(t.estimate_h))}{t.status !== "volne" && <> · {mine ? "váš úkol" : data.team[t.assignee ?? ""] ?? "bez jména"}</>}
        {logged > 0 && t.status !== "hotovo" && <> · zapsáno {hod(logged)}</>}{t.status === "hotovo" && <> · uznáno {hod(Number(t.approved_h ?? 0))}</>}</p>
      {t.status === "kontrola" && <p className="tag wait">Čeká na kontrolu</p>}
      {t.review_note && <p className="note">Od ambasadora: {t.review_note}</p>}
      {t.status === "volne" && !data.admin && <button className="btn primary" disabled={busy} onClick={() => run(() => api.call("aio_claim", { p_task: t.id }), "Úkol je váš.")}>Vezmu si to</button>}
      {mine && t.status === "dela" && <div className="acts">
        <Reveal label="Zapsat hodiny">{(close) => <form onSubmit={async (e) => { const f = read(e); if (await run(() => api.call("aio_log", { p_task: t.id, p_hours: Number(f.hours), p_note: f.note ?? "" }), "Hodiny jsou zapsané.")) close(); }}>
          <Field label="Hodiny"><input name="hours" type="number" step="0.25" min="0.25" max="24" required /></Field>
          <Field label="Co jste udělali"><input name="note" maxLength={500} /></Field>
          <button className="btn primary" disabled={busy}>Uložit hodiny</button></form>}</Reveal>
        {logged > 0 ? <button className="btn" disabled={busy} onClick={() => run(() => api.call("aio_submit", { p_task: t.id }), "Odesláno ke kontrole.")}>Poslat ke kontrole</button>
          : <button className="link" disabled={busy} onClick={() => run(() => api.call("aio_release", { p_task: t.id }), "Úkol je zase volný.")}>Vrátit mezi volné</button>}
      </div>}
      {canReview && <form className="review" onSubmit={(e) => {
        const f = read(e), ok = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "ano";
        void run(() => api.call("aio_review", { p_task: t.id, p_ok: ok, p_hours: ok ? Number(f.hours ?? 0) : null, p_note: f.note ?? "" }), ok ? "Úkol je hotový." : "Úkol je vrácený k úpravě.");
      }}>
        <Field label="Uznané hodiny" hint={logged > Number(t.estimate_h) ? `Zapsáno ${hod(logged)}, odhad byl ${hod(Number(t.estimate_h))}.` : undefined}><input name="hours" type="number" step="0.25" min="0" required defaultValue={Math.min(logged, Number(t.estimate_h))} /></Field>
        <Field label="Zpětná vazba"><textarea name="note" rows={2} /></Field>
        <div className="acts"><button className="btn primary" value="ano" disabled={busy}>Schválit</button><button className="btn" value="ne" disabled={busy}>Vrátit k úpravě</button></div>
      </form>}
    </article>
  );
}

export function Shares({ project }: { project: string }) {
  const { api, data } = useApp();
  const [rows, setRows] = useState<Share[]>([]);
  useEffect(() => { api.shares(project).then(setRows, () => setRows([])); }, [project, data, api]);
  if (!rows.length) return <Empty>Podíly se spočítají, až bude schválený první úkol.</Empty>;
  return <table><thead><tr><th>Kdo</th><th className="r">Uznané hodiny</th><th className="r">Podíl</th></tr></thead>
    <tbody>{rows.map((r) => <tr key={r.user_id ?? r.full_name} className={r.user_id === data.uid ? "me" : ""}><td>{r.full_name}</td><td className="r">{hod(Number(r.hours))}</td><td className="r">{kc(Number(r.amount))}</td></tr>)}</tbody></table>;
}

export function MyWork() {
  const { data } = useApp();
  const my = data.tasks.filter((t) => t.assignee === data.uid);
  const time = data.time.filter((t) => t.user_id === data.uid);
  const projects = data.projects.filter((p) => my.some((t) => t.project_id === p.id));
  const open = my.filter((t) => t.status !== "hotovo"), led = data.projects.filter((p) => p.ambassador === data.uid).map((p) => p.id), check = data.tasks.filter((t) => t.status === "kontrola" && led.includes(t.project_id) && t.assignee !== data.uid);
  return <>
    {check.length > 0 && <Section title="Čeká na vaši kontrolu"><div className="board">{check.map((t) => <TaskCard key={t.id} t={t} />)}</div></Section>}
    <Section title="Moje úkoly">{open.length ? <div className="board">{open.map((t) => <TaskCard key={t.id} t={t} />)}</div> : <Empty>Nic rozdělaného nemáte. Volné úkoly najdete v <a href="#prehled">přehledu zakázek</a>.</Empty>}</Section>
    <Section title="Moje praxe">
      <dl className="facts"><div><dt>Hotové úkoly</dt><dd>{my.filter((t) => t.status === "hotovo").length}</dd></div><div><dt>Rozdělané</dt><dd>{my.filter((t) => t.status !== "hotovo").length}</dd></div><div><dt>Zapsané hodiny</dt><dd>{hod(time.reduce((a, b) => a + Number(b.hours), 0))}</dd></div></dl>
    </Section>
    {projects.map((p) => <Section key={p.id} title={p.name} side={<p className="meta">{p.status === "zaplaceno" ? "Klient zaplatil" : "Průběžný odhad, vyplácí se po zaplacení klientem"}</p>}><Shares project={p.id} /></Section>)}
    <Section title="Zapsané hodiny">{time.length ? <table><thead><tr><th>Den</th><th>Úkol</th><th>Poznámka</th><th className="r">Hodiny</th></tr></thead><tbody>{time.map((x) => <tr key={x.id}><td>{den(x.created_at)}</td><td>{data.tasks.find((t) => t.id === x.task_id)?.title}</td><td>{x.note}</td><td className="r">{hod(Number(x.hours))}</td></tr>)}</tbody></table> : <Empty>Zatím nemáte zapsané žádné hodiny.</Empty>}</Section>
  </>;
}

export function AddFirm() {
  const { api, run, busy } = useApp();
  return <Reveal primary label="Zapsat firmu">{(close) => <form onSubmit={async (e) => { const p = read(e); if (await run(() => api.call("aio_add_lead", { p }), "Firma je zapsaná. Teď můžete pozvat zástupce.")) close(); }}>
        <div className="two"><Field label="Firma"><input name="company" required minLength={2} maxLength={160} /></Field><Field label="Web"><input name="web" maxLength={300} /></Field>
          <Field label="Kontaktní osoba"><input name="contact_name" maxLength={120} /></Field><Field label="E-mail" hint="Nepovinné. Pozvánku jde poslat i jinak."><input name="email" type="email" maxLength={200} /></Field><Field label="Telefon"><input name="phone" type="tel" maxLength={40} /></Field></div>
        <Field label="Co firma potřebuje"><textarea name="note" rows={3} maxLength={2000} /></Field>
        <button className="btn primary" disabled={busy}>Uložit firmu</button></form>}</Reveal>;
}

/** Pozvánka zástupce: firma je zapsaná, on si jen zvolí heslo a potvrdí podmínky. */
export function Invite({ c, small }: { c: Client; small?: boolean }) {
  const { api, run, busy } = useApp(), [link, setLink] = useState("");
  const text = `Dobrý den,

připravili jsme pro firmu ${c.company} účet v AIO marketing. Uvidíte v něm, jak práce pokračuje, najdete tam soubory a můžete nám psát.

Nic nevyplňujete, stačí si zvolit heslo:
${link}

Odkaz je jen pro vás, platí 30 dní a použít jde jednou.

Kdybyste si nevěděli rady, zavolejte na 606 663 826.

AIO marketing, Edu Partners`;
  if (!link) return <>{!small && <p className="meta">Firma nemá účet. Pracovat můžete i bez něj.</p>}<button type="button" className={small ? "link" : "btn primary"} disabled={busy} onClick={() => run(async () => { const t = await api.invite(c.id); setLink(`${location.origin === "null" ? "https://aiomarketing.cz" : location.origin}/app/#pozvanka/${t}`); })}>Pozvat zástupce</button></>;
  return <div className="reveal"><p><strong>Odkaz pro firmu {c.company}</strong></p><input readOnly value={link} aria-label="Odkaz s pozvánkou" onFocus={(e) => e.target.select()} />
    <p className="meta">Platí 30 dní a jen jednou. Kdo ho má, může se k firmě připojit, proto ho pošlete jen zástupci.</p>
    <p className="filters"><a className="btn primary" href={`mailto:${encodeURIComponent(c.email ?? "")}?subject=${encodeURIComponent("Váš účet v AIO marketing")}&body=${encodeURIComponent(text)}`}>Napsat e-mail</a><button type="button" className="btn" onClick={() => run(() => navigator.clipboard.writeText(text), "Pozvánka je zkopírovaná.")}>Zkopírovat pozvánku</button></p></div>;
}

export function Leads() {
  const { data } = useApp();
  const mine = data.clients.filter((c) => c.brought_by === data.uid);
  const led = data.projects.filter((p) => p.ambassador === data.uid);
  return <>
    {led.map((p) => <Section key={p.id} title={"Zprávy s klientem: " + (data.clients.find((c) => c.id === p.client_id)?.company ?? "")}><Chat client={p.client_id} /></Section>)}
    <Section title="Firmy, které jste přivedli">
      <p>Nabídněte firmě základní GEO audit zdarma. Zapište ji sem ještě před hovorem, ať ji neoslovuje víc lidí najednou.</p>
      <AddFirm />
      {mine.length ? <table><thead><tr><th>Firma</th><th>Web</th><th>Stav</th><th></th></tr></thead><tbody>{mine.map((c) => <tr key={c.id}><td>{c.company}</td><td>{c.web}</td><td>{data.projects.some((p) => p.client_id === c.id) ? "Má zakázku" : c.user_id ? "Zaregistrovaná" : "Zapsaná"}</td><td>{!c.user_id && <Invite c={c} small />}</td></tr>)}</tbody></table> : <Empty>Zatím jste nezapsali žádnou firmu.</Empty>}
    </Section>
  </>;
}

export function MyProfile() {
  const { data, api, run, busy } = useApp();
  const p = data.profile!;
  return <Section title="Můj profil"><form className="narrow" onSubmit={(e) => { const f = read(e); void run(() => api.call("aio_update_profile", { p: f }), "Profil je uložený."); }}>
    <div className="two"><Field label="Jméno a příjmení"><input name="full_name" required minLength={2} maxLength={120} defaultValue={p.full_name} /></Field><Field label="Telefon"><input name="phone" maxLength={40} defaultValue={p.phone ?? ""} /></Field></div>
    {p.garant ? <GarantFields v={p} /> : <ProfileFields v={p} />}<button className="btn primary" disabled={busy}>Uložit profil</button></form></Section>;
}
