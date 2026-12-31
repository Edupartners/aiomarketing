import { SERVICES } from "./services";
import type { AdminNote, Api, AuditItem, Client, Data, Profile, Project, Task } from "./types";

// Ukázka bez databáze: vymyšlené údaje v paměti, po obnovení stránky se vrátí na začátek.
export type DemoWho = "firma" | "klient" | "absolvent" | "spravce";
let who: DemoWho = "firma";
export const setDemoWho = (w: DemoWho) => { who = w; };

const now = Date.now();
const ago = (d: number) => new Date(now - d * 864e5).toISOString();
let n = 100;
const id = () => "x" + n++;
const person = (user_id: string, full_name: string, x: Partial<Profile>): Profile => ({ user_id, full_name, role: "absolvent", status: "schvaleny", email: `${user_id}@ukazka.cz`, phone: null, course: "Specialista internetového obchodu", course_year: 2026, skill: "Texty", hours_week: 5, wants_calls: false, portfolio_url: null, public_profile: false, garant: false, bio: null, photo: null, created_at: ago(5), ...x });

const ITEMS: AuditItem[] = [
  { key: "pristup", status: "ok", title: "Dostane se umělá inteligence na váš web?", note: "Ano, nic jí v tom nebrání." },
  { key: "obsah", status: "pozor", title: "Má si na něm co přečíst?", note: "Jen málo. Na úvodní stránce je krátký text, ze kterého se toho moc nedozví." },
  { key: "kontakt", status: "pozor", title: "Najde na vás telefon a adresu?", note: "Telefon ano, adresu na úvodní stránce nenašla." },
  { key: "data", status: "chyba", title: "Rozumí tomu, kdo jste a co prodáváte?", note: "Musí hádat. Web jí údaje o firmě nedává ve formě, které rozumí." },
  { key: "otazky", status: "chyba", title: "Odpovídá web na to, na co se zákazníci ptají?", note: "Otázky a odpovědi jsme na úvodní stránce nenašli." },
  { key: "popis", status: "pozor", title: "Má stránka dobrý název a popis?", note: "Název ano, popis chybí nebo je příliš krátký." },
  { key: "rozcestnik", status: "pozor", title: "Vyzná se ve vašem webu?", note: "Seznam stránek má, stručný přehled pro AI chybí." },
];

