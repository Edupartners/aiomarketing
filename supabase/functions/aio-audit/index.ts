import { createClient } from "jsr:@supabase/supabase-js@2";
import { check } from "./check.ts";
import { publicIp, safeUrl } from "./net.ts";

// Veřejná kontrola webu pro aiomarketing.cz. Stahuje jen veřejné adresy, má limit na velikost, čas i počet.
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, x-client-info, apikey, content-type", "access-control-allow-methods": "POST, OPTIONS" };
const reply = (body: unknown) => new Response(JSON.stringify(body), { headers: { ...cors, "content-type": "application/json; charset=utf-8" } });
class Say extends Error {}

async function guard(host: string) {
  const ask = async (type: string) => {
    const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`, { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(5000) });
    return ((await r.json()).Answer ?? []).filter((a: { type: number }) => a.type === 1 || a.type === 28).map((a: { data: string }) => a.data) as string[];
  };
  const ips = (await Promise.all([ask("A"), ask("AAAA")])).flat();
  if (!ips.length) throw new Say("Takový web jsme nenašli. Zkontrolujte prosím adresu.");
  if (!ips.every(publicIp)) throw new Say("Tuto adresu zkontrolovat nemůžeme.");
}

async function get(start: URL, max: number): Promise<{ url: URL; status: number; type: string; body: string }> {
  let url = start;
  for (let hop = 0; hop < 5; hop++) {
    await guard(url.hostname);
    const r = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(10000), headers: { "user-agent": "AIOmarketing-kontrola/1.0 (+https://aiomarketing.cz)", accept: "text/html,text/plain,*/*;q=0.5", "accept-language": "cs" } });
    const to = r.headers.get("location");
    if (r.status >= 300 && r.status < 400 && to) { await r.body?.cancel(); url = safeUrl(new URL(to, url).href) ?? (() => { throw new Say("Tuto adresu zkontrolovat nemůžeme."); })(); continue; }
    const parts: Uint8Array[] = []; let n = 0;
    const reader = r.body?.getReader();
    while (reader) { const { done, value } = await reader.read(); if (done) break; parts.push(value); n += value.length; if (n > max) { await reader.cancel(); break; } }
    const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
    const type = r.headers.get("content-type") ?? "", head = new TextDecoder("latin1").decode(all.slice(0, 2048));
    const charset = (type.match(/charset=["']?([\w-]+)/i) ?? head.match(/charset=["']?([\w-]+)/i))?.[1] ?? "utf-8";
    let body: string; try { body = new TextDecoder(charset).decode(all); } catch { body = new TextDecoder().decode(all); }
    return { url, status: r.status, type, body };
  }
  throw new Say("Web nás pořád přesměrovává jinam. Zkuste zadat přesnou adresu.");
}
const maybe = (u: URL, max: number) => get(u, max).then((r) => (r.status === 200 ? r : null), () => null);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  try {
    const input = await req.json().catch(() => ({}));
    const url = safeUrl(String(input?.url ?? "").slice(0, 300));
    if (!url) throw new Say("Zadejte adresu webu, například www.vasefirma.cz.");
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

    const ip = (req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "neznama").trim();
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") + ip)))].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
    const since = (h: number) => new Date(Date.now() - h * 36e5).toISOString();
    await db.from("aio_audit_runs").delete().lt("created_at", since(24 * 30));
    const [mine, all] = await Promise.all([
      db.from("aio_audit_runs").select("id", { count: "exact", head: true }).eq("ip_hash", hash).gte("created_at", since(1)),
      db.from("aio_audit_runs").select("id", { count: "exact", head: true }).gte("created_at", since(24)),
    ]);
    if (mine.error || all.error) throw new Error("db");
    // Limit na adresu je vyšší, aby stačil i pro lidi na jedné Wi-Fi (kurz, setkání)
    if ((mine.count ?? 0) >= 60 || (all.count ?? 0) >= 1000) throw new Say("Teď je kontrol příliš mnoho. Zkuste to prosím za hodinu.");

    let page = await get(url, 2_000_000).catch((e) => { if (e instanceof Say || url.protocol === "http:") throw e; return null; });
    if (!page) page = await get(new URL(url.href.replace(/^https:/, "http:")), 2_000_000);
    if (page.status >= 400) throw new Say("Web nám stránku nevydal. Buď teď nefunguje, nebo odmítá automatické kontroly.");
    if (!/html/i.test(page.type) && !/<html/i.test(page.body)) throw new Say("Na této adrese není webová stránka.");
    const at = (p: string) => new URL(p, page.url.origin);
    const [robots, map, llms] = await Promise.all([maybe(at("/robots.txt"), 200_000), maybe(at("/sitemap.xml"), 20_000), maybe(at("/llms.txt"), 20_000)]);
    const plain = (r: typeof robots) => (r && !/<html/i.test(r.body) ? r.body : null);
    const result = check({ html: page.body, robots: plain(robots), sitemap: !!plain(map) || /^\s*sitemap\s*:/im.test(plain(robots) ?? ""), llms: !!plain(llms), https: page.url.protocol === "https:" });
    const shown = page.url.origin + page.url.pathname;
    const { data, error } = await db.from("aio_audit_runs").insert({ url: shown, score: result.score, items: result.items, ip_hash: hash }).select("id").single();
    if (error) throw new Error("db");
    return reply({ id: data.id, url: shown, ...result });
  } catch (e) {
    if (!(e instanceof Say)) console.error("aio-audit", e instanceof Error ? e.name + ": " + e.message : e);
    return reply({ error: e instanceof Say ? e.message : "Web se nepodařilo načíst. Zkontrolujte adresu, nebo to zkuste za chvíli." });
  }
});
