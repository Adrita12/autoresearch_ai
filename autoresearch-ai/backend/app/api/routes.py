"""REST API routes for research sessions."""

import uuid
import asyncio
import logging
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.models.database import get_db
from app.models.schemas import (
    ResearchSession, ResearchReport, ResearchSource, AgentLog, SessionStatus
)
from app.graph.research_graph import research_graph
from app.api.stream import push_event, cleanup_queue

logger = logging.getLogger(__name__)

router = APIRouter()


# ─── Pydantic Request/Response Models ─────────────────────────────

class StartResearchRequest(BaseModel):
    topic: str
    depth: str = "detailed"  # "quick" or "detailed"


class ResearchSessionResponse(BaseModel):
    id: str
    topic: str
    depth: str
    status: str
    progress: int
    created_at: str
    completed_at: Optional[str] = None

    class Config:
        from_attributes = True


class ResearchReportResponse(BaseModel):
    id: str
    session_id: str
    markdown: Optional[str] = None
    content: Optional[dict] = None

    class Config:
        from_attributes = True


# ─── Helper: Run Graph Pipeline ──────────────────────────────────

def run_research_pipeline(session_id: str, topic: str, depth: str, db_url: str):
    """Run the LangGraph pipeline in a background thread."""
    from app.models.database import SessionLocal

    db = SessionLocal()
    sid = str(session_id)

    try:
        # Update session status
        session = db.query(ResearchSession).filter(ResearchSession.id == session_id).first()
        if not session:
            push_event(sid, {"type": "error", "message": "Session not found"})
            return

        session.status = SessionStatus.PLANNING
        db.commit()

        push_event(sid, {
            "type": "agent_start",
            "agent": "planner",
            "message": "Breaking topic into sub-questions...",
            "progress": 5,
        })

        # Build initial state
        initial_state = {
            "topic": topic,
            "depth": depth,
            "session_id": sid,
            "sub_questions": [],
            "raw_research": {},
            "summaries": {},
            "insights": [],
            "fact_checks": [],
            "report_markdown": "",
            "report_json": {},
            "current_agent": "planner",
            "progress": 0,
            "agent_logs": [],
            "errors": [],
        }

        # Run graph with streaming for step updates
        prev_agent = ""
        final_state = None

        for step in research_graph.stream(initial_state, stream_mode="values"):
            final_state = step
            current_agent = step.get("current_agent", "")
            progress = step.get("progress", 0)

            if current_agent and current_agent != prev_agent:
                # Map agent names to status
                status_map = {
                    "planner": SessionStatus.PLANNING,
                    "researcher": SessionStatus.RESEARCHING,
                    "summarizer": SessionStatus.SUMMARIZING,
                    "insight_generator": SessionStatus.ANALYZING,
                    "fact_checker": SessionStatus.FACT_CHECKING,
                    "report_generator": SessionStatus.GENERATING,
                }

                agent_messages = {
                    "planner": "Breaking topic into sub-questions...",
                    "researcher": "Searching the web for information...",
                    "summarizer": "Condensing research findings...",
                    "insight_generator": "Generating strategic insights...",
                    "fact_checker": "Validating claims and data...",
                    "report_generator": "Writing the final report...",
                }

                session.status = status_map.get(current_agent, SessionStatus.RESEARCHING)
                session.progress = progress
                db.commit()

                # Push SSE event
                push_event(sid, {
                    "type": "agent_start",
                    "agent": current_agent,
                    "message": agent_messages.get(current_agent, f"{current_agent} processing..."),
                    "progress": progress,
                })

                # Push agent logs if available
                for log in step.get("agent_logs", []):
                    if log.get("agent") == current_agent:
                        push_event(sid, {
                            "type": "agent_thought",
                            "agent": current_agent,
                            "thought": log.get("thought", ""),
                            "data": log.get("output"),
                        })

                prev_agent = current_agent

        if final_state is None:
            raise Exception("Graph produced no output")

        # Persist results to database
        _persist_results(db, session, final_state)

        # Final completion event
        push_event(sid, {
            "type": "complete",
            "message": "Research complete!",
            "progress": 100,
            "report_preview": (final_state.get("report_markdown", ""))[:500],
        })

    except Exception as e:
        logger.error(f"Pipeline failed for session {sid}: {e}", exc_info=True)
        session = db.query(ResearchSession).filter(ResearchSession.id == session_id).first()
        if session:
            session.status = SessionStatus.FAILED
            db.commit()
        push_event(sid, {
            "type": "error",
            "message": f"Research failed: {str(e)}",
            "progress": 0,
        })
    finally:
        db.close()
        # Delay cleanup to let SSE drain
        import time
        time.sleep(2)
        cleanup_queue(sid)


