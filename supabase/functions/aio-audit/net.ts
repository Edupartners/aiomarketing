/** Jen běžné veřejné weby: http(s), standardní port, doménové jméno, žádná IP adresa ani přihlašovací údaje. */
export function safeUrl(input: string): URL | null {
  const raw = input.trim();
  if (!raw || /\s/.test(raw)) return null;
  let u: URL;
  try { u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : "https://" + raw); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || u.port || u.username || u.password) return null;
  const h = u.hostname.toLowerCase().replace(/\.$/, "");
  if (!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+([a-z]{2,}|xn--[a-z0-9-]+)$/.test(h)) return null;
  if (/(^|\.)(localhost|local|internal|lan|home|corp|test|example|invalid|onion|arpa)$/.test(h)) return null;
  u.hash = "";
  return u;
}

export function publicIp(ip: string): boolean {
  if (ip.includes(":")) {
    const a = ip.toLowerCase();
    if (/^::ffff:|^64:ff9b:|^2002:|^2001:0?:|^2001:db8/.test(a)) return false;
    return /^[23]/.test(a);
  }
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !(n >= 0 && n <= 255))) return false;
  const [a, b, c] = p;
  return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) || (a === 192 && b === 0 && (c === 0 || c === 2)) || (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) || (a === 203 && b === 0 && c === 113));
}
