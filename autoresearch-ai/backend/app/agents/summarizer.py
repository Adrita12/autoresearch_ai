"""Summarizer Agent — condenses raw research into clean summaries per sub-topic."""

import json
import logging
from app.agents.state import ResearchState
from langchain_google_genai import ChatGoogleGenerativeAI
from app.config import settings

logger = logging.getLogger(__name__)


def summarizer_node(state: ResearchState) -> dict:
    """
    Takes raw research data, produces clean summaries per sub-question.

    Emits: summaries, current_agent, progress, agent_logs
    """
    raw_research = state.get("raw_research", {})
    topic = state["topic"]

    llm = ChatGoogleGenerativeAI(
        model=settings.GEMINI_MODEL,
        temperature=0.2,
    )

    summaries = {}
    all_logs = []

    for question, sources in raw_research.items():
        # Build context from sources
        source_text = ""
        for i, src in enumerate(sources[:6]):
            source_text += f"\n[Source {i+1}] {src.get('title', 'No title')}\n"
            source_text += f"URL: {src.get('url', '')}\n"
            if src.get("full_content"):
                source_text += f"Content: {src['full_content'][:2000]}\n"
            else:
                source_text += f"Snippet: {src.get('snippet', '')}\n"

        prompt = f"""You are a research summarizer. Given the following research sources about a specific sub-topic, produce a clean, factual summary.

Main Topic: "{topic}"
Sub-Question: "{question}"

Sources:
{source_text}

Instructions:
1. Synthesize key information from all sources
2. Remove noise and redundancy
3. Extract specific data points (numbers, dates, names)
4. Keep the summary focused and factual
5. Note any conflicting information between sources

Return a concise summary (200-400 words). Write in professional, analytical tone.
"""

        try:
            response = llm.invoke(prompt)
            summary = response.content.strip()
            summaries[question] = summary

            all_logs.append({
                "agent": "summarizer",
                "thought": f"Summarized {len(sources)} sources for: {question[:60]}",
                "output": {"question": question, "summary_length": len(summary)},
            })
        except Exception as e:
            logger.error(f"Summarizer failed for '{question}': {e}")
            summaries[question] = f"Summary unavailable due to error: {str(e)}"
            all_logs.append({
                "agent": "summarizer",
                "thought": f"Error summarizing: {str(e)}",
                "output": {"question": question, "error": str(e)},
            })

    return {
        "summaries": summaries,
        "current_agent": "summarizer",
        "progress": 50,
        "agent_logs": all_logs,
    }
