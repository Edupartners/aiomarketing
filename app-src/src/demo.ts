import type { Api, Client, Data, Profile, Project, Task } from "./types";

// Ukázka bez databáze: vymyšlené údaje v paměti, po obnovení stránky se vrátí na začátek.
export type DemoWho = "absolvent" | "spravce" | "klient";
let who: DemoWho = "absolvent";
export const setDemoWho = (w: DemoWho) => { who = w; };

const now = Date.now();
const ago = (d: number) => new Date(now - d * 864e5).toISOString();
let n = 100;
const id = () => "x" + n++;
const person = (user_id: string, full_name: string, x: Partial<Profile>): Profile => ({ user_id, full_name, role: "absolvent", status: "schvaleny", email: `${user_id}@ukazka.cz`, phone: null, course: "Specialista internetového obchodu", course_year: 2026, skill: "Texty", hours_week: 5, wants_calls: false, portfolio_url: null, created_at: ago(5), ...x });

const db = {
  profiles: [
    person("bara", "Bára (ukázka)", {}),
    person("cyril", "Cyril (ukázka)", { skill: "Technika webu", hours_week: 8, course_year: 2025 }),
    person("dana", "Dana (ukázka)", { skill: "Obchod a komunikace", hours_week: 4, wants_calls: true, course_year: 2024 }),
    person("emil", "Emil (ukázka)", { skill: "Grafika", status: "ceka", created_at: ago(0) }),
    person("petr", "Petr (ukázka)", { role: "klient", course: null, course_year: null, skill: null, hours_week: null }),
  ],
  clients: [
    { id: "k1", user_id: "petr", company: "Truhlářství Ukázka", web: "truhlarstvi-ukazka.cz", contact_name: "Petr (ukázka)", email: "petr@ukazka.cz", phone: null, note: null, brought_by: "dana", created_at: ago(9) },
    { id: "k2", user_id: null, company: "Kavárna Ukázka", web: null, contact_name: null, email: null, phone: null, note: "Volat dopoledne, mají zájem o audit.", brought_by: "dana", created_at: ago(1) },
  ] as Client[],
  audits: [{ id: "a1", client_id: "k1", summary: "AI web najde, ale nepozná, co přesně nabízíte a kde působíte. Nejvíc pomůžou strukturovaná data a odpovědi na časté otázky.", created_at: ago(8), items: [
    { title: "Dostupnost webu pro AI", status: "ok" as const, note: "Roboti AI mají na web přístup." },
    { title: "Údaje o firmě", status: "pozor" as const, note: "Chybí otevírací doba a adresa dílny." },
    { title: "Strukturovaná data", status: "chyba" as const, note: "Na webu žádná nejsou." },
    { title: "Texty a odpovědi", status: "chyba" as const, note: "Web neodpovídá na otázky, které zákazníci pokládají." },
    { title: "Zmínky mimo web", status: "pozor" as const, note: "Firemní profil na Googlu není vyplněný celý." }] }],
  documents: [
    { id: "d1", client_id: "k1", kind: "audit" as const, title: "Základní GEO audit", path: "", created_at: ago(8) },
    { id: "d2", client_id: "k1", kind: "report" as const, title: "Měsíční report, listopad 2026", path: "", created_at: ago(20) }],
  projects: [{ id: "z1", client_id: "k1", name: "GEO Visible: Truhlářství Ukázka", price: 10000, people_pct: 70, ambassador: "cyril", status: "bezi", created_at: ago(6) }] as Project[],
  tasks: [
    ["Podrobný audit", "Jak web a firmu vidí AI dnes. Projděte základní audit a doplňte, co chybí.", 3, "hotovo", "bara", 3],
    ["Technické opravy", "Aby se AI na web dostala a přečetla ho: robots.txt, sitemap, llms.txt, rychlost.", 3, "kontrola", "dana", null],
    ["Strukturovaná data", "Údaje o firmě, službách, otevírací době a kontaktech ve formátu schema.org.", 3, "volne", null, null],
    ["Texty pro AI", "Hlavní stránky a časté otázky tak, jak se zákazníci ptají. Nejvýš pět stránek.", 6, "volne", null, null],
    ["Kontrolní audit", "Srovnání před a po. Výsledek patří do portálu klienta.", 1, "volne", null, null],
    ["Vedení zakázky", "Kontrola výstupů a kontakt s klientem.", 4, "dela", "cyril", null],
  ].map((t, i) => ({ id: "t" + i, project_id: "z1", title: t[0], description: t[1], estimate_h: t[2], status: t[3], assignee: t[4], approved_h: t[5], review_note: null, sort: i })) as Task[],
  time: [
    { id: "h1", task_id: "t0", user_id: "bara", hours: 3, note: null, created_at: ago(5) },
    { id: "h2", task_id: "t1", user_id: "dana", hours: 3.5, note: "robots.txt, sitemap a llms.txt", created_at: ago(2) },
    { id: "h3", task_id: "t5", user_id: "cyril", hours: 1.5, note: "Úvodní hovor", created_at: ago(4) }],
  messages: [
    { id: "m1", client_id: "k1", author: "cyril", author_name: "Cyril (ukázka)", body: "Dobrý den, audit je hotový. Můžete mi poslat otevírací dobu dílny?", created_at: ago(3) },
    { id: "m2", client_id: "k1", author: "petr", author_name: "Petr (ukázka)", body: "Dobrý den, po–pá 7–15 h.", created_at: ago(2) }],
  interests: [{ id: "i1", client_id: "k1", service: "Měsíční péče a report", created_at: ago(1) }],
};

