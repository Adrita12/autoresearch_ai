import { useEffect, useRef, useCallback } from "react";
import { getStreamUrl } from "@/lib/api";
import { useResearchStore, AgentEvent } from "@/stores/researchStore";

/**
 * SSE hook that connects to the research stream and pushes events into the store.
 */
export function useResearchStream() {
  const eventSourceRef = useRef<EventSource | null>(null);
  const { sessionId, isStreaming, pushEvent } = useResearchStore();

  const connect = useCallback(
    (sid: string) => {
      // Close existing connection
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      const url = getStreamUrl(sid);
      const es = new EventSource(url);
      eventSourceRef.current = es;

      const handleEvent = (e: MessageEvent) => {
        try {
          const event: AgentEvent = JSON.parse(e.data);
          if (event.type !== "heartbeat") {
            pushEvent(event);
          }
        } catch (err) {
          console.error("Failed to parse SSE event:", err);
        }
      };

      // Listen to all event types
      es.addEventListener("agent_start", handleEvent);
      es.addEventListener("agent_thought", handleEvent);
      es.addEventListener("complete", handleEvent);
      es.addEventListener("error", handleEvent);
      es.addEventListener("update", handleEvent);

      // Fallback onmessage for unnamed events
      es.onmessage = handleEvent;

      es.onerror = () => {
        console.warn("SSE connection error, closing...");
        es.close();
        eventSourceRef.current = null;
      };
    },
    [pushEvent]
  );

  // Auto-connect when sessionId changes
  useEffect(() => {
    if (sessionId && isStreaming) {
      connect(sessionId);
    }

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [sessionId, isStreaming, connect]);

  return { connect };
}
