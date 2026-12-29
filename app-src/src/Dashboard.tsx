import { Empty, Section, den, href, kc, useApp } from "./ui";
import type { Data } from "./types";
import { Overview } from "./Overview";
import { Chat } from "./Client";

const firm = (d: Data, id: string) => d.clients.find((c) => c.id === id)?.company ?? "Neznámá firma";
const share = (p: { price: number; people_pct: number }) => (Number(p.price) * Number(p.people_pct)) / 100;

/** Firmy, kterým jako poslední napsal klient, takže čekají na odpověď. */
export const unanswered = (d: Data) => d.clients.filter((c) => { const last = d.messages.filter((m) => m.client_id === c.id).at(-1); return !!last && !!c.user_id && last.author === c.user_id; });

/** Všechno, co se stalo, od nejnovějšího. Skládá se z dat, nic se nezapisuje zvlášť. */
function events(d: Data) {
  const task = (id: string) => d.tasks.find((t) => t.id === id)?.title ?? "úkol";
  const e: [string, string, string, string][] = [
    ...d.profiles.map((p) => [p.created_at, p.role === "klient" ? "Registrace firmy" : "Registrace specialisty", p.full_name, p.role === "klient" ? "klienti" : "specialiste"] as [string, string, string, string]),
    ...d.clients.filter((c) => !c.user_id).map((c) => [c.created_at, "Zapsaná firma", c.company, "klienti/" + c.id] as [string, string, string, string]),
    ...d.audits.map((a) => [a.created_at, "Kontrola webu", `${firm(d, a.client_id)}: ${a.score} %`, "klienti/" + a.client_id] as [string, string, string, string]),
    ...d.interests.map((i) => [i.created_at, "Zájem o službu", `${firm(d, i.client_id)}: ${i.service}`, "klienti/" + i.client_id] as [string, string, string, string]),
    ...d.projects.map((p) => [p.created_at, "Nová zakázka", p.name, "zakazky"] as [string, string, string, string]),
    ...d.messages.map((m) => [m.created_at, "Zpráva", `${m.author_name}, ${firm(d, m.client_id)}`, "zpravy/" + m.client_id] as [string, string, string, string]),
    ...d.time.map((t) => [t.created_at, "Zapsané hodiny", `${d.profiles.find((p) => p.user_id === t.user_id)?.full_name ?? "bez jména"}: ${task(t.task_id)}`, "zakazky"] as [string, string, string, string]),
    ...d.leads.map((l) => [l.created_at, "Stažený přehled služeb", l.email, "zajemci"] as [string, string, string, string]),
  ];
  return e.sort((a, b) => b[0].localeCompare(a[0])).slice(0, 20);
}

export function AdminHome() {
  const { data } = useApp();
  const log = events(data), people = data.profiles.filter((p) => p.role === "absolvent"), wait = unanswered(data).length;
  const facts: [string, string | number, string][] = [
    ["Firmy", data.clients.length, "klienti"], ["Specialisté", people.length, "specialiste"], ["Zakázky", data.projects.length, "zakazky"],
    ["Hodnota zakázek", kc(data.projects.reduce((a, p) => a + Number(p.price), 0)), "penize"], ["Čeká na odpověď", wait, "zpravy"], ["Zájemci z webu", data.leads.length + data.checks.length, "zajemci"]];
  return <>
    <Section title="Celkový stav"><dl className="facts six">{facts.map(([k, v, to]) => <div key={k}><dt><a href={"#" + to}>{k}</a></dt><dd>{v}</dd></div>)}</dl></Section>
    {!data.clients.length && !people.length && <Section title="Čím začít"><ol className="first"><li><strong>Zapište první firmu.</strong> V části <a href="#klienti">Klienti</a> přes tlačítko „Zapsat firmu“. Hned jí můžete zkontrolovat web.</li><li><strong>Založte zakázku.</strong> U firmy vyberete službu a cenu, úkoly se vytvoří samy.</li><li><strong>Schvalte specialisty.</strong> Až se zaregistrují, uvidíte je v části <a href="#specialiste">Specialisté</a>.</li></ol></Section>}
    <Overview />
    <Section title="Co se dělo">{log.length ? <div className="scroll"><table><thead><tr><th>Kdy</th><th>Co</th><th>Koho se týká</th></tr></thead><tbody>{log.map(([at, what, who, to], i) => <tr key={i}><td>{den(at)}</td><td>{what}</td><td><a href={"#" + to}>{who}</a></td></tr>)}</tbody></table></div> : <Empty>Zatím se nic nestalo. Registrace, zprávy, kontroly a hodiny se tu objeví samy.</Empty>}</Section>
  </>;
}

