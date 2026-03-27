"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useResearchStore } from "@/stores/researchStore";

export default function DebugPanel() {
  const { showDebug, toggleDebug, agentLogs, agents } = useResearchStore();

  return (
    <div>
      {/* Toggle */}
      <button
        onClick={toggleDebug}
        className="btn-secondary text-xs flex items-center gap-2 mb-3"
      >
        🐛 {showDebug ? "Hide" : "Show"} Debug Panel
      </button>

      <AnimatePresence>
        {showDebug && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="glass-card overflow-hidden"
          >
            <div className="p-4 border-b border-[var(--color-border)]">
              <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">
                🧪 Debug: Agent State Transitions
              </h3>
            </div>

            {/* Agent states */}
            <div className="p-4 border-b border-[var(--color-border)]">
              <p className="text-xs font-medium text-[var(--color-text-muted)] mb-2">
                AGENT STATES
              </p>
              <div className="flex flex-wrap gap-2">
                {agents.map((a) => {
                  const bgMap = {
                    pending: "bg-[var(--color-bg-secondary)]",
                    active: "bg-[rgba(139,92,246,0.2)]",
                    done: "bg-[rgba(16,185,129,0.2)]",
                    error: "bg-[rgba(244,63,94,0.2)]",
                  };
                  const textMap = {
                    pending: "text-[var(--color-text-muted)]",
                    active: "text-[var(--color-accent-purple)]",
                    done: "text-[var(--color-accent-emerald)]",
                    error: "text-[var(--color-accent-rose)]",
                  };
                  return (
                    <span
                      key={a.name}
                      className={`text-xs px-2 py-1 rounded-lg font-mono ${bgMap[a.status]} ${textMap[a.status]}`}
                    >
                      {a.name}: {a.status}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Event log */}
            <div className="p-4 max-h-64 overflow-y-auto">
              <p className="text-xs font-medium text-[var(--color-text-muted)] mb-2">
                EVENT LOG ({agentLogs.length} events)
              </p>
              <div className="space-y-1">
                {agentLogs.map((log, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-xs font-mono bg-[var(--color-bg-secondary)] rounded px-2 py-1.5 border border-[var(--color-border)]"
                  >
                    <span className="text-[var(--color-accent-cyan)]">[{log.type}]</span>{" "}
                    {log.agent && (
                      <span className="text-[var(--color-accent-purple)]">{log.agent}</span>
                    )}{" "}
                    <span className="text-[var(--color-text-muted)]">
                      {log.message || log.thought || ""}
                    </span>
                  </motion.div>
                ))}
                {agentLogs.length === 0 && (
                  <p className="text-xs text-[var(--color-text-muted)] italic">No events yet...</p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