const err = (m: string): never => { throw new Error(m); };
const uid = () => (who === "spravce" ? "michal" : who === "klient" ? "petr" : "bara");
const task = (i: unknown) => db.tasks.find((t) => t.id === i)!;

export const demoApi: Api = {
  async load() {
    const u = uid(), adm = who === "spravce", kl = who === "klient";
    const mine = (c: string) => adm || (kl && c === "k1");
    const d: Data = {
      uid: u, email: `${u}@ukazka.cz`, admin: adm, profile: db.profiles.find((p) => p.user_id === u) ?? null,
      profiles: adm ? db.profiles : db.profiles.filter((p) => p.user_id === u),
      clients: db.clients.filter((c) => mine(c.id) || c.brought_by === u),
      audits: db.audits.filter((x) => mine(x.client_id)), documents: db.documents.filter((x) => mine(x.client_id)),
      projects: db.projects.filter((p) => !kl || p.client_id === "k1"), tasks: db.tasks,
      time: db.time.filter((t) => adm || t.user_id === u), messages: db.messages.filter((x) => mine(x.client_id)),
      interests: db.interests.filter((x) => mine(x.client_id)),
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
    } else if (fn === "aio_want") {
      if (!db.interests.some((i) => i.client_id === "k1" && i.service === a.p_service)) db.interests.push({ id: id(), client_id: "k1", service: a.p_service as string, created_at: new Date().toISOString() });
    } else if (fn === "aio_add_lead") {
      db.clients.unshift({ web: null, contact_name: null, email: null, phone: null, note: null, ...(p as object), id: id(), user_id: null, brought_by: u, created_at: new Date().toISOString() } as Client);
    } else if (fn === "aio_update_profile") {
      Object.assign(db.profiles.find((x) => x.user_id === u) ?? {}, p);
    } else if (fn === "aio_new_geo_project") {
      const z = id(), c = db.clients.find((x) => x.id === a.p_client)!;
      db.projects.unshift({ id: z, client_id: c.id, name: `GEO Visible: ${c.company}`, price: Number(a.p_price), people_pct: 70, ambassador: (a.p_ambassador as string) || null, status: "bezi", created_at: new Date().toISOString() });
      db.tasks.slice(0, 6).forEach((x) => { const lead = x.title === "Vedení zakázky" && a.p_ambassador; db.tasks.push({ ...x, id: id(), project_id: z, status: lead ? "dela" : "volne", assignee: lead ? (a.p_ambassador as string) : null, approved_h: null, review_note: null }); });
    }
  },
  async shares(project) {
    const p = db.projects.find((x) => x.id === project)!;
    const by: Record<string, number> = {};
    db.tasks.filter((t) => t.project_id === project && t.status === "hotovo" && t.assignee).forEach((t) => { by[t.assignee!] = (by[t.assignee!] ?? 0) + (t.approved_h ?? 0); });
    const sum = Object.values(by).reduce((a, b) => a + b, 0);
    return Object.entries(by).filter(([, h]) => h > 0).map(([user_id, hours]) => ({ user_id, full_name: db.profiles.find((x) => x.user_id === user_id)!.full_name, hours, amount: Math.round((p.price * p.people_pct * hours) / sum) / 100 }));
  },
  async setStatus(user, status) { db.profiles.find((p) => p.user_id === user)!.status = status; },
  async setProject(i, patch) { Object.assign(db.projects.find((p) => p.id === i)!, patch); },
  async addAudit(client_id, summary, items) { db.audits.unshift({ id: id(), client_id, summary, items: items as never, created_at: new Date().toISOString() }); },
  async addDoc(client_id, kind, title) { db.documents.unshift({ id: id(), client_id, kind: kind as never, title, path: "", created_at: new Date().toISOString() }); },
  async openDoc() { err("V ukázce není skutečný soubor. V ostré aplikaci se tady stáhne PDF."); },
};
