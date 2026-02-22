import { useState, useEffect, useRef } from "react";
import "./ActiveCallPanel.css";

const DISPOSITIONS = ["Select...", "Interested", "Not Interested", "Call Back", "Wrong Number", "No Answer", "Voicemail"];
const PRIORITIES = ["Select...", "High", "Medium", "Low"];

export default function ActiveCallPanel({ customer, onEndCall }) {
    const [seconds, setSeconds] = useState(0);
    const [muted, setMuted] = useState(false);
    const [onHold, setOnHold] = useState(false);
    const [disposition, setDisposition] = useState("Select...");
    const [priority, setPriority] = useState("Select...");
    const [notes, setNotes] = useState("");
    const [pulse, setPulse] = useState(true);
    const intervalRef = useRef(null);

    useEffect(() => {
        intervalRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
        return () => clearInterval(intervalRef.current);
    }, []);

    // Pulse the ACTIVE badge every second
    useEffect(() => {
        const t = setInterval(() => setPulse(p => !p), 800);
        return () => clearInterval(t);
    }, []);

    const fmt = (s) => {
        const m = Math.floor(s / 60).toString().padStart(2, "0");
        const sec = (s % 60).toString().padStart(2, "0");
        return `${m}:${sec}`;
    };

    const handleEnd = () => {
        clearInterval(intervalRef.current);
        onEndCall({
            duration: `${Math.floor(seconds / 60)} min ${seconds % 60} sec`,
            disposition,
            priority,
            notes,
        });
    };

    return (
        <div className="acp-overlay">
            <div className="acp-panel">
                {/* Top bar */}
                <div className="acp-topbar">
                    <div className="acp-active-label">
                        <span className={`acp-live-dot${pulse ? " acp-dot-on" : ""}`} />
                        Active Call
                    </div>
                    <span className="acp-live-badge">LIVE</span>
                </div>

                {/* Caller info */}
                <div className="acp-caller">
                    <div className="acp-caller-avatar">
                        {customer.name[0]}
                        <div className="acp-avatar-ring" />
                    </div>
                    <div className="acp-caller-info">
                        <div className="acp-caller-name">{customer.name}</div>
                        <div className="acp-caller-phone">{customer.phone}</div>
                    </div>
                </div>

                {/* Timer */}
                <div className={`acp-timer${onHold ? " acp-timer-hold" : ""}`}>
                    {fmt(seconds)}
                </div>
                <div className="acp-timer-label">{onHold ? "⏸ Call on Hold" : "Call Duration"}</div>

                {/* Control buttons */}
                <div className="acp-controls">
                    <button
                        className={`acp-ctrl-btn${muted ? " acp-ctrl-active" : ""}`}
                        onClick={() => setMuted(!muted)}
                        title="Mute"
                    >
                        <span className="acp-ctrl-icon">{muted ? "🔇" : "🎙️"}</span>
                        <span>{muted ? "Unmute" : "Mute"}</span>
                    </button>
                    <button
                        className={`acp-ctrl-btn${onHold ? " acp-ctrl-active" : ""}`}
                        onClick={() => setOnHold(!onHold)}
                        title="Hold"
                    >
                        <span className="acp-ctrl-icon">⏸</span>
                        <span>{onHold ? "Resume" : "Hold"}</span>
                    </button>
                    <button className="acp-ctrl-btn" title="Transfer">
                        <span className="acp-ctrl-icon">↗️</span>
                        <span>Transfer</span>
                    </button>
                    <button className="acp-ctrl-btn acp-ctrl-stop" title="Stop">
                        <span className="acp-ctrl-icon">⏹</span>
                        <span>Stop</span>
                    </button>
                </div>

                {/* End Call */}
                <button className="acp-end-btn" onClick={handleEnd}>
                    📵 End Call
                </button>

                {/* Disposition & Priority */}
                <div className="acp-selects">
                    <div className="acp-select-group">
                        <label>DISPOSITION</label>
                        <select value={disposition} onChange={e => setDisposition(e.target.value)}>
                            {DISPOSITIONS.map(d => <option key={d}>{d}</option>)}
                        </select>
                    </div>
                    <div className="acp-select-group">
                        <label>PRIORITY</label>
                        <select value={priority} onChange={e => setPriority(e.target.value)}>
                            {PRIORITIES.map(p => <option key={p}>{p}</option>)}
                        </select>
                    </div>
                </div>

                {/* Notes */}
                <div className="acp-notes-section">
                    <label className="acp-notes-label">CALL NOTES</label>
                    <textarea
                        className="acp-notes"
                        placeholder="Type notes during the call…"
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        rows={3}
                    />
                </div>
            </div>
        </div>
    );
}
