// Základní kontrola webu očima AI. Čistá funkce bez sítě, aby šla otestovat.
export type Light = "ok" | "pozor" | "chyba";
export interface Item { key: string; status: Light; title: string; note: string }
export interface Page { html: string; robots: string | null; sitemap: boolean; llms: boolean; https: boolean }

const BOTS = ["oai-searchbot", "gptbot", "perplexitybot", "claudebot"];

/** Které roboty AI web v robots.txt úplně zakazuje. */
export function blockedBots(robots: string): string[] {
  const groups: { agents: string[]; rules: [string, string][] }[] = [];
  let cur: (typeof groups)[number] | null = null, open = false;
  for (const raw of robots.split(/\r?\n/)) {
    const m = raw.replace(/#.*/, "").match(/^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i);
    if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2];
    if (k === "user-agent") {
      if (!cur || !open) { cur = { agents: [], rules: [] }; groups.push(cur); open = true; }
      cur.agents.push(v.toLowerCase());
    } else if (cur && (k === "disallow" || k === "allow")) { cur.rules.push([k, v]); open = false; }
  }
  const shut = (g: typeof groups) => { const r = g.flatMap((x) => x.rules); return r.some(([k, v]) => k === "disallow" && v === "/") && !r.some(([k, v]) => k === "allow" && v === "/"); };
  return BOTS.filter((b) => { const own = groups.filter((g) => g.agents.includes(b)); return shut(own.length ? own : groups.filter((g) => g.agents.includes("*"))); });
}

const strip = (h: string) => h.replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1\s*>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

function schema(html: string) {
  const types: string[] = []; let contact = false, hours = false;
  const walk = (x: unknown, d = 0): void => {
    if (!x || typeof x !== "object" || d > 12) return;
    if (Array.isArray(x)) return x.forEach((y) => walk(y, d + 1));
    const o = x as Record<string, unknown>, t = ([] as unknown[]).concat(o["@type"] ?? []).filter((y): y is string => typeof y === "string");
    types.push(...t);
    if (o.telephone || o.address) contact = true;
    if (o.openingHours || o.openingHoursSpecification) hours = true;
    Object.values(o).forEach((y) => walk(y, d + 1));
  };
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script\s*>/gi)) { try { walk(JSON.parse(m[1])); } catch { /* neplatný zápis se nepočítá */ } }
  const skip = /^(WebSite|WebPage|BreadcrumbList|ListItem|ImageObject|SearchAction|ReadAction|EntryPoint|PostalAddress|PropertyValueSpecification|Person|Article|BlogPosting|CollectionPage|Question|Answer|FAQPage)$/;
  return { any: types.length > 0, business: types.some((t) => !skip.test(t.replace(/^https?:\/\/schema\.org\//, ""))), contact, hours, faq: types.includes("FAQPage") };
}

const attr = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"))?.slice(2).find((x) => x !== undefined) ?? "";

export function check(p: Page): { score: number; items: Item[] } {
  const text = strip(p.html), s = schema(p.html), items: Item[] = [], out = blockedBots(p.robots ?? "");
  const add = (key: string, status: Light, title: string, note: string) => items.push({ key, status, title, note });

  if (!p.https) add("pristup", "pozor", "Dostane se umělá inteligence na váš web?", "Ano, ale web nemá zabezpečenou adresu (https). Prohlížeč před ním může zákazníky varovat.");
  else if (out.length === BOTS.length) add("pristup", "chyba", "Dostane se umělá inteligence na váš web?", "Ne. Web má nastavený zákaz pro roboty umělé inteligence.");
  else if (out.length) add("pristup", "pozor", "Dostane se umělá inteligence na váš web?", "Jen některá. Část robotů má na web zákaz.");
  else add("pristup", "ok", "Dostane se umělá inteligence na váš web?", "Ano, nic jí v tom nebrání.");

  add("obsah", text.length >= 1200 ? "ok" : text.length >= 300 ? "pozor" : "chyba", "Má si na něm co přečíst?",
    text.length >= 1200 ? "Ano, na úvodní stránce je dost textu." : text.length >= 300 ? "Jen málo. Na úvodní stránce je krátký text, ze kterého se toho moc nedozví." : "Skoro nic. Stránka je bez textu, nebo se text ukáže až po načtení a roboti ho nevidí.");

  const phone = /href\s*=\s*["']?tel:/i.test(p.html) || /(\+420[ \u00a0]?)?\b[2-9]\d{2}[ \u00a0]\d{3}[ \u00a0]\d{3}\b/.test(text), place = /\b\d{3} ?\d{2}\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/.test(text) || s.contact;
  add("kontakt", phone && place ? "ok" : phone || place ? "pozor" : "chyba", "Najde na vás telefon a adresu?",
    phone && place ? "Ano, obojí je na úvodní stránce." : phone ? "Telefon ano, adresu na úvodní stránce nenašla." : place ? "Adresu ano, telefon na úvodní stránce nenašla." : "Ne, na úvodní stránce nenašla ani jedno.");

  add("data", s.business && s.contact ? "ok" : s.any ? "pozor" : "chyba", "Rozumí tomu, kdo jste a co prodáváte?",
    s.business && s.contact ? (s.hours ? "Ano, web jí to říká jasně, včetně otevírací doby." : "Ano, jen jsme nenašli otevírací dobu ve formě, které rozumí.") : s.any ? "Jen částečně. Něco jí web prozradí, ale údaje o firmě nejsou úplné." : "Musí hádat. Web jí údaje o firmě nedává ve formě, které rozumí.");

  const q = [...p.html.matchAll(/<(h[2-6]|summary|dt|button)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)].filter((m) => strip(m[2]).endsWith("?")).length;
  add("otazky", s.faq || q >= 3 ? "ok" : q ? "pozor" : "chyba", "Odpovídá web na to, na co se zákazníci ptají?",
    s.faq || q >= 3 ? "Ano, jsou tam otázky a odpovědi." : q ? "Trochu. Otázek a odpovědí je tam jen pár." : "Otázky a odpovědi jsme na úvodní stránce nenašli.");

  const title = strip(p.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? ""), desc = attr((p.html.match(/<meta\b[^>]*>/gi) ?? []).find((t) => attr(t, "name").toLowerCase() === "description") ?? "", "content").trim();
  const tOk = title.length >= 15, dOk = desc.length >= 50;
  add("popis", tOk && dOk ? "ok" : tOk || dOk ? "pozor" : "chyba", "Má stránka dobrý název a popis?",
    tOk && dOk ? "Ano. To samé uvidí lidé i na Googlu." : tOk ? "Název ano, popis chybí nebo je příliš krátký." : dOk ? "Popis ano, název chybí nebo je příliš krátký." : "Chybí obojí. Google pak pod odkazem ukáže náhodný text.");

  add("rozcestnik", p.sitemap && p.llms ? "ok" : p.sitemap || p.llms ? "pozor" : "chyba", "Vyzná se ve vašem webu?",
    p.sitemap && p.llms ? "Ano, web má seznam stránek i stručný přehled pro AI." : p.sitemap ? "Seznam stránek má, stručný přehled pro AI chybí." : p.llms ? "Přehled pro AI má, seznam stránek chybí." : "Web nemá seznam stránek ani stručný přehled pro AI.");

  const w: Record<string, number> = { pristup: 15, obsah: 15, kontakt: 15, data: 20, otazky: 15, popis: 10, rozcestnik: 10 };
  return { score: Math.round(items.reduce((a, i) => a + w[i.key] * (i.status === "ok" ? 1 : i.status === "pozor" ? 0.5 : 0), 0)), items };
}
