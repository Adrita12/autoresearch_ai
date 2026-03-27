"use client";

import { motion } from "framer-motion";
import { useResearchStore, AgentStatus } from "@/stores/researchStore";

function AgentNode({ agent, index, total }: { agent: AgentStatus; index: number; total: number }) {
  const statusColors = {
    pending: "border-[var(--color-border)] bg-[var(--color-bg-secondary)] text-[var(--color-text-muted)]",
    active: "border-[var(--color-accent-purple)] bg-[rgba(139,92,246,0.15)] text-[var(--color-accent-purple)] shadow-[0_0_20px_rgba(139,92,246,0.3)]",
    done: "border-[var(--color-accent-emerald)] bg-[rgba(16,185,129,0.15)] text-[var(--color-accent-emerald)]",
    error: "border-[var(--color-accent-rose)] bg-[rgba(244,63,94,0.15)] text-[var(--color-accent-rose)]",
  };

  return (
    <div className="flex items-center">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{
          scale: agent.status === "active" ? [1, 1.05, 1] : 1,
          opacity: 1,
        }}
        transition={{
          scale: { repeat: agent.status === "active" ? Infinity : 0, duration: 1.5 },
          opacity: { duration: 0.3, delay: index * 0.1 },
        }}
        className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 min-w-[100px] transition-all duration-500 ${statusColors[agent.status]}`}
      >
        <span className="text-2xl">{agent.icon}</span>
        <span className="text-xs font-semibold whitespace-nowrap">{agent.label}</span>
        <div className="flex items-center gap-1">
          {agent.status === "active" && (
            <motion.div
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ repeat: Infinity, duration: 1 }}
              className="w-2 h-2 rounded-full bg-[var(--color-accent-purple)]"
            />
          )}
          {agent.status === "done" && <span className="text-xs">✓</span>}
          {agent.status === "error" && <span className="text-xs">✗</span>}
          {agent.status === "pending" && (
            <div className="w-2 h-2 rounded-full bg-[var(--color-text-muted)] opacity-40" />
          )}
        </div>
      </motion.div>

      {/* Connector arrow */}
      {index < total - 1 && (
        <div className="flex items-center mx-1">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: 32 }}
            transition={{ duration: 0.3, delay: index * 0.1 + 0.2 }}
            className={`h-0.5 ${
              agent.status === "done"
                ? "bg-[var(--color-accent-emerald)]"
                : agent.status === "active"
                ? "bg-gradient-to-r from-[var(--color-accent-purple)] to-transparent"
                : "bg-[var(--color-border)]"
            }`}
          />
          <span className="text-[var(--color-text-muted)] text-xs">▸</span>
        </div>
      )}
    </div>
  );
}

export default function WorkflowView() {
  const { agents, progress, status, isStreaming, agentLogs } = useResearchStore();

  // Get the latest thought
  const latestThought = agentLogs
    .filter((l) => l.type === "agent_thought" || l.type === "agent_start")
    .slice(-1)[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="glass-card p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
          🔄 Agent Workflow Pipeline
        </h2>
        <div className="flex items-center gap-2">
          {isStreaming && (
            <motion.span
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="text-xs text-[var(--color-accent-purple)] font-medium"
            >
              ● LIVE
            </motion.span>
          )}
          <span className="text-sm text-[var(--color-text-muted)]">
            {status === "completed" ? "✅ Complete" : status === "failed" ? "❌ Failed" : `${progress}%`}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="progress-bar mb-5">
        <motion.div
          className="progress-bar-fill"
          initial={{ width: "0%" }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>

      {/* Agent pipeline */}
      <div className="flex items-center justify-center overflow-x-auto pb-2">
        {agents.map((agent, i) => (
          <AgentNode key={agent.name} agent={agent} index={i} total={agents.length} />
        ))}
      </div>

      {/* Latest thought bubble */}
      {latestThought && (
        <motion.div
          key={latestThought.message || latestThought.thought}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 bg-[var(--color-bg-secondary)] rounded-xl px-4 py-3 border border-[var(--color-border)]"
        >
          <p className="text-sm text-[var(--color-text-secondary)]">
            <span className="text-[var(--color-accent-cyan)] font-medium">
              {latestThought.agent ? `[${latestThought.agent}]` : ""}
            </span>{" "}
            {latestThought.message || latestThought.thought}
          </p>
        </motion.div>
      )}
    </motion.div>
  );
}
