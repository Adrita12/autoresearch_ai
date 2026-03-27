const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface StartResearchRequest {
  topic: string;
  depth: "quick" | "detailed";
}

export interface ResearchSession {
  id: string;
  topic: string;
  depth: string;
  status: string;
  progress: number;
  created_at: string;
  completed_at: string | null;
}

export interface ResearchReport {
  markdown: string;
  content: {
    topic: string;
    sections: { title: string; content: string }[];
    sources: { index: number; title: string; url: string }[];
    insights: Record<string, unknown>;
    fact_checks: { claim: string; confidence: string; status: string; reason: string }[];
  };
}

export interface ResearchDetail extends ResearchSession {
  report?: ResearchReport;
  sources: { sub_topic: string; url: string; title: string; snippet: string }[];
}

export async function startResearch(req: StartResearchRequest): Promise<ResearchSession> {
  const res = await fetch(`${API_BASE}/api/research/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!res.ok) throw new Error(`Failed to start research: ${res.statusText}`);
  return res.json();
}

export async function getResearch(sessionId: string): Promise<ResearchDetail> {
  const res = await fetch(`${API_BASE}/api/research/${sessionId}`);
  if (!res.ok) throw new Error(`Failed to get research: ${res.statusText}`);
  return res.json();
}

export async function listResearchHistory(): Promise<ResearchSession[]> {
  const res = await fetch(`${API_BASE}/api/research/history/list`);
  if (!res.ok) throw new Error(`Failed to list history: ${res.statusText}`);
  return res.json();
}

export function getStreamUrl(sessionId: string): string {
  return `${API_BASE}/api/research/${sessionId}/stream`;
}

export function getMarkdownExportUrl(sessionId: string): string {
  return `${API_BASE}/api/research/${sessionId}/export/markdown`;
}