const PAY = { bezi: "Běží", hotovo: "Hotovo, čeká na platbu", zaplaceno: "Zaplaceno" } as const;
export function Money() {
  const { data } = useApp();
  const sum = (list: Data["projects"], f: (p: Data["projects"][number]) => number) => kc(list.reduce((a, p) => a + f(p), 0));
  const paid = data.projects.filter((p) => p.status === "zaplaceno"), due = data.projects.filter((p) => p.status === "hotovo");
  return <Section title="Peníze"><dl className="facts"><div><dt>Zaplaceno</dt><dd>{sum(paid, (p) => Number(p.price))}</dd></div><div><dt>Čeká na platbu</dt><dd>{sum(due, (p) => Number(p.price))}</dd></div><div><dt>Lidem ze všech zakázek</dt><dd>{sum(data.projects, share)}</dd></div><div><dt>Edu Partners ze všech zakázek</dt><dd>{sum(data.projects, (p) => Number(p.price) - share(p))}</dd></div></dl>
    {data.projects.length ? <div className="scroll"><table><thead><tr><th>Zakázka</th><th>Stav</th><th className="r">Cena bez DPH</th><th className="r">Lidem</th><th className="r">Edu Partners</th></tr></thead><tbody>{data.projects.map((p) => <tr key={p.id}><td><a href={"#klienti/" + p.client_id}>{p.name}</a></td><td>{PAY[p.status]}</td><td className="r">{kc(Number(p.price))}</td><td className="r">{kc(share(p))}</td><td className="r">{kc(Number(p.price) - share(p))}</td></tr>)}</tbody></table></div> : <Empty>Až založíte první zakázku, uvidíte tu její rozdělení.</Empty>}
    <p className="meta">Kolik z podílu dostane kdo, najdete u zakázky pod „Podíly“. Provize za přivedení klienta se zatím nepočítá.</p></Section>;
}

export function Inbox({ id }: { id?: string }) {
  const { data } = useApp();
  const wait = unanswered(data), last = (c: string) => data.messages.filter((m) => m.client_id === c).at(-1);
  const list = data.clients.filter((c) => last(c.id)).sort((a, b) => last(b.id)!.created_at.localeCompare(last(a.id)!.created_at)), one = data.clients.find((c) => c.id === id);
  if (one) return <><p><a href="#zpravy">Zpět na zprávy</a></p><Section title={one.company} side={<a className="btn" href={"#klienti/" + one.id}>Karta klienta</a>}><Chat client={one.id} /></Section></>;
  return <Section title="Zprávy">{list.length ? <div className="scroll"><table><thead><tr><th>Firma</th><th>Poslední zpráva</th><th>Kdy</th><th></th></tr></thead><tbody>{list.map((c) => { const m = last(c.id)!; return <tr key={c.id}><td><a href={"#zpravy/" + c.id}><strong>{c.company}</strong></a></td><td>{m.author_name}: {m.body.length > 90 ? m.body.slice(0, 90) + "…" : m.body}</td><td>{den(m.created_at)}</td><td>{wait.includes(c) && <span className="tag wait">Čeká na odpověď</span>}</td></tr>; })}</tbody></table></div> : <Empty>Zatím žádné zprávy. Napsat firmě můžete z její karty v části Klienti.</Empty>}</Section>;
}

/** Lidé z veřejného webu, kteří ještě nemají účet. */
export function Visitors() {
  const { data } = useApp();
  return <><Section title="Stáhli si přehled služeb">{data.leads.length ? <div className="scroll"><table><thead><tr><th>E-mail</th><th>Novinky</th><th>Kdy</th></tr></thead><tbody>{data.leads.map((l) => <tr key={l.id}><td>{l.email}</td><td>{l.marketing ? "Souhlasí" : "Nepsat"}</td><td>{den(l.created_at)}</td></tr>)}</tbody></table></div> : <Empty>Zatím nikdo.</Empty>}</Section>
    <Section title="Zkontrolované weby"><p>Weby, které si někdo zkontroloval na úvodní stránce. Kdo to byl, nevíme. Po 30 dnech se záznam smaže.</p>{data.checks.length ? <div className="scroll"><table><thead><tr><th>Web</th><th className="r">Barometr</th><th>Kdy</th></tr></thead><tbody>{data.checks.map((c) => <tr key={c.id}><td><a href={href(c.url)} target="_blank" rel="noreferrer nofollow">{c.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}</a></td><td className="r">{c.score} %</td><td>{den(c.created_at)}</td></tr>)}</tbody></table></div> : <Empty>Za posledních 30 dní nikdo.</Empty>}</Section></>;
}
