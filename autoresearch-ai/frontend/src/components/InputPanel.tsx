"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useResearchStore } from "@/stores/researchStore";
import { startResearch } from "@/lib/api";

export default function InputPanel() {
  const { topic, depth, setTopic, setDepth, startSession, isStreaming } = useResearchStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleStart = async () => {
    if (!topic.trim()) {
      setError("Please enter a research topic");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const session = await startResearch({ topic: topic.trim(), depth });
      startSession(session.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start research");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="glass-card p-6 flex flex-col gap-5"
    >
      {/* Logo */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--color-accent-purple)] to-[var(--color-accent-cyan)] flex items-center justify-center text-xl">
          🔬
        </div>
        <div>
          <h1 className="text-lg font-bold gradient-text">AutoResearch AI</h1>
          <p className="text-xs text-[var(--color-text-muted)]">Multi-Agent Research Platform</p>
        </div>
      </div>

      <div className="h-px bg-[var(--color-border)]" />

      {/* Topic Input */}
      <div>
        <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
          Research Topic
        </label>
        <textarea
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder='e.g. "Electric vehicle market in India 2025"'
          rows={3}
          disabled={isStreaming}
          className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border)] rounded-xl p-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-accent-purple)] transition-colors resize-none"
        />
      </div>

      {/* Depth Selector */}
      <div>
        <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">
          Research Depth
        </label>
        <div className="flex gap-2">
          {(["quick", "detailed"] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDepth(d)}
              disabled={isStreaming}
              className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-medium transition-all ${
                depth === d
                  ? "bg-gradient-to-r from-[var(--color-accent-purple)] to-[var(--color-accent-cyan)] text-white shadow-lg"
                  : "bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:border-[var(--color-accent-purple)]"
              }`}
            >
              {d === "quick" ? "⚡ Quick" : "🔬 Detailed"}
            </button>
          ))}
        </div>
        <p className="text-xs text-[var(--color-text-muted)] mt-2">
          {depth === "quick" ? "4 sub-topics, faster results" : "8 sub-topics, deeper analysis with scraping"}
        </p>
      </div>

      {/* Error */}
      {error && (
        <p className="text-sm text-[var(--color-accent-rose)] bg-[rgba(244,63,94,0.1)] px-3 py-2 rounded-lg">
          {error}
        </p>
      )}

      {/* Start Button */}
      <button
        onClick={handleStart}
        disabled={isStreaming || loading || !topic.trim()}
        className="btn-primary w-full flex items-center justify-center gap-2"
      >
        {loading || isStreaming ? (
          <>
            <span className="animate-spin">⏳</span>
            {isStreaming ? "Research in Progress..." : "Starting..."}
          </>
        ) : (
          <>🚀 Start Research</>
        )}
      </button>

      {/* Info */}
      <div className="text-xs text-[var(--color-text-muted)] space-y-1">
        <p>💡 6 AI agents will analyze your topic:</p>
        <p className="pl-3">Planner → Researcher → Summarizer → Insights → Fact Check → Report</p>
      </div>
    </motion.div>
  );
}
