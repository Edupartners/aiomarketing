import { createClient } from "@supabase/supabase-js";
import type { Api, Data } from "./types";

export const sb = createClient(import.meta.env.VITE_SUPABASE_URL ?? "https://localhost", import.meta.env.VITE_SUPABASE_KEY ?? "chybi", {
  // Vlastní klíč úložiště a PKCE: odkaz z e-mailu se vrací v ?code=, takže nekoliduje s adresami za #
  auth: { storageKey: "aio-prihlaseni", flowType: "pkce" },
});

const fail = (e: { message: string } | null) => { if (e) throw new Error(e.message); };

export const liveApi: Api = {
  async load() {
    const { data: s } = await sb.auth.getSession();
    const user = s.session?.user;
    if (!user) return null;
    const table = async (name: string, order = "created_at", asc = false) => {
      const { data, error } = await sb.from("aio_" + name).select("*").order(order, { ascending: asc });
      fail(error);
      return data ?? [];
    };
    const [admin, team, profiles, clients, audits, documents, projects, tasks, time, messages, interests, leads, checks, notes] = await Promise.all([
      sb.rpc("is_admin"), sb.rpc("aio_team"), table("profiles"), table("clients"), table("audits"), table("documents"),
      table("projects"), table("tasks", "sort", true), table("time"), table("messages", "created_at", true), table("interests"), table("leads"),
      sb.from("aio_audit_runs").select("id,url,score,created_at").order("created_at", { ascending: false }).limit(200),
      sb.from("aio_admin_notes").select("user_id,tags,note"),
    ]);
    fail(admin.error); fail(team.error);
    return {
      uid: user.id, email: user.email ?? "", admin: !!admin.data, meta: user.user_metadata ?? {},
      profile: profiles.find((p) => p.user_id === user.id) ?? null,
      profiles, clients, audits, documents, projects, tasks, time, messages, interests, leads, checks: checks.data ?? [], notes: notes.data ?? [],
      team: Object.fromEntries((team.data ?? []).map((t: { user_id: string; full_name: string }) => [t.user_id, t.full_name])),
    } as Data;
  },
  async call(fn, args) { fail((await sb.rpc(fn, args)).error); },
  async shares(project) {
    const { data, error } = await sb.rpc("aio_shares", { p_project: project });
    fail(error);
    return data ?? [];
  },
  async setStatus(user, status) { fail((await sb.from("aio_profiles").update({ status }).eq("user_id", user)).error); },
  // Garant má zároveň přístup do aplikace, takže ho povýšení rovnou schválí
  async setGarant(user, garant) { fail((await sb.from("aio_profiles").update(garant ? { garant, status: "schvaleny" } : { garant }).eq("user_id", user)).error); },
  async saveNote(n) { fail((await sb.from("aio_admin_notes").upsert({ ...n, updated_at: new Date().toISOString() })).error); },
  async invite(client) { const { data, error } = await sb.rpc("aio_invite", { p_client: client }); fail(error); return data as string; },
  async setClient(id, patch) { fail((await sb.from("aio_clients").update(patch).eq("id", id)).error); },
  async setProject(id, patch) { fail((await sb.from("aio_projects").update(patch).eq("id", id)).error); },
  async audit(url) {
    const { data, error } = await sb.functions.invoke("aio-audit", { body: { url } });
    if (error) throw new Error("Kontrola teď neodpovídá. Zkuste to prosím za chvíli.");
    if (data.error) throw new Error(data.error);
    return data;
  },
  async addDoc(client_id, kind, title, file) {
    const path = `${client_id}/${crypto.randomUUID()}.pdf`;
    fail((await sb.storage.from("aio-soubory").upload(path, file, { contentType: "application/pdf" })).error);
    fail((await sb.from("aio_documents").insert({ client_id, kind, title, path })).error);
  },
  async openDoc(d) {
    const { data, error } = await sb.storage.from("aio-soubory").createSignedUrl(d.path, 120, { download: `${d.title}.pdf` });
    fail(error);
    if (data) window.location.assign(data.signedUrl);
  },
};
