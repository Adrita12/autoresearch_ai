"""Web scraping tool for extracting content from URLs."""

import httpx
from bs4 import BeautifulSoup
import logging

logger = logging.getLogger(__name__)


async def scrape_url(url: str, timeout: float = 10.0) -> str:
    """
    Scrape text content from a URL.

    Args:
        url: The URL to scrape
        timeout: Request timeout in seconds

    Returns:
        Extracted text content, truncated to ~4000 chars
    """
    try:
        async with httpx.AsyncClient(
            follow_redirects=True,
            timeout=timeout,
            headers={"User-Agent": "AutoResearch-AI/1.0 (Research Bot)"}
        ) as client:
            response = await client.get(url)
            response.raise_for_status()

            soup = BeautifulSoup(response.text, "html.parser")

            # Remove script, style, nav, footer elements
            for tag in soup(["script", "style", "nav", "footer", "header", "aside"]):
                tag.decompose()

            text = soup.get_text(separator="\n", strip=True)

            # Clean up whitespace
            lines = [line.strip() for line in text.splitlines() if line.strip()]
            clean_text = "\n".join(lines)

            # Truncate to avoid token limits
            return clean_text[:4000]

    except Exception as e:
        logger.warning(f"Failed to scrape {url}: {e}")
        return ""
