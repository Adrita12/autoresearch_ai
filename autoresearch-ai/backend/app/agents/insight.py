"""Insight Generator Agent — cross-references summaries to produce trends, comparisons, and analysis."""

import json
import logging
from app.agents.state import ResearchState
from langchain_google_genai import ChatGoogleGenerativeAI
from app.config import settings

logger = logging.getLogger(__name__)


def insight_node(state: ResearchState) -> dict:
    """
    Analyzes summaries to extract trends, comparisons, opinions, and chart-ready data.

    Emits: insights, current_agent, progress, agent_logs
    """
    summaries = state.get("summaries", {})
    topic = state["topic"]

    llm = ChatGoogleGenerativeAI(
        model=settings.GEMINI_MODEL,
        temperature=0.4,
    )

    # Build combined summary context
    summary_text = ""
    for q, s in summaries.items():
        summary_text += f"\n## {q}\n{s}\n"

    prompt = f"""You are a strategic research analyst. Given the following research summaries, generate deep insights.

Research Topic: "{topic}"

Summaries:
{summary_text}

Generate insights in the following JSON format:
{{
  "key_trends": [
    {{"trend": "description", "evidence": "supporting data", "impact": "high/medium/low"}}
  ],
  "comparisons": [
    {{"items": ["A", "B"], "dimension": "what is compared", "finding": "result"}}
  ],
  "opportunities": [
    {{"opportunity": "description", "rationale": "why", "timeframe": "short/medium/long"}}
  ],
  "risks": [
    {{"risk": "description", "severity": "high/medium/low", "mitigation": "suggestion"}}
  ],
  "data_points": [
    {{"metric": "name", "value": "number/text", "source": "where from", "year": "when"}}
  ],
  "strategic_opinion": "A 2-3 sentence strategic take on the topic"
}}

Return ONLY valid JSON, no markdown code blocks.
"""

    try:
        response = llm.invoke(prompt)
        content = response.content.strip()

        # Handle markdown code blocks
        if content.startswith("```"):
            content = content.split("\n", 1)[1].rsplit("```", 1)[0].strip()

        insights_data = json.loads(content)

        return {
            "insights": [insights_data],
            "current_agent": "insight_generator",
            "progress": 65,
            "agent_logs": [{
                "agent": "insight_generator",
                "thought": f"Generated {len(insights_data.get('key_trends', []))} trends, "
                          f"{len(insights_data.get('data_points', []))} data points",
                "output": {
                    "trends_count": len(insights_data.get("key_trends", [])),
                    "data_points_count": len(insights_data.get("data_points", [])),
                },
            }],
        }
    except Exception as e:
        logger.error(f"Insight generator failed: {e}")
        fallback = {
            "key_trends": [],
            "comparisons": [],
            "opportunities": [],
            "risks": [],
            "data_points": [],
            "strategic_opinion": f"Analysis could not be completed due to: {str(e)}",
        }
        return {
            "insights": [fallback],
            "current_agent": "insight_generator",
            "progress": 65,
            "agent_logs": [{
                "agent": "insight_generator",
                "thought": f"Error generating insights: {str(e)}",
                "output": {"error": str(e)},
            }],
            "errors": [f"Insight generator error: {str(e)}"],
        }