const db = {
  profiles: [
    person("bara", "Bára (ukázka)", {}),
    person("cyril", "Cyril (ukázka)", { skill: "Technika webu", hours_week: 8, course_year: 2025 }),
    person("dana", "Dana (ukázka)", { skill: "Obchod a komunikace", hours_week: 4, wants_calls: true, course_year: 2024 }),
    person("emil", "Emil (ukázka)", { skill: "Grafika", status: "ceka", created_at: ago(0) }),
    person("petr", "Petr (ukázka)", { role: "klient", course: null, course_year: null, skill: null, hours_week: null }),
  ],
  clients: [
    { id: "k1", user_id: "petr", company: "Pekařství Ukázka", web: "pekarstvi-ukazka.cz", contact_name: "Petr (ukázka)", email: "petr@ukazka.cz", phone: null, note: null, goal: null, brought_by: "dana", created_at: ago(9) },
    { id: "k3", user_id: null, company: "Truhlářství Ukázka", web: "truhlarstvi-ukazka.cz", contact_name: null, email: null, phone: null, note: null, goal: null, brought_by: null, created_at: ago(4) },
    { id: "k2", user_id: null, company: "Kavárna Ukázka", web: null, contact_name: null, email: null, phone: null, note: "Volat dopoledne, mají zájem o audit.", goal: null, brought_by: "dana", created_at: ago(1) },
  ] as Client[],
  audits: [{ id: "a1", client_id: "k1", url: "https://pekarstvi-ukazka.cz/", score: 40, items: ITEMS, created_at: ago(8) }],
  documents: [
    { id: "d1", client_id: "k1", kind: "audit" as const, title: "Základní GEO audit", path: "", created_at: ago(8) },
    { id: "d2", client_id: "k1", kind: "report" as const, title: "Měsíční report, listopad 2026", path: "", created_at: ago(20) }],
  projects: [{ id: "z1", client_id: "k1", name: "GEO Visible balíček: Pekařství Ukázka", price: 10000, people_pct: 70, ambassador: "cyril", status: "bezi", started_on: ago(6).slice(0, 10), due_on: ago(-24).slice(0, 10), created_at: ago(6) },
    { id: "z2", client_id: "k3", name: "GEO Visible balíček: Truhlářství Ukázka", price: 10000, people_pct: 70, ambassador: "dana", status: "bezi", started_on: ago(40).slice(0, 10), due_on: ago(3).slice(0, 10), created_at: ago(3) }] as Project[],
  tasks: [
    ["Podrobný audit", "Jak web a firmu vidí AI dnes. Projděte základní audit a doplňte, co chybí.", 3, "hotovo", "bara", 3],
    ["Technické opravy", "Aby se AI na web dostala a přečetla ho: robots.txt, sitemap, llms.txt, rychlost.", 3, "kontrola", "dana", null],
    ["Strukturovaná data", "Údaje o firmě, službách, otevírací době a kontaktech ve formátu schema.org.", 3, "volne", null, null],
    ["Texty pro AI", "Hlavní stránky a časté otázky tak, jak se zákazníci ptají. Nejvýš pět stránek.", 6, "volne", null, null],
    ["Kontrolní audit", "Srovnání před a po. Výsledek patří do portálu klienta.", 1, "volne", null, null],
    ["Konzultace s klientem", "Hodina měsíčně po dobu 3 měsíců: dotazy, vysvětlení výsledků a co dál.", 3, "volne", null, null],
    ["Vedení zakázky", "Kontrola výstupů a kontakt s klientem.", 4, "dela", "cyril", null],
    ["Podrobný audit", "Jak web a firmu vidí AI dnes. Projděte základní audit a doplňte, co chybí.", 3, "dela", "cyril", null],
    ["Technické opravy", "Aby se AI na web dostala a přečetla ho: robots.txt, sitemap, llms.txt, rychlost.", 3, "volne", null, null],
    ["Strukturovaná data", "Údaje o firmě, službách, otevírací době a kontaktech ve formátu schema.org.", 3, "volne", null, null],
    ["Texty pro AI", "Hlavní stránky a časté otázky tak, jak se zákazníci ptají. Nejvýš pět stránek.", 6, "volne", null, null],
    ["Kontrolní audit", "Srovnání před a po. Výsledek patří do portálu klienta.", 1, "volne", null, null],
    ["Konzultace s klientem", "Hodina měsíčně po dobu 3 měsíců: dotazy, vysvětlení výsledků a co dál.", 3, "volne", null, null],
    ["Vedení zakázky", "Kontrola výstupů a kontakt s klientem.", 4, "dela", "dana", null],
  ].map((t, i) => ({ id: "t" + i, project_id: i < 7 ? "z1" : "z2", title: t[0], description: t[1], estimate_h: t[2], status: t[3], assignee: t[4], approved_h: t[5], review_note: null, sort: i })) as Task[],
  time: [
    { id: "h1", task_id: "t0", user_id: "bara", hours: 3, note: null, created_at: ago(5) },
    { id: "h2", task_id: "t1", user_id: "dana", hours: 3.5, note: "robots.txt, sitemap a llms.txt", created_at: ago(2) },
    { id: "h3", task_id: "t6", user_id: "cyril", hours: 1.5, note: "Úvodní hovor", created_at: ago(4) }],
  messages: [
    { id: "m1", client_id: "k1", author: "cyril", author_name: "Cyril (ukázka)", body: "Dobrý den, audit je hotový. Můžete mi poslat otevírací dobu prodejny?", created_at: ago(3) },
    { id: "m2", client_id: "k1", author: "petr", author_name: "Petr (ukázka)", body: "Dobrý den, po–pá 6–17 h, v sobotu do 11 h.", created_at: ago(2) }],
  notes: [{ user_id: "cyril", tags: ["Ambasador", "Umí WordPress"], note: "Spolehlivý, na zakázky radši dopoledne." }, { user_id: "bara", tags: ["Texty"], note: null }] as AdminNote[],
  checks: [{ id: "r1", url: "https://www.kavarna-ukazka.cz/", score: 38, created_at: ago(1) }],
  leads: [{ id: "l1", email: "jana@ukazka.cz", marketing: true, created_at: ago(1) }],
  interests: [{ id: "i1", client_id: "k1", service: "Měsíční report", created_at: ago(1) }],
};

