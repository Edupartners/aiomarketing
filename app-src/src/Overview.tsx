import { useState } from "react";
import { Due, Empty, Section, hod, late, useApp } from "./ui";
import type { Task } from "./types";

const STATE: Record<Task["status"], string> = { volne: "Volné", dela: "Dělá se", kontrola: "Čeká na kontrolu", hotovo: "Hotovo" };

/** Všechny zakázky na jednom místě: co je hotové, kdo co dělá a co zbývá. */
export function Overview() {
  const { data, api, run, busy } = useApp();
  const [show, setShow] = useState("");
  const live = data.projects.filter((p) => p.status === "bezi");
  const tasks = data.tasks.filter((t) => live.some((p) => p.id === t.project_id));
  const n = (s: Task["status"]) => tasks.filter((t) => t.status === s).length;
  const left = tasks.filter((t) => t.status !== "hotovo").reduce((a, t) => a + Number(t.estimate_h), 0);
  const hit = (t: Task) => !show || (show === "moje" ? t.assignee === data.uid : t.status === show);
  const list = live.filter((p) => !show || tasks.some((t) => t.project_id === p.id && hit(t)));
  const todo = data.admin ? [
    [live.filter(late).length, "Zakázky po termínu", "zakazky"],
    [data.profiles.filter((p) => p.role === "absolvent" && p.status === "ceka").length, "Specialisté ke schválení", "specialiste"],
    [data.clients.filter((c) => !data.audits.some((a) => a.client_id === c.id)).length, "Firmy bez kontroly webu", "klienti"],
    [new Set(data.interests.map((i) => i.client_id).filter((c) => !data.projects.some((p) => p.client_id === c))).size, "Firmy, které si vybraly služby a nemají zakázku", "klienti"],
  ].filter(([c]) => Number(c) > 0) as [number, string, string][] : [];
  return <>
    {todo.length > 0 && <Section title="Čeká na vás"><ul className="todo">{todo.map(([c, text, to]) => <li key={text}><a href={"#" + to}>{text}<strong>{c}</strong></a></li>)}</ul></Section>}
    <Section title="Přehled zakázek" side={<select aria-label="Ukázat" value={show} onChange={(e) => setShow(e.target.value)}><option value="">Všechny úkoly</option><option value="volne">Jen volné</option><option value="kontrola">Čekají na kontrolu</option>{!data.admin && <option value="moje">Jen moje</option>}</select>}>
      <dl className="facts"><div><dt>Běžící zakázky</dt><dd>{live.length}</dd></div><div><dt>Volné úkoly</dt><dd>{n("volne")}</dd></div><div><dt>Čeká na kontrolu</dt><dd>{n("kontrola")}</dd></div><div><dt>Zbývá práce</dt><dd>{hod(left)}</dd></div></dl>
      {!list.length && <Empty>{live.length ? "Takový úkol teď v žádné zakázce není." : "Teď neběží žádná zakázka."}</Empty>}
      <div className="orders">{list.map((p) => { const all = tasks.filter((t) => t.project_id === p.id), done = all.filter((t) => t.status === "hotovo").length; return (
        <article key={p.id} className="order"><header><h3>{p.name}</h3><p className="meta">Ambasador: {p.ambassador ? data.team[p.ambassador] ?? "bez jména" : "zatím nikdo"}</p><p className="meta"><Due p={p} /></p></header>
          <div className="bar"><progress max={all.length} value={done}>{done}</progress><span>Hotovo {done} z {all.length}</span></div>
          <ul>{all.filter(hit).map((t) => <li key={t.id} className={t.status}><span className="name">{t.title}<small>{hod(Number(t.estimate_h))}{t.assignee && <> · {t.assignee === data.uid ? "vy" : data.team[t.assignee] ?? "bez jména"}</>}</small></span>
            {t.status === "volne" && !data.admin ? <button className="btn primary" disabled={busy} onClick={() => run(() => api.call("aio_claim", { p_task: t.id }), "Úkol je váš. Najdete ho v Moje práce.")}>Vezmu si to</button> : <span className={"tag " + (t.status === "kontrola" ? "wait" : t.status)}>{STATE[t.status]}</span>}</li>)}</ul>
        </article>); })}</div>
    </Section>
  </>;
}
