"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import InputPanel from "@/components/InputPanel";
import WorkflowView from "@/components/WorkflowView";
import ResearchExplorer from "@/components/ResearchExplorer";
import ReportView from "@/components/ReportView";
import DebugPanel from "@/components/DebugPanel";
import HistorySidebar from "@/components/HistorySidebar";
import { useResearchStream } from "@/hooks/useResearch";
import { useResearchStore } from "@/stores/researchStore";
import { getResearch } from "@/lib/api";

export default function Home() {
  const { activePanel, setActivePanel, sessionId, status, isStreaming, setReport, setSources } =
    useResearchStore();

  // SSE stream connection
  useResearchStream();

  // Fetch report when research completes
  useEffect(() => {
    if (status === "completed" && sessionId) {
      getResearch(sessionId)
        .then((data) => {
          if (data.report) {
            setReport(data.report.markdown || "", data.report.content || {});
          }
          if (data.sources) {
            setSources(data.sources);
          }
        })
        .catch(console.error);
    }
  }, [status, sessionId, setReport, setSources]);

  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)]">
      {/* Background gradient */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-[var(--color-accent-purple)] opacity-[0.03] rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[var(--color-accent-cyan)] opacity-[0.03] rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-[1600px] mx-auto p-4 md:p-6">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-6"
        >
          <div>
            <h1 className="text-2xl md:text-3xl font-bold gradient-text">AutoResearch AI</h1>
            <p className="text-sm text-[var(--color-text-muted)] mt-1">
              Multi-Agent Research Platform powered by LangGraph
            </p>
          </div>

          {/* Panel tabs */}
          {(status !== "idle" || sessionId) && (
            <div className="flex gap-1 bg-[var(--color-bg-secondary)] rounded-xl p-1 border border-[var(--color-border)]">
              {(["workflow", "report", "debug"] as const).map((panel) => (
                <button
                  key={panel}
                  onClick={() => setActivePanel(panel)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    activePanel === panel
                      ? "bg-gradient-to-r from-[var(--color-accent-purple)] to-[var(--color-accent-cyan)] text-white"
                      : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {panel === "workflow" && "🔄 Workflow"}
                  {panel === "report" && "📄 Report"}
                  {panel === "debug" && "🐛 Debug"}
                </button>
              ))}
            </div>
          )}
        </motion.header>

        {/* Main layout */}
        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-5">
          {/* Left sidebar */}
          <div className="space-y-5">
            <InputPanel />
            <HistorySidebar />
          </div>

          {/* Main content */}
          <div className="space-y-5">
            {status === "idle" && !sessionId ? (
              /* Welcome state */
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass-card p-12 text-center"
              >
                <div className="text-6xl mb-6">🔬</div>
                <h2 className="text-2xl font-bold gradient-text mb-3">
                  Welcome to AutoResearch AI
                </h2>
                <p className="text-[var(--color-text-secondary)] max-w-lg mx-auto mb-8">
                  Enter any research topic and our 6 AI agents will work together to produce
                  a comprehensive, fact-checked research report with insights, trends, and sources.
                </p>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-w-2xl mx-auto">
                  {[
                    { icon: "🧠", title: "Planner", desc: "Breaks topic into sub-questions" },
                    { icon: "🔍", title: "Researcher", desc: "Web search + scraping" },
                    { icon: "📝", title: "Summarizer", desc: "Cleans + condenses data" },
                    { icon: "📊", title: "Insights", desc: "Trends + comparisons" },
                    { icon: "✅", title: "Fact Checker", desc: "Validates claims" },
                    { icon: "📄", title: "Report Gen", desc: "Structured output" },
                  ].map((agent, i) => (
                    <motion.div
                      key={agent.title}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 + i * 0.1 }}
                      className="bg-[var(--color-bg-secondary)] rounded-xl p-4 border border-[var(--color-border)]"
                    >
                      <div className="text-2xl mb-2">{agent.icon}</div>
                      <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                        {agent.title}
                      </p>
                      <p className="text-xs text-[var(--color-text-muted)] mt-1">{agent.desc}</p>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            ) : (
              /* Active research view */
              <>
                {(activePanel === "workflow" || isStreaming) && (
                  <div className="space-y-5">
                    <WorkflowView />
                    <ResearchExplorer />
                  </div>
                )}

                {activePanel === "report" && <ReportView />}

                {activePanel === "debug" && <DebugPanel />}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