const err = (m: string): never => { throw new Error(m); };
const uid = () => (who === "spravce" ? "michal" : who === "klient" ? "petr" : "bara");
const task = (i: unknown) => db.tasks.find((t) => t.id === i)!;

export const demoApi: Api = {
  async load() {
    if (who === "firma") return null;
    const u = uid(), adm = who === "spravce", kl = who === "klient";
    const mine = (c: string) => adm || (kl && c === "k1");
    const d: Data = {
      uid: u, email: `${u}@ukazka.cz`, admin: adm, meta: {}, profile: db.profiles.find((p) => p.user_id === u) ?? null,
      profiles: adm ? db.profiles : db.profiles.filter((p) => p.user_id === u),
      clients: db.clients.filter((c) => mine(c.id) || c.brought_by === u),
      audits: db.audits.filter((x) => mine(x.client_id)), documents: db.documents.filter((x) => mine(x.client_id)),
      projects: db.projects.filter((p) => !kl || p.client_id === "k1"), tasks: db.tasks.filter((t) => !kl || t.project_id === "z1"),
      time: db.time.filter((t) => adm || t.user_id === u), messages: db.messages.filter((x) => mine(x.client_id)),
      interests: db.interests.filter((x) => mine(x.client_id)), leads: adm ? db.leads : [], checks: adm ? db.checks : [], notes: adm ? db.notes : [],
      team: Object.fromEntries(db.profiles.filter((p) => p.role === "absolvent" && p.status === "schvaleny").map((p) => [p.user_id, p.full_name])),
    };
    return structuredClone(d);
  },
  async call(fn, a) {
    const u = uid(), t = a.p_task ? task(a.p_task) : null, p = (a.p ?? {}) as Record<string, never>;
    if (fn === "aio_claim" && t) {
      if (db.tasks.filter((x) => x.assignee === u && x.status === "dela").length >= 2) err("Máte rozdělané dva úkoly. Nejdřív jeden dokončete.");
      t.status = "dela"; t.assignee = u;
    } else if (fn === "aio_release" && t) {
      if (db.time.some((x) => x.task_id === t.id)) err("Na úkolu už jsou zapsané hodiny. Domluvte se s ambasadorem.");
      t.status = "volne"; t.assignee = null;
    } else if (fn === "aio_log" && t) {
      const h = Number(a.p_hours);
      if (!(h > 0 && h <= 24)) err("Zadejte hodiny od 0,25 do 24.");
      db.time.unshift({ id: id(), task_id: t.id, user_id: u, hours: h, note: (a.p_note as string) || null, created_at: new Date().toISOString() });
    } else if (fn === "aio_submit" && t) {
      if (!db.time.some((x) => x.task_id === t.id)) err("Nejdřív zapište odpracované hodiny.");
      t.status = "kontrola"; t.review_note = null;
    } else if (fn === "aio_review" && t) {
      t.status = a.p_ok ? "hotovo" : "dela"; t.approved_h = a.p_ok ? Number(a.p_hours) : null; t.review_note = (a.p_note as string) || null;
    } else if (fn === "aio_send") {
      db.messages.push({ id: id(), client_id: a.p_client as string, author: u, author_name: db.profiles.find((x) => x.user_id === u)?.full_name ?? "AIO marketing", body: a.p_body as string, created_at: new Date().toISOString() });
    } else if (fn === "aio_set_wants") {
      const want = a.p_services as string[];
      db.interests = [...db.interests.filter((i) => i.client_id !== "k1"), ...want.map((service) => ({ id: id(), client_id: "k1", service, created_at: new Date().toISOString() }))];
    } else if (fn === "aio_add_lead") {
      db.clients.unshift({ web: null, contact_name: null, email: null, phone: null, note: null, goal: null, ...(p as object), id: id(), user_id: null, brought_by: u, created_at: new Date().toISOString() } as Client);
    } else if (fn === "aio_update_profile") {
      Object.assign(db.profiles.find((x) => x.user_id === u) ?? {}, p);
    } else if (fn === "aio_attach_audit") {
      const c = (a.p_client as string) ?? "k1", w = db.clients.find((x) => x.id === c)?.web ?? "";
      db.audits.unshift({ id: id(), client_id: c, url: "https://" + w, score: 40, items: ITEMS, created_at: new Date().toISOString() });
    } else if (fn === "aio_new_project") {
      if (String(a.p_due) < String(a.p_start)) err("Dokončení nemůže být dřív než datum zakázky.");
      const z = id(), c = db.clients.find((x) => x.id === a.p_client)!, s = SERVICES.find((x) => x.name === a.p_service)!, amb = (a.p_ambassador as string) || null;
      db.projects.unshift({ id: z, client_id: c.id, name: `${s.name}: ${c.company}`, price: Number(a.p_price), people_pct: 70, ambassador: amb, status: "bezi", started_on: String(a.p_start), due_on: String(a.p_due), created_at: new Date().toISOString() });
      const add = (title: string, estimate_h: number, lead: boolean, description: string | null = null) => db.tasks.push({ id: id(), project_id: z, title, description, estimate_h, sort: n, status: lead && amb ? "dela" : "volne", assignee: lead ? amb : null, approved_h: null, review_note: null });
      if (s.name === "GEO Visible balíček") db.tasks.slice(0, 7).forEach((x) => add(x.title, x.estimate_h, x.title === "Vedení zakázky", x.description));
      else { add("Příprava", 1, false); add("Provedení", 2, false); add("Vedení zakázky", 1, true); }
      db.interests = db.interests.filter((x) => !(x.client_id === c.id && x.service === s.name));
    }
  },
  async shares(project) {
    const p = db.projects.find((x) => x.id === project)!;
    const by: Record<string, number> = {};
    db.tasks.filter((t) => t.project_id === project && t.status === "hotovo" && t.assignee).forEach((t) => { by[t.assignee!] = (by[t.assignee!] ?? 0) + (t.approved_h ?? 0); });
    const sum = Object.values(by).reduce((a, b) => a + b, 0);
    return Object.entries(by).filter(([, h]) => h > 0).map(([user_id, hours]) => ({ user_id, full_name: db.profiles.find((x) => x.user_id === user_id)!.full_name, hours, amount: Math.round((p.price * p.people_pct * hours) / sum) / 100 }));
  },
  async setGarant(user, garant) { Object.assign(db.profiles.find((p) => p.user_id === user)!, garant ? { garant, status: "schvaleny" } : { garant }); },
  async setStatus(user, status) { db.profiles.find((p) => p.user_id === user)!.status = status; },
  async saveNote(n) { db.notes = [...db.notes.filter((x) => x.user_id !== n.user_id), n]; },
  async invite() { return "ukazka"; },
  async setClient(i, patch) { Object.assign(db.clients.find((c) => c.id === i)!, patch); },
  async setProject(i, patch) { Object.assign(db.projects.find((p) => p.id === i)!, patch); },
  async audit(url) {
    await new Promise((r) => setTimeout(r, 1400));
    if (!/\.[a-z]{2,}/i.test(url)) err("Zadejte adresu webu, například www.vasefirma.cz.");
    return { id: "ukazka", url, score: 40, items: ITEMS };
  },
  async addDoc(client_id, kind, title) { db.documents.unshift({ id: id(), client_id, kind: kind as never, title, path: "", created_at: new Date().toISOString() }); },
  async openDoc() { err("V ukázce není skutečný soubor. V ostré aplikaci se tady stáhne PDF."); },
};
