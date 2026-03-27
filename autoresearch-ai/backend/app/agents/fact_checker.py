"""Fact Checker Agent — validates claims against sources and flags weak data."""

import json
import logging
from app.agents.state import ResearchState
from langchain_google_genai import ChatGoogleGenerativeAI
from app.config import settings

logger = logging.getLogger(__name__)


def fact_checker_node(state: ResearchState) -> dict:
    """
    Validates claims from insights and summaries, assigns confidence scores.

    Emits: fact_checks, current_agent, progress, agent_logs
    """
    summaries = state.get("summaries", {})
    insights = state.get("insights", [{}])
    topic = state["topic"]

    llm = ChatGoogleGenerativeAI(
        model=settings.GEMINI_MODEL,
        temperature=0.1,
    )

    # Collect all claims
    summary_text = "\n".join([f"- {q}: {s[:300]}" for q, s in summaries.items()])

    insights_data = insights[0] if insights else {}
    insights_text = json.dumps(insights_data, indent=2)[:3000]

    prompt = f"""You are a rigorous fact-checker. Review the following research findings and validate them.

Topic: "{topic}"

Summaries:
{summary_text}

Insights:
{insights_text}

For each major claim or data point, provide:
1. The claim
2. Confidence level (high/medium/low)
3. Verification status (verified/unverified/conflicting)
4. Reasoning

Return a JSON array:
[
  {{
    "claim": "The specific claim",
    "confidence": "high",
    "status": "verified",
    "reason": "Why this confidence level",
    "source_quality": "strong/moderate/weak"
  }}
]

Focus on the 5-8 most important claims. Return ONLY valid JSON array, no markdown.
"""

    try:
        response = llm.invoke(prompt)
        content = response.content.strip()

        if content.startswith("```"):
            content = content.split("\n", 1)[1].rsplit("```", 1)[0].strip()

        fact_checks = json.loads(content)

        if not isinstance(fact_checks, list):
            fact_checks = [fact_checks]

        verified = sum(1 for f in fact_checks if f.get("status") == "verified")
        total = len(fact_checks)

        return {
            "fact_checks": fact_checks,
            "current_agent": "fact_checker",
            "progress": 80,
            "agent_logs": [{
                "agent": "fact_checker",
                "thought": f"Checked {total} claims: {verified} verified, {total - verified} need caution",
                "output": {"total": total, "verified": verified},
            }],
        }
    except Exception as e:
        logger.error(f"Fact checker failed: {e}")
        return {
            "fact_checks": [],
            "current_agent": "fact_checker",
            "progress": 80,
            "agent_logs": [{
                "agent": "fact_checker",
                "thought": f"Error during fact-checking: {str(e)}",
                "output": {"error": str(e)},
            }],
            "errors": [f"Fact checker error: {str(e)}"],
        }
