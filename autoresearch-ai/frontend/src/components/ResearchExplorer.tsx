"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useResearchStore } from "@/stores/researchStore";

export default function ResearchExplorer() {
  const { sources } = useResearchStore();
  const [expandedTopic, setExpandedTopic] = useState<string | null>(null);

  // Group sources by sub_topic
  const grouped: Record<string, typeof sources> = {};
  sources.forEach((s) => {
    const key = s.sub_topic || "General";
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(s);
  });

  const topics = Object.keys(grouped);

  if (topics.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="glass-card p-6 text-center"
      >
        <p className="text-[var(--color-text-muted)] text-sm">
          Sources will appear here as agents discover them...
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="glass-card p-6"
    >
      <h2 className="text-lg font-semibold text-[var(--color-text-primary)] mb-4">
        🗂️ Research Explorer
      </h2>

      <div className="space-y-2">
        {topics.map((topic, i) => (
          <div key={topic} className="border border-[var(--color-border)] rounded-xl overflow-hidden">
            <button
              onClick={() => setExpandedTopic(expandedTopic === topic ? null : topic)}
              className="w-full flex items-center justify-between p-4 text-left hover:bg-[rgba(139,92,246,0.05)] transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="text-lg">📋</span>
                <div>
                  <p className="text-sm font-medium text-[var(--color-text-primary)] line-clamp-1">
                    {topic}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {grouped[topic].length} source{grouped[topic].length !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>
              <motion.span
                animate={{ rotate: expandedTopic === topic ? 180 : 0 }}
                className="text-[var(--color-text-muted)]"
              >
                ▾
              </motion.span>
            </button>

            <AnimatePresence>
              {expandedTopic === topic && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="px-4 pb-4"
                >
                  <div className="space-y-2 border-t border-[var(--color-border)] pt-3">
                    {grouped[topic].map((src, j) => (
                      <motion.div
                        key={j}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: j * 0.05 }}
                        className="bg-[var(--color-bg-secondary)] rounded-lg p-3"
                      >
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-medium text-[var(--color-accent-cyan)] hover:underline line-clamp-1"
                        >
                          {src.title || src.url}
                        </a>
                        {src.snippet && (
                          <p className="text-xs text-[var(--color-text-muted)] mt-1 line-clamp-2">
                            {src.snippet}
                          </p>
                        )}
                        <p className="text-xs text-[var(--color-text-muted)] mt-1 opacity-60 truncate">
                          {src.url}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
