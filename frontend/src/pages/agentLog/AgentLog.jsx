import { useEffect, useState } from "react";
import "./agentLog.css";
import API_URL from "../../services/api";

function AgentLog() {

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {

    async function fetchLogs() {

      try {

        const response = await fetch(`${API_URL}/api/audit`);
        const data = await response.json();

        setLogs(data);

      } catch (error) {

        console.log("Failed to fetch audit logs:", error);

      } finally {

        setLoading(false);

      }

    }

    fetchLogs();

  }, []);


  function formatTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString("en-IN");
  }


  function resultLabel(result) {
    if (result === "shown" || result === "success" || result === "order_created") {
      return "success";
    }
    if (result === "no_suggestion" || result === "cancelled") {
      return "neutral";
    }
    return "failure";
  }


  if (loading) {
    return (
      <section className="agent-log-section">
        <h1>AI Agent Activity</h1>
        <p>Loading...</p>
      </section>
    );
  }


  return (
    <section className="agent-log-section">

      <h1>AI Agent Activity</h1>
      <p className="agent-log-subtitle">
        Every recommendation and payment decision the agent has made, with
        the reasoning and bounds behind each one.
      </p>

      {logs.length === 0 && (
        <p>No activity logged yet. Add something to your cart or make a test payment to see entries here.</p>
      )}

      <div className="agent-log-list">
        {logs.map((log) => (
          <div
            key={log._id}
            className={`agent-log-entry agent-log-${resultLabel(log.result)}`}
          >

            <div className="agent-log-entry-header">
              <span className="agent-log-action">
                {log.action === "upsell" ? "Upsell Suggestion" : "Payment Event"}
              </span>

              <span className="agent-log-result">
                {log.result}
              </span>
            </div>

            {log.input && (
              <p className="agent-log-line">
                <strong>Input:</strong> {JSON.stringify(log.input)}
              </p>
            )}

            {log.decision && (
              <p className="agent-log-line">
                <strong>Decision:</strong> {JSON.stringify(log.decision)}
              </p>
            )}

            {log.reason && (
              <p className="agent-log-line">
                <strong>Reason:</strong> {log.reason}
              </p>
            )}

            {log.constraints && (
              <p className="agent-log-line">
                <strong>Constraints:</strong> {JSON.stringify(log.constraints)}
              </p>
            )}

            <p className="agent-log-time">
              {formatTime(log.createdAt)}
            </p>

          </div>
        ))}
      </div>

    </section>
  );
}

export default AgentLog;