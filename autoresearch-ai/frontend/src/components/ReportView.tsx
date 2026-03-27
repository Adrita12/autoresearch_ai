"use client";

import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { useResearchStore } from "@/stores/researchStore";
import { getMarkdownExportUrl } from "@/lib/api";

export default function ReportView() {
  const { reportMarkdown, sessionId, status } = useResearchStore();

  if (!reportMarkdown) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="glass-card p-8 text-center"
      >
        <div className="text-5xl mb-4">📄</div>
        <h3 className="text-lg font-medium text-[var(--color-text-secondary)] mb-2">
          Your Research Report
        </h3>
        <p className="text-sm text-[var(--color-text-muted)]">
          {status === "idle"
            ? "Enter a topic and start research to generate a report"
            : "Report will appear here once all agents complete..."}
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card"
    >
      {/* Header bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border)]">
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">📄 Research Report</h2>
        <div className="flex gap-2">
          {sessionId && (
            <a
              href={getMarkdownExportUrl(sessionId)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary text-xs flex items-center gap-1"
            >
              📥 Export Markdown
            </a>
          )}
          <button
            onClick={() => {
              if (reportMarkdown) {
                navigator.clipboard.writeText(reportMarkdown);
              }
            }}
            className="btn-secondary text-xs flex items-center gap-1"
          >
            📋 Copy
          </button>
        </div>
      </div>

      {/* Report content */}
      <div className="p-6 md:p-8 max-w-none">
        <div className="markdown-body">
          <ReactMarkdown>{reportMarkdown}</ReactMarkdown>
        </div>
      </div>
    </motion.div>
  );
}
