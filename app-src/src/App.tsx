import { type JSX, useCallback, useEffect, useState } from "react";
import { liveApi, sb } from "./supabase";
import { demoApi, setDemoWho, type DemoWho } from "./demo";
import { AppCtx } from "./ui";
import type { Data } from "./types";
import { InvitePage, Login, NewPassword, Onboarding, RegisterPage, cesky } from "./Auth";
import { Start, fromHome } from "./Start";
import { Podminky, Soukromi } from "./Legal";
import { CookieBar, openCookies } from "./Cookies";
import { Overview } from "./Overview";
import { Leads, MyProfile, MyWork } from "./Graduate";
import { ClientChat, ClientHome, ClientReports } from "./Client";
import { Clients, Graduates, Projects } from "./Admin";
import { AdminHome, Inbox, Money, Visitors, unanswered } from "./Dashboard";

const DEMO = import.meta.env.MODE === "ukazka";
const api = DEMO ? demoApi : liveApi;

/** Návrat z odkazu v e-mailu. V jiném prohlížeči, než kde člověk začal, přihlášení nevznikne, ale e-mail už je ověřený. */
const fromMail = new URLSearchParams(location.search).has("code") ? "ok" : /[#&?]error(_code)?=/.test(location.hash + location.search) ? "bad" : "";
if (fromMail === "bad") history.replaceState(null, "", location.pathname + "#prihlaseni");
/** Kdo se tu už někdy přihlásil, vidí příště rovnou přihlášení, ne kontrolu webu pro nové firmy. */
const KNOWN = "aio-zna";
const known = () => { try { return !!localStorage.getItem(KNOWN); } catch { return false; } };

type Tab = [string, string, (p: { id?: string }) => JSX.Element, number?];
function tabs(d: Data): Tab[] {
  if (d.admin) return [["prehled", "Přehled", AdminHome], ["klienti", "Klienti", Clients, new Set(d.interests.map((i) => i.client_id)).size], ["zakazky", "Zakázky", Projects, d.tasks.filter((t) => t.status === "kontrola").length], ["specialiste", "Specialisté", Graduates, d.profiles.filter((p) => p.role === "absolvent" && p.status === "ceka").length], ["zpravy", "Zprávy", Inbox, unanswered(d).length], ["penize", "Peníze", Money], ["zajemci", "Zájemci", Visitors]];
  if (d.profile?.role === "klient") return [["prehled", "Přehled", ClientHome], ["navstevnost", "Návštěvnost", ClientReports], ["zpravy", "Zprávy", ClientChat]];
  return [["prehled", "Zakázky", Overview], ["prace", "Moje práce", MyWork], ["firmy", "Firmy", Leads], ["profil", "Profil", MyProfile]];
}
const DEMO_LABEL: Record<DemoWho, string> = { firma: "Nová firma", klient: "Klient", absolvent: "Specialista", spravce: "Vy (správce)" };

export function App() {
  const [data, setData] = useState<Data | null | undefined>(undefined);
  const [tab, setTab] = useState(() => location.hash.slice(1));
  const [toast, setToast] = useState<{ bad: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false), [recovery, setRecovery] = useState(false), [broken, setBroken] = useState("");
  const [who, setWho] = useState<DemoWho>("firma");

  const load = useCallback(async () => {
    try { const d = await api.load(); if (d && !DEMO) { try { localStorage.setItem(KNOWN, "1"); } catch { /* nic */ } } setData(d); setBroken(""); } catch (e) { setBroken(cesky((e as Error).message)); }
  }, []);
  useEffect(() => {
    void load();
    const onHash = () => { setTab(location.hash.slice(1)); scrollTo(0, 0); };
    addEventListener("hashchange", onHash);
    // Nové úkoly a zprávy se načtou při návratu na stránku
    const onSee = () => { if (document.visibilityState === "visible") void load(); };
    if (!DEMO) document.addEventListener("visibilitychange", onSee);
    const sub = DEMO ? null : sb.auth.onAuthStateChange((ev) => {
      if (ev === "PASSWORD_RECOVERY") setRecovery(true);
      if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") setTimeout(load, 0);
    }).data.subscription;
    return () => { removeEventListener("hashchange", onHash); document.removeEventListener("visibilitychange", onSee); sub?.unsubscribe(); };
  }, [load]);
  useEffect(() => { if (toast && !toast.bad) { const t = setTimeout(() => setToast(null), 4000); return () => clearTimeout(t); } }, [toast]);

  const run = async (job: () => Promise<void>, done?: string) => {
    setBusy(true); setToast(null);
    try { await job(); await load(); if (done) setToast({ bad: false, text: done }); return true; }
    catch (e) { setToast({ bad: true, text: cesky((e as Error).message) }); return false; }
    finally { setBusy(false); }
  };

  const list = data ? tabs(data) : [], [name, id] = tab.split("/");
  const current = list.find((t) => t[0] === name) ?? list[0];
  const legal = tab === "podminky" ? <Podminky /> : tab === "soukromi" ? <Soukromi /> : null;
  const ready = !!data && (data.admin || !!data.profile), stopped = !!data && !data.admin && data.profile?.status === "pozastaveny";
  const waiting = !!data && !data.admin && data.profile?.status === "ceka", inside = ready && !stopped && !waiting && !recovery && !broken && !legal;
  useEffect(() => { if (data || tab) document.title = `${tab === "podminky" ? "Obchodní podmínky" : tab === "soukromi" ? "Ochrana údajů" : inside ? current?.[1] : tab.startsWith("registrace") || tab === "garant" || name === "pozvanka" ? "Registrace" : "Registrace a přihlášení"} | AIOMARKETING.cz`; }, [data, current, tab, inside]);
  // Stránky zevnitř aplikace (#specialiste, #profil…) vedou bez přihlášení na přihlášení
  const wantsLogin = !DEMO && tab !== "kontrola" && !(tab === "" && fromHome) && (tab !== "" || !!fromMail || known());
  const View = current?.[2];
  const out = async () => { setData(null); location.hash = "prihlaseni"; await sb.auth.signOut({ scope: "local" }); };

  return <>
    {DEMO && <div className="demo"><span>Ukázka s vymyšlenými údaji:</span>{(Object.keys(DEMO_LABEL) as DemoWho[]).map((w) => <button key={w} aria-pressed={who === w} onClick={() => { setDemoWho(w); setWho(w); location.hash = ""; setTab(""); setToast(null); void load(); }}>{DEMO_LABEL[w]}</button>)}</div>}
    <div className={inside ? "shell" : "open"}>
      <header className="side"><a className="logo" href={inside || DEMO ? "#" : "/"}><b>AIO</b>marketing</a>
        {inside && <nav aria-label="Hlavní navigace">{list.map(([k, l, , count]) => <a key={k} href={"#" + k} aria-current={k === current?.[0] ? "page" : undefined}>{l}{!!count && <span>{count}</span>}</a>)}</nav>}
        {data ? <div className="who"><p>{data.profile?.full_name ?? data.email}</p>{!DEMO && <button className="link" onClick={out}>Odhlásit</button>}</div> : !DEMO && !wantsLogin && <a className="btn" href="#prihlaseni">Registrace / Přihlášení</a>}
      </header>
      <div className="body">
        {legal ? legal
          : broken ? <main className="gate"><h1>Nepodařilo se načíst data</h1><p>{broken}</p><button className="btn primary" onClick={load}>Zkusit znovu</button></main>
          : recovery ? <NewPassword done={() => { setRecovery(false); void load(); }} />
          : data === undefined ? <main className="gate"><p role="status">Načítám…</p></main>
          : data === null ? (name === "pozvanka" && !DEMO ? <InvitePage key={tab} /> : tab === "registrace" || tab === "registrace-firma" || tab === "garant" ? <RegisterPage firm={tab === "registrace-firma"} garant={tab === "garant"} demo={DEMO} key={tab} /> : wantsLogin ? <Login from={fromMail} /> : <Start api={api} demo={DEMO} />)
          : <AppCtx.Provider value={{ data, api, run, busy }}>
            {!ready ? <Onboarding /> : name === "pozvanka" ? <main className="gate"><h1>Tohle je pozvánka pro zástupce firmy</h1><p>Jste přihlášení jako {data.email}. Pozvánku otevřete v anonymním okně, nebo se nejdřív odhlaste.</p><a className="btn" href="#">Zpět do aplikace</a></main> : stopped ? <main className="gate"><h1>Účet je zrušený</h1><p>Pokud jde o omyl, napište na michal.micek@edu-partners.cz.</p></main>
              : waiting ? <main className="gate"><h1>Jste na seznamu</h1><p>Děkujeme, {data.profile!.full_name}. {data.profile!.bio ? "Profil garanta máme. Jakmile ho Michal Míček potvrdí, objeví se na stránce Lidé." : "Jakmile vás schválíme, uvidíte tady volné úkoly. Začínáme jednou zkušební zakázkou, takže to může chvíli trvat."}</p><button className="btn" onClick={load}>Zkontrolovat znovu</button></main>
              : <main className="page" key={current![0] + (id ?? "") + who}>{View && <View id={id} />}</main>}
          </AppCtx.Provider>}
        <footer className="foot"><p>Edu Partners s.r.o., IČO 28660757 · odpovídá Michal Míček</p><p><a href="#podminky">Obchodní podmínky</a><a href="#soukromi">Ochrana údajů</a><button className="link" onClick={openCookies}>Nastavení cookies</button>{!data && <a href="#registrace">Pro specialisty</a>}</p></footer>
      </div>
    </div>
    {toast && <p role={toast.bad ? "alert" : "status"} className={"toast" + (toast.bad ? " bad" : "")}>{toast.text}<button aria-label="Zavřít" onClick={() => setToast(null)}>×</button></p>}
    <CookieBar />
  </>;
}
