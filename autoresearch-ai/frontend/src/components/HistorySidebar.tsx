"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { listResearchHistory, getResearch } from "@/lib/api";
import { useResearchStore } from "@/stores/researchStore";

export default function HistorySidebar() {
  const { history, setHistory, setReport, setSources, setTopic } = useResearchStore();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const h = await listResearchHistory();
      setHistory(h);
    } catch {
      // History unavailable
    }
  };

  const loadResearch = async (id: string) => {
    setLoading(true);
    try {
      const research = await getResearch(id);
      setTopic(research.topic);
      if (research.report) {
        setReport(research.report.markdown || "", research.report.content || {});
      }
      if (research.sources) {
        setSources(research.sources);
      }
    } catch (err) {
      console.error("Failed to load research:", err);
    } finally {
      setLoading(false);
    }
  };

  if (history.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.3 }}
      className="glass-card p-4"
    >
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-[var(--color-text-secondary)]">📚 History</h3>
        <button onClick={loadHistory} className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-accent-cyan)]">
          ↻
        </button>
      </div>

      <div className="space-y-1.5 max-h-48 overflow-y-auto">
        {history.slice(0, 10).map((item) => (
          <button
            key={item.id}
            onClick={() => loadResearch(item.id)}
            disabled={loading}
            className="w-full text-left p-2.5 rounded-lg bg-[var(--color-bg-secondary)] hover:bg-[rgba(139,92,246,0.1)] border border-transparent hover:border-[var(--color-border)] transition-all"
          >
            <p className="text-xs font-medium text-[var(--color-text-primary)] line-clamp-1">
              {item.topic}
            </p>
            <div className="flex items-center gap-2 mt-1">
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded ${
                  item.status === "completed"
                    ? "bg-[rgba(16,185,129,0.2)] text-[var(--color-accent-emerald)]"
                    : item.status === "failed"
                    ? "bg-[rgba(244,63,94,0.2)] text-[var(--color-accent-rose)]"
                    : "bg-[rgba(139,92,246,0.2)] text-[var(--color-accent-purple)]"
                }`}
              >
                {item.status}
              </span>
              <span className="text-[10px] text-[var(--color-text-muted)]">
                {new Date(item.created_at).toLocaleDateString()}
              </span>
            </div>
          </button>
        ))}
      </div>
    </motion.div>
  );
}
