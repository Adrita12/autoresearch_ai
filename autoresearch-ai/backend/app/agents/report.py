"""Report Generator Agent — produces the final structured research report."""

import json
import logging
from app.agents.state import ResearchState
from langchain_google_genai import ChatGoogleGenerativeAI
from app.config import settings

logger = logging.getLogger(__name__)


def report_node(state: ResearchState) -> dict:
    """
    Generates a polished Markdown research report with citations.

    Emits: report_markdown, report_json, current_agent, progress, agent_logs
    """
    topic = state["topic"]
    summaries = state.get("summaries", {})
    insights = state.get("insights", [{}])
    fact_checks = state.get("fact_checks", [])
    raw_research = state.get("raw_research", {})

    llm = ChatGoogleGenerativeAI(
        model=settings.GEMINI_MODEL,
        temperature=0.3,
    )

    # Collect all unique sources for citations
    all_sources = []
    seen_urls = set()
    for q, sources in raw_research.items():
        for src in sources:
            url = src.get("url", "")
            if url and url not in seen_urls:
                seen_urls.add(url)
                all_sources.append({
                    "index": len(all_sources) + 1,
                    "title": src.get("title", "Unknown"),
                    "url": url,
                })

    # Limit to top 20 sources
    citation_sources = all_sources[:20]
    citations_text = "\n".join(
        [f"[{s['index']}] {s['title']} - {s['url']}" for s in citation_sources]
    )

    summary_text = "\n\n".join([f"### {q}\n{s}" for q, s in summaries.items()])
    insights_data = insights[0] if insights else {}
    insights_text = json.dumps(insights_data, indent=2)[:4000]
    fact_checks_text = json.dumps(fact_checks[:8], indent=2)[:2000]

    prompt = f"""You are a professional research report writer. Create a comprehensive, well-structured research report.

Topic: "{topic}"

Research Summaries:
{summary_text}

Insights:
{insights_text}

Fact Check Results:
{fact_checks_text}

Available Sources for Citations:
{citations_text}

Write a professional research report in Markdown with these sections:

# {topic} — Research Report

## Executive Summary
(3-4 paragraphs summarizing the entire research)

## Key Insights
(Bullet points of the most important findings)

## Detailed Findings
(Organized by sub-topic, each with data and analysis)

## Market Data & Trends
(Key metrics, numbers, growth rates — use tables where appropriate)

## Risk Assessment
(Identified risks with severity levels)

## Opportunities
(Growth opportunities and strategic recommendations)

## Conclusion
(Strategic outlook and final thoughts)

## Sources
(Numbered references using [1], [2], etc. format)

IMPORTANT:
- Use citations like [1], [2] throughout the report referencing the sources
- Include data tables in markdown format where applicable
- Write in professional, analytical tone
- Make it comprehensive (800-1200 words)
"""

    try:
        response = llm.invoke(prompt)
        report_md = response.content.strip()

        # Build report JSON
        report_json = {
            "topic": topic,
            "sections": _parse_sections(report_md),
            "sources": citation_sources,
            "insights": insights_data,
            "fact_checks": fact_checks,
            "metadata": {
                "sub_topics_count": len(summaries),
                "sources_count": len(citation_sources),
                "fact_checks_count": len(fact_checks),
            },
        }

        return {
            "report_markdown": report_md,
            "report_json": report_json,
            "current_agent": "report_generator",
            "progress": 100,
            "agent_logs": [{
                "agent": "report_generator",
                "thought": f"Generated report with {len(citation_sources)} citations, "
                          f"{len(report_md)} chars",
                "output": {
                    "report_length": len(report_md),
                    "sources_cited": len(citation_sources),
                },
            }],
        }
    except Exception as e:
        logger.error(f"Report generator failed: {e}")
        fallback_md = f"# {topic}\n\nReport generation failed: {str(e)}\n\n## Raw Summaries\n\n{summary_text}"
        return {
            "report_markdown": fallback_md,
            "report_json": {"topic": topic, "error": str(e)},
            "current_agent": "report_generator",
            "progress": 100,
            "agent_logs": [{
                "agent": "report_generator",
                "thought": f"Error generating report: {str(e)}",
                "output": {"error": str(e)},
            }],
            "errors": [f"Report generator error: {str(e)}"],
        }


def _parse_sections(markdown: str) -> list[dict]:
    """Parse markdown into sections for structured access."""
    sections = []
    current_title = ""
    current_content = []

    for line in markdown.split("\n"):
        if line.startswith("## "):
            if current_title:
                sections.append({
                    "title": current_title,
                    "content": "\n".join(current_content).strip(),
                })
            current_title = line[3:].strip()
            current_content = []
        elif line.startswith("# ") and not current_title:
            continue  # Skip the main title
        else:
            current_content.append(line)

    if current_title:
        sections.append({
            "title": current_title,
            "content": "\n".join(current_content).strip(),
        })

    return sections
