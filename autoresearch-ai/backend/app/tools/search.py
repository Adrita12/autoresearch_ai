"""DuckDuckGo search tool for the research agent."""

from duckduckgo_search import DDGS
import logging

logger = logging.getLogger(__name__)


def search_web(query: str, max_results: int = 8) -> list[dict]:
    """
    Search the web using DuckDuckGo and return structured results.

    Args:
        query: Search query string
        max_results: Maximum number of results to return

    Returns:
        List of dicts with keys: title, url, snippet
    """
    try:
        with DDGS() as ddgs:
            results = list(ddgs.text(query, max_results=max_results))
            return [
                {
                    "title": r.get("title", ""),
                    "url": r.get("href", ""),
                    "snippet": r.get("body", ""),
                }
                for r in results
            ]
    except Exception as e:
        logger.error(f"DuckDuckGo search failed for '{query}': {e}")
        return []


def search_news(query: str, max_results: int = 5) -> list[dict]:
    """Search DuckDuckGo news for the query."""
    try:
        with DDGS() as ddgs:
            results = list(ddgs.news(query, max_results=max_results))
            return [
                {
                    "title": r.get("title", ""),
                    "url": r.get("url", ""),
                    "snippet": r.get("body", ""),
                    "date": r.get("date", ""),
                    "source": r.get("source", ""),
                }
                for r in results
            ]
    except Exception as e:
        logger.error(f"DuckDuckGo news search failed for '{query}': {e}")
        return []
