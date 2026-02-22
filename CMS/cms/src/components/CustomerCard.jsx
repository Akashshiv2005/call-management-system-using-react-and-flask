import { useState } from "react";
import ActiveCallPanel from "./ActiveCallPanel";
import "./CustomerCard.css";

const CustomerCard = ({ data, onSave }) => {
  const [status, setStatus] = useState(data.status || "Pending");
  const [callDuration, setCallDuration] = useState("");
  const [feedback, setFeedback] = useState("");
  const [saved, setSaved] = useState(false);
  const [activeCall, setActiveCall] = useState(false);

  const STATUS_COLOR = {
    Pending: "#f59e0b",
    Willing: "#10b981",
    "Not Interested": "#ef4444",
    "Not Reachable": "#8b5cf6",
  };
  const accent = STATUS_COLOR[status] || "#f59e0b";

  const handleSave = () => {
    if (status !== "Pending") {
      onSave(data, status, callDuration, feedback);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  // Called when ActiveCallPanel ends the call
  const handleEndCall = ({ duration, disposition, notes }) => {
    setActiveCall(false);
    setCallDuration(duration);
    setFeedback(notes || feedback);

    // Map disposition → status
    const map = {
      Interested: "Willing",
      "Not Interested": "Not Interested",
      "Call Back": "Pending",
      "Wrong Number": "Not Interested",
      "No Answer": "Not Reachable",
      Voicemail: "Not Reachable",
    };

    const finalStatus = map[disposition] || "Willing";
    setStatus(finalStatus);

    // Auto-save logic
    if (finalStatus !== "Pending") {
      onSave(data, finalStatus, duration, notes || feedback);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  return (
    <>
      {/* Active call overlay */}
      {activeCall && (
        <ActiveCallPanel customer={data} onEndCall={handleEndCall} />
      )}

      <div className="cc-card">
        {/* Header */}
        <div className="cc-header">
          <div className="cc-avatar">{data.name[0]}</div>
          <div className="cc-info">
            <div className="cc-name">{data.name}</div>
            <div className="cc-date">
              📅 {data.assigned_date
                ? new Date(data.assigned_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                : "Just Now"}
            </div>
          </div>
          <span className="badge" style={{ background: 'var(--primary-bg)', color: 'var(--primary-light)' }}>
            {status}
          </span>
        </div>

        {/* Action buttons */}
        <div className="cc-actions">
          <button
            className="cc-btn cc-call"
            onClick={() => setActiveCall(true)}
          >
            📞 Call Now
          </button>
          <a
            href={`https://wa.me/${data.phone}`}
            target="_blank"
            rel="noreferrer"
            className="cc-btn cc-wa"
          >
            💬 WhatsApp
          </a>
        </div>

        {/* Phone Number Display */}
        <div className="cc-phone-display">
          <span className="cc-phone-number">📱 {data.phone}</span>
        </div>

        {/* Status select */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <select
            value={status}
            onChange={e => setStatus(e.target.value)}
            className="cc-select"
          >
            <option>Pending</option>
            <option>Willing</option>
            <option>Not Interested</option>
            <option>Not Reachable</option>
          </select>

          {status === "Willing" && (
            <input
              className="cc-input"
              type="text"
              placeholder="Call duration (e.g. 5 mins)"
              value={callDuration}
              onChange={e => setCallDuration(e.target.value)}
            />
          )}

          <textarea
            className="cc-textarea"
            placeholder="Interaction notes..."
            value={feedback}
            onChange={e => setFeedback(e.target.value)}
            rows={2}
          />
        </div>

        <button
          onClick={handleSave}
          className={`cc-save${saved ? " cc-saved" : ""}`}
          disabled={status === "Pending"}
        >
          {saved ? "✅ Update Saved" : "💾 Save Interaction"}
        </button>
      </div>
    </>
  );
};

export default CustomerCard;
