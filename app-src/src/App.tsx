import { type JSX, useCallback, useEffect, useState } from "react";
import { liveApi, sb } from "./supabase";
import { demoApi, setDemoWho, type DemoWho } from "./demo";
import { AppCtx } from "./ui";
import type { Data } from "./types";
import { Login, NewPassword, Onboarding, cesky } from "./Auth";
import { Overview } from "./Overview";
import { Board, Leads, MyProfile, MyWork } from "./Graduate";
import { ClientChat, ClientHome, ClientReports } from "./Client";
import { Clients, Graduates, Projects } from "./Admin";

const DEMO = import.meta.env.MODE === "ukazka";
const api = DEMO ? demoApi : liveApi;

type Tab = [string, string, () => JSX.Element];
function tabs(d: Data): Tab[] {
  if (d.admin) return [["prehled", "Přehled", Overview], ["absolventi", "Absolventi", Graduates], ["klienti", "Klienti", Clients], ["zakazky", "Zakázky", Projects], ["nastenka", "Nástěnka", Board]];
  if (d.profile?.role === "klient") return [["prehled", "Přehled", ClientHome], ["navstevnost", "Návštěvnost", ClientReports], ["zpravy", "Zprávy", ClientChat]];
  return [["prehled", "Přehled zakázek", Overview], ["nastenka", "Nástěnka", Board], ["praxe", "Moje praxe", MyWork], ["firmy", "Firmy", Leads], ["profil", "Můj profil", MyProfile]];
}

export function App() {
  const [data, setData] = useState<Data | null | undefined>(undefined);
  const [tab, setTab] = useState(() => location.hash.slice(1));
  const [toast, setToast] = useState<{ bad: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false), [recovery, setRecovery] = useState(false), [broken, setBroken] = useState("");
  const [who, setWho] = useState<DemoWho>("absolvent");

  const load = useCallback(async () => {
    try { setData(await api.load()); setBroken(""); } catch (e) { setBroken(cesky((e as Error).message)); }
  }, []);
  useEffect(() => {
    void load();
    const onHash = () => setTab(location.hash.slice(1));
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

  const list = data ? tabs(data) : [];
  const current = list.find((t) => t[0] === tab) ?? list[0];
  useEffect(() => { document.title = `${data ? current?.[1] ?? "Aplikace" : "Přihlášení"} | AIOMARKETING.cz`; }, [data, current]);
  const ready = data && (data.admin || data.profile);
  const waiting = data?.profile?.role === "absolvent" && data.profile.status !== "schvaleny" && !data.admin;
  const View = current?.[2];

  return <>
    {DEMO && <div className="demo"><span><strong>Ukázka</strong> s vymyšlenými údaji. Podívejte se jako:</span>{(["absolvent", "spravce", "klient"] as DemoWho[]).map((w) => <button key={w} aria-pressed={who === w} onClick={() => { setDemoWho(w); setWho(w); setTab(""); setToast(null); void load(); }}>{{ absolvent: "Absolvent", spravce: "Vy (správce)", klient: "Klient" }[w]}</button>)}</div>}
    <header className="top"><div className="wrap">
      <a className="logo" href={DEMO ? "#" : "/"}><b>AIO</b>marketing.cz</a>
      {ready && !waiting && <nav aria-label="Hlavní navigace">{list.map(([k, l]) => <a key={k} href={"#" + k} aria-current={k === current?.[0] ? "page" : undefined} onClick={() => setTab(k)}>{l}</a>)}</nav>}
      {data && !DEMO && <button className="link" onClick={() => sb.auth.signOut()}>Odhlásit</button>}
    </div></header>
    {toast && <p role={toast.bad ? "alert" : "status"} className={"toast" + (toast.bad ? " bad" : "")}>{toast.text}<button aria-label="Zavřít" onClick={() => setToast(null)}>×</button></p>}
    {broken ? <main className="gate"><h1>Nepodařilo se načíst data</h1><p className="lead">{broken}</p><button className="btn primary" onClick={load}>Zkusit znovu</button></main>
      : recovery ? <NewPassword done={() => { setRecovery(false); void load(); }} />
      : data === undefined ? <main className="gate"><p>Načítám…</p></main>
      : data === null ? <Login start={tab === "registrace" ? "registrace" : "prihlaseni"} />
      : <AppCtx.Provider value={{ data, api, run, busy }}>
        {!ready ? <Onboarding /> : waiting ? <main className="gate"><h1>Jste na seznamu</h1><p className="lead">{data.profile!.status === "pozastaveny" ? "Váš přístup je pozastavený. Ozvěte se na michal.micek@edu-partners.cz." : "Děkujeme, " + data.profile!.full_name + ". Jakmile vás schválíme, uvidíte tady nástěnku s úkoly. Začínáme jednou zkušební zakázkou, takže to může chvíli trvat."}</p><button className="btn" onClick={load}>Zkontrolovat znovu</button></main>
          : <main className="wrap page" key={current![0] + who}>{View && <View />}</main>}
      </AppCtx.Provider>}
  </>;
}
