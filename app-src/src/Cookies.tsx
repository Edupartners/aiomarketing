import { useEffect, useState } from "react";
const KEY = "aio-cookies", GA = import.meta.env.VITE_GA_ID as string | undefined;
const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

/** Do měření pouštíme jen adresu a značky kampaní, ne přihlašovací kódy z e-mailu ani zadaný web. */
function cleanUrl() {
  const q = new URLSearchParams([...new URLSearchParams(location.search)].filter(([k]) => k.startsWith("utm_") || k === "gclid")).toString();
  return location.origin + location.pathname + (q ? "?" + q : "");
}
export const track = (name: string, data: Record<string, string> = {}) => (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.("event", name, data);

/** Google Analytics se načte až po souhlasu. Bez VITE_GA_ID se neměří nic a lišta jen informuje. */
function startGa() {
  if (!GA || document.getElementById("ga")) return;
  const w = window as unknown as { dataLayer: unknown[]; gtag: (...a: unknown[]) => void };
  w.dataLayer = w.dataLayer ?? [];
  w.gtag = function () { w.dataLayer.push(arguments); };
  w.gtag("js", new Date()); w.gtag("config", GA, { page_location: cleanUrl(), allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement("script"); s.id = "ga"; s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA; document.head.append(s);
}

export const openCookies = () => dispatchEvent(new Event("aio-cookies"));

export function CookieBar() {
  const [open, setOpen] = useState(() => !saved());
  useEffect(() => { if (saved() === "mereni") startGa(); const f = () => setOpen(true); addEventListener("aio-cookies", f); return () => removeEventListener("aio-cookies", f); }, []);
  if (!open) return null;
  const choose = (v: "nezbytne" | "mereni") => {
    const before = saved();
    try { localStorage.setItem(KEY, v); } catch { /* bez úložiště se lišta příště ukáže znovu */ }
    setOpen(false);
    if (v === "mereni") startGa();
    else if (before === "mereni") { document.cookie.split("; ").map((c) => c.split("=")[0]).filter((n) => n.startsWith("_ga")).forEach((n) => [location.hostname, "." + location.hostname].forEach((d) => { document.cookie = `${n}=; Max-Age=0; path=/; domain=${d}`; })); location.reload(); }
  };
  return <section className="cookies" aria-label="Cookies"><p><strong>Cookies</strong><br />{GA ? "Nezbytné potřebujeme, aby fungovalo přihlášení. Měření návštěvnosti zapneme, jen když ho povolíte." : "Používáme jen nezbytné, aby fungovalo přihlášení. Nic neměříme a nikoho nesledujeme."} <a href="#soukromi">Víc o údajích</a></p>
    <div>{GA ? <><button className="btn" onClick={() => choose("nezbytne")}>Jen nezbytné</button><button className="btn" onClick={() => choose("mereni")}>Povolit měření</button></> : <button className="btn" onClick={() => choose("nezbytne")}>Rozumím</button>}</div></section>;
}
