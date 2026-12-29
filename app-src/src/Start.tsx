import { useEffect, useState } from "react";
import type { Api, Audit, Run } from "./types";
import { GOALS } from "./services";
import { cesky, Register } from "./Auth";
import { den } from "./ui";

const KEY = "aio-kontrola";
export interface Saved { run: Run; goal: string }
export const loadSaved = (): Saved | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? "null"); } catch { return null; } };
export const clearSaved = () => { try { localStorage.removeItem(KEY); } catch { /* nic */ } };
const save = (s: Saved) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* nic */ } };

export const verdict = (n: number) => n >= 80 ? "Váš web AI řekne skoro vše" : n >= 55 ? "Váš web AI řekne jen něco" : "Váš web AI skoro nic neřekne";

export function Barometer({ score, before }: { score: number; before?: number }) {
  const R = 90, L = Math.PI * R, tone = score >= 80 ? "good" : score >= 55 ? "mid" : "low";
  return <figure className={"baro " + tone}><svg viewBox="0 0 220 124" role="img" aria-label={`Barometr ukazuje ${score} procent`}>
    <path d="M20 112 A90 90 0 0 1 200 112" className="track" /><path d="M20 112 A90 90 0 0 1 200 112" className="fill" strokeDasharray={`${(L * score) / 100} ${L}`} />
    <text x="110" y="104" textAnchor="middle">{score} %</text></svg>
    <figcaption><strong>{verdict(score)}</strong>{before !== undefined && before !== score && <span>{score > before ? "Zlepšení" : "Zhoršení"} o {Math.abs(score - before)} bodů od minulé kontroly</span>}</figcaption></figure>;
}

const WORD = { ok: "V pořádku", pozor: "Zlepšit", chyba: "Chybí" };
export function Findings({ items }: { items: Audit["items"] }) {
  const rank = { chyba: 0, pozor: 1, ok: 2 };
  return <ul className="finds">{[...items].sort((a, b) => rank[a.status] - rank[b.status]).map((i) => <li key={i.key}><span className={"dot " + i.status}>{WORD[i.status]}</span><div><strong>{i.title}</strong><p>{i.note}</p></div></li>)}</ul>;
}

/** Adresa zadaná už na úvodní stránce (/app/?web=…). Po přečtení z adresního řádku zmizí. */
export const fromHome = (() => {
  const q = new URLSearchParams(location.search), web = q.get("web")?.trim().slice(0, 300) ?? "";
  if (q.has("web")) { q.delete("web"); history.replaceState(null, "", location.pathname + (q.size ? "?" + q : "") + location.hash); if (web) clearSaved(); }
  return web;
})();

/** Vstup pro firmy: dvě otázky, výsledek hned, registrace až potom. */
export function Start({ api, demo }: { api: Api; demo: boolean }) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(() => (loadSaved() ? 4 : fromHome ? 2 : 1));
  const [url, setUrl] = useState(fromHome), [got, setGot] = useState<Saved | null>(loadSaved), [err, setErr] = useState("");
  useEffect(() => { document.title = "Kontrola webu zdarma | AIOMARKETING.cz"; }, []);
  const ask = async (goal: string) => {
    setStep(3); setErr("");
    try { const s = { run: await api.audit(url), goal }; if (!demo) save(s); setGot(s); setStep(4); }
    catch (e) { setErr(cesky((e as Error).message)); setStep(1); }
  };
  if (step === 4 && got) {
    const bad = got.run.items.filter((i) => i.status !== "ok"), first = [...bad].sort((a) => (a.status === "chyba" ? -1 : 1)).slice(0, 2), rest = bad.length - first.length;
    return <main className="start result"><div><p className="meta">{got.run.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}</p><Barometer score={got.run.score} />
      {first.length ? <Findings items={first} /> : <p>Tohle je výborný výsledek. Nic zásadního jsme nenašli.</p>}
      <p className="meta">Výpočet je náš, ne od ChatGPT. Kontrolujeme úvodní stránku. <button className="link" onClick={() => { clearSaved(); setGot(null); setStep(1); }}>Zkontrolovat jiný web</button></p></div>
      <div className="card"><h2>{rest > 0 ? `Ukážeme vám ${rest === 1 ? "ještě jednu věc" : rest < 5 ? `další ${rest} věci` : `dalších ${rest} věcí`} ke zlepšení` : "Uložte si výsledek"}</h2><p>Založte si účet zdarma. Výsledek se uloží a uvidíte, co s ním.</p><Register firm saved={got} demo={demo} /></div></main>;
  }
  return <main className="start"><div className="ask">
    {step < 3 && <p className="meta">Otázka {step} ze 2</p>}
    {step === 1 && <form onSubmit={(e) => { e.preventDefault(); setErr(""); setStep(2); }}><h1>Rozumí vašemu webu umělá inteligence?</h1><p className="lead">Zadejte adresu svého webu. Za pár vteřin uvidíte výsledek, zdarma a bez registrace.</p>
      <div className="big"><input aria-label="Adresa webu" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="www.vasefirma.cz" required maxLength={300} inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} /><button className="btn primary">Pokračovat</button></div>
      {err && <p role="alert" className="note bad">{err}</p>}<p className="meta">Nemáte web? <a href="#registrace-firma">Založte si účet rovnou</a>.</p></form>}
    {step === 2 && <div><h1>Co vás teď trápí nejvíc?</h1><div className="choices">{GOALS.map((g) => <button key={g.label} onClick={() => void ask(g.label)}>{g.label}</button>)}</div><button className="link" onClick={() => setStep(1)}>Zpět</button></div>}
    {step === 3 && <div role="status"><h1>Díváme se na váš web</h1><p className="lead">Čteme ho stejně, jak ho vidí umělá inteligence.</p><div className="load" /></div>}
  </div></main>;
}

export function History({ list }: { list: Audit[] }) {
  if (list.length < 2) return null;
  return <details><summary>Předchozí kontroly</summary><ul className="plainlist">{list.slice(1).map((a) => <li key={a.id}>{den(a.created_at)}: <strong>{a.score} %</strong></li>)}</ul></details>;
}
