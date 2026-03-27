import { create } from "zustand";

export interface AgentEvent {
  type: string;
  agent?: string;
  message?: string;
  thought?: string;
  data?: unknown;
  progress?: number;
  report_preview?: string;
}

export interface AgentStatus {
  name: string;
  label: string;
  icon: string;
  status: "pending" | "active" | "done" | "error";
}

interface ResearchStore {
  // Session state
  sessionId: string | null;
  topic: string;
  depth: "quick" | "detailed";
  isStreaming: boolean;
  progress: number;
  status: string;

  // Agent pipeline
  agents: AgentStatus[];
  agentLogs: AgentEvent[];

  // Results
  reportMarkdown: string | null;
  reportContent: Record<string, unknown> | null;
  sources: { sub_topic: string; url: string; title: string; snippet: string }[];

  // UI state
  activePanel: "workflow" | "report" | "debug";
  showDebug: boolean;

  // History
  history: { id: string; topic: string; status: string; created_at: string }[];

  // Actions
  setTopic: (topic: string) => void;
  setDepth: (depth: "quick" | "detailed") => void;
  startSession: (sessionId: string) => void;
  pushEvent: (event: AgentEvent) => void;
  setReport: (markdown: string, content: Record<string, unknown>) => void;
  setSources: (sources: { sub_topic: string; url: string; title: string; snippet: string }[]) => void;
  setActivePanel: (panel: "workflow" | "report" | "debug") => void;
  toggleDebug: () => void;
  setHistory: (history: { id: string; topic: string; status: string; created_at: string }[]) => void;
  reset: () => void;
}

const DEFAULT_AGENTS: AgentStatus[] = [
  { name: "planner", label: "Planner", icon: "🧠", status: "pending" },
  { name: "researcher", label: "Researcher", icon: "🔍", status: "pending" },
  { name: "summarizer", label: "Summarizer", icon: "📝", status: "pending" },
  { name: "insight_generator", label: "Insights", icon: "📊", status: "pending" },
  { name: "fact_checker", label: "Fact Check", icon: "✅", status: "pending" },
  { name: "report_generator", label: "Report", icon: "📄", status: "pending" },
];

export const useResearchStore = create<ResearchStore>((set, get) => ({
  sessionId: null,
  topic: "",
  depth: "detailed",
  isStreaming: false,
  progress: 0,
  status: "idle",
  agents: DEFAULT_AGENTS.map((a) => ({ ...a })),
  agentLogs: [],
  reportMarkdown: null,
  reportContent: null,
  sources: [],
  activePanel: "workflow",
  showDebug: false,
  history: [],

  setTopic: (topic) => set({ topic }),
  setDepth: (depth) => set({ depth }),

  startSession: (sessionId) =>
    set({
      sessionId,
      isStreaming: true,
      progress: 0,
      status: "starting",
      agents: DEFAULT_AGENTS.map((a) => ({ ...a })),
      agentLogs: [],
      reportMarkdown: null,
      reportContent: null,
      sources: [],
      activePanel: "workflow",
    }),

  pushEvent: (event) => {
    const state = get();
    const newLogs = [...state.agentLogs, event];

    // Update agent statuses based on event
    const newAgents = state.agents.map((a) => {
      if (event.type === "agent_start" && event.agent === a.name) {
        return { ...a, status: "active" as const };
      }
      if (event.type === "agent_start" && event.agent !== a.name) {
        // Mark previous agents as done
        const agentOrder = DEFAULT_AGENTS.map((ag) => ag.name);
        const eventIdx = agentOrder.indexOf(event.agent || "");
        const thisIdx = agentOrder.indexOf(a.name);
        if (thisIdx < eventIdx && a.status === "active") {
          return { ...a, status: "done" as const };
        }
      }
      if (event.type === "complete") {
        return { ...a, status: "done" as const };
      }
      if (event.type === "error") {
        if (a.status === "active") return { ...a, status: "error" as const };
      }
      return a;
    });

    set({
      agentLogs: newLogs,
      agents: newAgents,
      progress: event.progress ?? state.progress,
      status: event.type === "complete" ? "completed" : event.type === "error" ? "failed" : "running",
      isStreaming: event.type !== "complete" && event.type !== "error",
    });
  },

  setReport: (markdown, content) =>
    set({ reportMarkdown: markdown, reportContent: content, activePanel: "report" }),

  setSources: (sources) => set({ sources }),

  setActivePanel: (panel) => set({ activePanel: panel }),
  toggleDebug: () => set((s) => ({ showDebug: !s.showDebug })),

  setHistory: (history) => set({ history }),

  reset: () =>
    set({
      sessionId: null,
      isStreaming: false,
      progress: 0,
      status: "idle",
      agents: DEFAULT_AGENTS.map((a) => ({ ...a })),
      agentLogs: [],
      reportMarkdown: null,
      reportContent: null,
      sources: [],
      activePanel: "workflow",
    }),
}));
