export type Role = "absolvent" | "klient";
export interface Profile { user_id: string; role: Role; status: "ceka" | "schvaleny" | "pozastaveny"; full_name: string; email: string; phone: string | null; course: string | null; course_year: number | null; skill: string | null; hours_week: number | null; wants_calls: boolean; portfolio_url: string | null; public_profile: boolean; garant: boolean; bio: string | null; photo: string | null; created_at: string }
export interface Client { id: string; user_id: string | null; company: string; web: string | null; contact_name: string | null; email: string | null; phone: string | null; note: string | null; goal: string | null; brought_by: string | null; created_at: string }
export type Light = "ok" | "pozor" | "chyba";
export interface AuditItem { key: string; title: string; status: Light; note: string }
export interface Run { id: string; url: string; score: number; items: AuditItem[] }
export interface Audit { id: string; client_id: string; url: string; score: number; items: AuditItem[]; created_at: string }
export interface Doc { id: string; client_id: string; kind: "audit" | "report"; title: string; path: string; created_at: string }
export interface Project { id: string; client_id: string; name: string; price: number; people_pct: number; ambassador: string | null; status: "bezi" | "hotovo" | "zaplaceno"; started_on: string; due_on: string | null; created_at: string }
export type TaskStatus = "volne" | "dela" | "kontrola" | "hotovo";
export interface Task { id: string; project_id: string; title: string; description: string | null; estimate_h: number; status: TaskStatus; assignee: string | null; approved_h: number | null; review_note: string | null; sort: number }
export interface TimeEntry { id: string; task_id: string; user_id: string | null; hours: number; note: string | null; created_at: string }
export interface Message { id: string; client_id: string; author: string | null; author_name: string; body: string; created_at: string }
export interface Interest { id: string; client_id: string; service: string; created_at: string }
export interface Lead { id: string; email: string; marketing: boolean; created_at: string }
export interface Check { id: string; url: string; score: number; created_at: string }
export interface AdminNote { user_id: string; tags: string[]; note: string | null }
export interface Share { user_id: string | null; full_name: string; hours: number; amount: number }
export interface Data { uid: string; email: string; admin: boolean; meta: { role?: Role; invite?: string; terms?: string; name?: string; garant?: boolean; audit?: string; web?: string; goal?: string }; profile: Profile | null; profiles: Profile[]; clients: Client[]; audits: Audit[]; documents: Doc[]; projects: Project[]; tasks: Task[]; time: TimeEntry[]; messages: Message[]; interests: Interest[]; leads: Lead[]; checks: Check[]; notes: AdminNote[]; team: Record<string, string> }
export type Form = Record<string, string | number | boolean | null>;
export interface Api {
  load(): Promise<Data | null>;
  call(fn: string, args: Record<string, unknown>): Promise<void>;
  shares(project: string): Promise<Share[]>;
  setStatus(user: string, status: Profile["status"]): Promise<void>;
  setGarant(user: string, garant: boolean): Promise<void>;
  invite(client: string): Promise<string>;
  setClient(id: string, patch: Partial<Pick<Client, "company" | "web" | "contact_name" | "email" | "phone" | "note">>): Promise<void>;
  setProject(id: string, patch: Partial<Pick<Project, "status" | "ambassador" | "started_on" | "due_on">>): Promise<void>;
  saveNote(n: AdminNote): Promise<void>;
  audit(url: string): Promise<Run>;
  addDoc(client: string, kind: Doc["kind"], title: string, file: File): Promise<void>;
  openDoc(d: Doc): Promise<void>;
}