def _persist_results(db: Session, session: ResearchSession, state: dict):
    """Save final results to the database."""
    # Update session
    session.status = SessionStatus.COMPLETED
    session.progress = 100
    session.completed_at = datetime.now(timezone.utc)

    # Save report
    report = ResearchReport(
        session_id=session.id,
        markdown=state.get("report_markdown", ""),
        content=state.get("report_json", {}),
    )
    db.add(report)

    # Save sources
    raw_research = state.get("raw_research", {})
    for question, sources in raw_research.items():
        for src in sources[:10]:  # Limit to top 10 per sub-topic
            source = ResearchSource(
                session_id=session.id,
                sub_topic=question[:500],
                url=src.get("url", ""),
                title=src.get("title", "")[:1000],
                snippet=src.get("snippet", ""),
                relevance_score=src.get("relevance_score"),
            )
            db.add(source)

    # Save agent logs
    for log in state.get("agent_logs", []):
        agent_log = AgentLog(
            session_id=session.id,
            agent_name=log.get("agent", "unknown"),
            input_data=None,
            output_data=log.get("output"),
            thought=log.get("thought", ""),
        )
        db.add(agent_log)

    db.commit()


# ─── REST Endpoints ───────────────────────────────────────────────

@router.post("/api/research/start", response_model=ResearchSessionResponse)
def start_research(req: StartResearchRequest, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    """Start a new research session."""
    session = ResearchSession(
        topic=req.topic,
        depth=req.depth,
        status=SessionStatus.PENDING,
        progress=0,
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    sid = str(session.id)

    # Run pipeline in background
    background_tasks.add_task(
        run_research_pipeline,
        session.id,
        req.topic,
        req.depth,
        "",
    )

    return ResearchSessionResponse(
        id=sid,
        topic=session.topic,
        depth=session.depth,
        status=session.status,
        progress=0,
        created_at=session.created_at.isoformat(),
    )


@router.get("/api/research/{session_id}", response_model=dict)
def get_research_session(session_id: str, db: Session = Depends(get_db)):
    """Get a research session with its report."""
    session = db.query(ResearchSession).filter(
        ResearchSession.id == session_id
    ).first()

    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    result = {
        "id": str(session.id),
        "topic": session.topic,
        "depth": session.depth,
        "status": session.status,
        "progress": session.progress,
        "created_at": session.created_at.isoformat(),
        "completed_at": session.completed_at.isoformat() if session.completed_at else None,
    }

    # Include report if available
    if session.report:
        result["report"] = {
            "markdown": session.report.markdown,
            "content": session.report.content,
        }

    # Include sources
    result["sources"] = [
        {
            "sub_topic": s.sub_topic,
            "url": s.url,
            "title": s.title,
            "snippet": s.snippet,
        }
        for s in session.sources
    ]

    return result


@router.get("/api/research/history/list")
def list_research_sessions(db: Session = Depends(get_db)):
    """List all research sessions."""
    sessions = db.query(ResearchSession).order_by(
        ResearchSession.created_at.desc()
    ).limit(50).all()

    return [
        {
            "id": str(s.id),
            "topic": s.topic,
            "depth": s.depth,
            "status": s.status,
            "progress": s.progress,
            "created_at": s.created_at.isoformat(),
            "completed_at": s.completed_at.isoformat() if s.completed_at else None,
        }
        for s in sessions
    ]


@router.get("/api/research/{session_id}/export/markdown")
def export_markdown(session_id: str, db: Session = Depends(get_db)):
    """Export research report as Markdown."""
    session = db.query(ResearchSession).filter(
        ResearchSession.id == session_id
    ).first()

    if not session or not session.report:
        raise HTTPException(status_code=404, detail="Report not found")

    from fastapi.responses import PlainTextResponse
    return PlainTextResponse(
        content=session.report.markdown,
        media_type="text/markdown",
        headers={"Content-Disposition": f"attachment; filename=research_{session_id[:8]}.md"},
    )
