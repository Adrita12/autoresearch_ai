"""Research Agent — searches the web and scrapes content for each sub-question."""

import asyncio
import logging
from app.agents.state import ResearchState
from app.tools.search import search_web, search_news
from app.tools.scraper import scrape_url

logger = logging.getLogger(__name__)


def researcher_node(state: ResearchState) -> dict:
    """
    Takes sub-questions, performs web search + scraping for each.

    Emits: raw_research, current_agent, progress, agent_logs
    """
    sub_questions = state.get("sub_questions", [])
    depth = state.get("depth", "detailed")

    max_results_per_q = 5 if depth == "quick" else 8
    raw_research = {}
    all_logs = []

    for i, question in enumerate(sub_questions):
        logger.info(f"Researching [{i+1}/{len(sub_questions)}]: {question}")

        # Web search
        web_results = search_web(question, max_results=max_results_per_q)

        # News search for fresh data
        news_results = search_news(question, max_results=3)

        # Combine results
        combined = []
        seen_urls = set()

        for r in web_results + news_results:
            url = r.get("url", "")
            if url and url not in seen_urls:
                seen_urls.add(url)
                combined.append({
                    "title": r.get("title", ""),
                    "url": url,
                    "snippet": r.get("snippet", ""),
                    "source": r.get("source", "web"),
                    "date": r.get("date", ""),
                })

        # Scrape top 2-3 URLs for deeper content (async)
        if depth == "detailed" and combined:
            urls_to_scrape = [r["url"] for r in combined[:3] if r["url"]]
            try:
                loop = asyncio.new_event_loop()
                scraped = loop.run_until_complete(
                    asyncio.gather(*[scrape_url(u) for u in urls_to_scrape], return_exceptions=True)
                )
                loop.close()

                for j, content in enumerate(scraped):
                    if isinstance(content, str) and content and j < len(combined):
                        combined[j]["full_content"] = content[:3000]
            except Exception as e:
                logger.warning(f"Scraping failed: {e}")

        raw_research[question] = combined

        all_logs.append({
            "agent": "researcher",
            "thought": f"Found {len(combined)} sources for: {question[:80]}",
            "output": {"question": question, "source_count": len(combined)},
        })

    progress_val = 35 if depth == "quick" else 30

    return {
        "raw_research": raw_research,
        "current_agent": "researcher",
        "progress": progress_val,
        "agent_logs": all_logs,
    }
