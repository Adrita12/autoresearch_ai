"""Planner Agent — breaks a research topic into structured sub-questions."""

import json
import logging
from app.agents.state import ResearchState
from langchain_google_genai import ChatGoogleGenerativeAI
from app.config import settings

logger = logging.getLogger(__name__)


def create_planner_agent():
    """Create the Gemini LLM instance for the planner."""
    return ChatGoogleGenerativeAI(
        model=settings.GEMINI_MODEL,
        temperature=0.3,
    )


def planner_node(state: ResearchState) -> dict:
    """
    Takes a topic and depth, returns structured sub-questions for research.

    Emits: sub_questions, current_agent, progress, agent_logs
    """
    topic = state["topic"]
    depth = state.get("depth", "detailed")

    max_questions = 4 if depth == "quick" else 8

    llm = create_planner_agent()

    prompt = f"""You are a research planning expert. Given a research topic, break it down into {max_questions} focused sub-questions that would comprehensively cover the topic.

Research Topic: "{topic}"
Research Depth: {depth}

Return a JSON array of strings, where each string is a specific sub-question.
Focus on these categories:
- Market size and growth
- Key players and competitors
- Current trends and innovations
- Risks and challenges
- Opportunities and future outlook
- Regulatory/policy landscape
- Technology and infrastructure
- Consumer/user behavior

Return ONLY a valid JSON array, no other text. Example:
["What is the current market size of X?", "Who are the key players in X?"]
"""

    try:
        response = llm.invoke(prompt)
        content = response.content.strip()

        # Parse JSON from response, handling markdown code blocks
        if content.startswith("```"):
            content = content.split("\n", 1)[1].rsplit("```", 1)[0].strip()

        sub_questions = json.loads(content)

        if not isinstance(sub_questions, list):
            sub_questions = [content]

        sub_questions = sub_questions[:max_questions]

        logger.info(f"Planner generated {len(sub_questions)} sub-questions for: {topic}")

        return {
            "sub_questions": sub_questions,
            "current_agent": "planner",
            "progress": 10,
            "agent_logs": [{
                "agent": "planner",
                "thought": f"Breaking topic into {len(sub_questions)} research areas",
                "output": sub_questions,
            }],
        }
    except Exception as e:
        logger.error(f"Planner failed: {e}")
        # Fallback sub-questions
        fallback = [
            f"What is the current state of {topic}?",
            f"Who are the key players in {topic}?",
            f"What are the major trends in {topic}?",
            f"What are the risks and challenges in {topic}?",
        ]
        return {
            "sub_questions": fallback,
            "current_agent": "planner",
            "progress": 10,
            "agent_logs": [{
                "agent": "planner",
                "thought": f"Used fallback questions due to error: {str(e)}",
                "output": fallback,
            }],
            "errors": [f"Planner error (used fallback): {str(e)}"],
        }
