"""LangGraph StateGraph — wires all agents into a research pipeline."""

import logging
from langgraph.graph import StateGraph, START, END
from app.agents.state import ResearchState
from app.agents.planner import planner_node
from app.agents.researcher import researcher_node
from app.agents.summarizer import summarizer_node
from app.agents.insight import insight_node
from app.agents.fact_checker import fact_checker_node
from app.agents.report import report_node

logger = logging.getLogger(__name__)


def build_research_graph() -> StateGraph:
    """
    Build the complete research pipeline graph.

    Flow:
        START → planner → researcher → summarizer → insight_generator
              → fact_checker → report_generator → END
    """
    graph = StateGraph(ResearchState)

    # Add all agent nodes
    graph.add_node("planner", planner_node)
    graph.add_node("researcher", researcher_node)
    graph.add_node("summarizer", summarizer_node)
    graph.add_node("insight_generator", insight_node)
    graph.add_node("fact_checker", fact_checker_node)
    graph.add_node("report_generator", report_node)

    # Wire the edges: linear pipeline
    graph.add_edge(START, "planner")
    graph.add_edge("planner", "researcher")
    graph.add_edge("researcher", "summarizer")
    graph.add_edge("summarizer", "insight_generator")
    graph.add_edge("insight_generator", "fact_checker")
    graph.add_edge("fact_checker", "report_generator")
    graph.add_edge("report_generator", END)

    return graph.compile()


# Pre-compiled graph instance
research_graph = build_research_graph()
