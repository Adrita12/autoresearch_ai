"""Shared LangGraph state schema for the research pipeline."""

from typing import Annotated, TypedDict
from operator import add


def replace_value(existing, new):
    """Reducer that replaces the old value with the new one."""
    return new


def merge_dict(existing, new):
    """Reducer that merges dictionaries."""
    if existing is None:
        return new
    merged = {**existing}
    merged.update(new)
    return merged


class ResearchState(TypedDict):
    """Central state flowing through the research graph."""

    # Input
    topic: Annotated[str, replace_value]
    depth: Annotated[str, replace_value]  # "quick" or "detailed"
    session_id: Annotated[str, replace_value]

    # Planner output
    sub_questions: Annotated[list[str], replace_value]

    # Research output: {sub_question: [{title, url, snippet, content}]}
    raw_research: Annotated[dict, merge_dict]

    # Summarizer output: {sub_question: summary_text}
    summaries: Annotated[dict, merge_dict]

    # Insight output
    insights: Annotated[list[dict], replace_value]

    # Fact-checker output
    fact_checks: Annotated[list[dict], replace_value]

    # Report output
    report_markdown: Annotated[str, replace_value]
    report_json: Annotated[dict, replace_value]

    # Tracking
    current_agent: Annotated[str, replace_value]
    progress: Annotated[int, replace_value]
    agent_logs: Annotated[list[dict], add]
    errors: Annotated[list[str], add]
