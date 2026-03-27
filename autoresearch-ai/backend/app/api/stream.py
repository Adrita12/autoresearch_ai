"""SSE streaming endpoint for real-time agent updates."""

import json
import asyncio
import logging
from typing import AsyncGenerator
from fastapi import APIRouter
from sse_starlette.sse import EventSourceResponse

logger = logging.getLogger(__name__)

router = APIRouter()

# In-memory event queues per session (keyed by session_id)
_event_queues: dict[str, asyncio.Queue] = {}


def get_event_queue(session_id: str) -> asyncio.Queue:
    """Get or create an event queue for a session."""
    if session_id not in _event_queues:
        _event_queues[session_id] = asyncio.Queue()
    return _event_queues[session_id]


def push_event(session_id: str, event: dict):
    """Push an event to the session's queue (called from sync agent code)."""
    queue = get_event_queue(session_id)
    try:
        queue.put_nowait(event)
    except asyncio.QueueFull:
        logger.warning(f"Event queue full for session {session_id}")


def cleanup_queue(session_id: str):
    """Remove the event queue for a completed session."""
    _event_queues.pop(session_id, None)


async def event_generator(session_id: str) -> AsyncGenerator[dict, None]:
    """Generate SSE events from the session queue."""
    queue = get_event_queue(session_id)

    while True:
        try:
            # Wait for next event with timeout
            event = await asyncio.wait_for(queue.get(), timeout=60.0)

            yield {
                "event": event.get("type", "update"),
                "data": json.dumps(event),
            }

            # Stop streaming when research is complete
            if event.get("type") == "complete" or event.get("type") == "error":
                break
        except asyncio.TimeoutError:
            # Send heartbeat to keep connection alive
            yield {
                "event": "heartbeat",
                "data": json.dumps({"type": "heartbeat"}),
            }


@router.get("/api/research/{session_id}/stream")
async def stream_research(session_id: str):
    """SSE endpoint — streams real-time agent updates to the frontend."""
    return EventSourceResponse(
        event_generator(session_id),
        media_type="text/event-stream",
    )
