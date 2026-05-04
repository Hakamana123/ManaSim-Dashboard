import { useState, useEffect, useRef } from "react";
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from "recharts";

// --- Mock simulation output data (replace with real ManaSim output) ---
const COMPANY = {
  name: "Woolworths Group",
  ticker: "ASX: WOW",
  revenue: "A$64.3B",
  employees: "~200,000",
  stores: "1,000+",
  marketShare: "33%",
};

const POLICY = {
  title: "Discontinue Australia Day Merchandise",
  description: "Cease stocking Australia Day-specific merchandise (themed plates, decorations, face paint) in all Woolworths and BIG W stores, citing declining sales demand.",
  status: "HIGH RISK",
};

const RISK_SCORE = 72;

const SEGMENTS = [
  { name: "Price-Focused Shoppers", agents: 8, sentiment: "Neutral", risk: "Low", color: "#64748b", pct: 32, actionShare: 12, detail: "Disengaged from the debate. Primary concern remains cost of living. Negligible boycott participation predicted." },
  { name: "Boycott Advocates", agents: 4, sentiment: "Hostile", risk: "High", color: "#ef4444", pct: 16, actionShare: 38, detail: "Highly vocal minority. Will dominate discourse within 48hrs. Amplified by political actors. Rhetoric escalates through week 1." },
  { name: "Progressive Supporters", agents: 3, sentiment: "Supportive", risk: "Low", color: "#22c55e", pct: 12, actionShare: 14, detail: "Smaller defensive cohort. Lower volume than opponents. Will counter-signal boycott but cannot match amplification." },
  { name: "Frontline Employees", agents: 5, sentiment: "Distressed", risk: "Critical", color: "#f59e0b", pct: 20, actionShare: 16, detail: "Bear direct consequences of backlash. 50%+ increase in customer aggression predicted. Safety intervention required." },
  { name: "Executive Team", agents: 2, sentiment: "Defensive", risk: "Medium", color: "#6366f1", pct: 8, actionShare: 8, detail: "Will defend on commercial grounds. Must redirect anger from staff. Reversal unlikely within this cycle." },
  { name: "Political Actors", agents: 2, sentiment: "Opportunistic", risk: "High", color: "#ec4899", pct: 8, actionShare: 10, detail: "Opposition will weaponise within 24hrs. Boycott call expected via broadcast media. PM will counter with worker-impact framing." },
  { name: "Competitor (Coles)", agents: 1, sentiment: "Neutral", risk: "Low", color: "#06b6d4", pct: 4, actionShare: 2, detail: "Will maintain status quo and benefit passively. No overt exploitation expected." },
];

const TIMELINE_DATA = Array.from({ length: 14 }, (_, i) => ({
  day: `Day ${i + 1}`,
  boycott: Math.round(i < 3 ? (i + 1) * 28 : i < 7 ? 84 - (i - 3) * 8 : 56 - (i - 7) * 5),
  employee: Math.round(i < 2 ? (i + 1) * 12 : i < 6 ? 24 + (i - 2) * 6 : 48 - (i - 6) * 3),
  progressive: Math.round(i < 3 ? (i + 1) * 10 : i < 7 ? 30 - (i - 3) * 2 : 22 - (i - 7) * 2),
  mainstream: Math.round(3 + Math.random() * 4),
  political: Math.round(i < 2 ? (i + 1) * 20 : i < 4 ? 40 - (i - 2) * 10 : Math.max(5, 20 - (i - 4) * 3)),
}));

const RISK_FLAGS = [
  { severity: "critical", title: "Employee Safety Risk", desc: "Simulation predicts 50%+ spike in customer aggression toward frontline staff within 72 hours of announcement. Physical vandalism incidents probable in politically sensitive regions." },
  { severity: "high", title: "Political Weaponisation", desc: "Opposition Leader agent initiated boycott call within 24 simulated hours. Media amplification accelerated controversy to national level before corporate communications could respond." },
  { severity: "high", title: "Discourse Asymmetry", desc: "Boycott advocates generated 3.2x the post volume of supporters despite representing ~20% of the population. Silent majority remained disengaged, creating perception of overwhelming opposition." },
  { severity: "medium", title: "Reversal Pressure", desc: "Sustained negative sentiment and employee safety data create conditions for policy reversal within 12 months. Reversal framing will require careful positioning to avoid appearing as capitulation." },
  { severity: "low", title: "Revenue Impact", desc: "No material revenue shift predicted. Price-focused majority segment shows negligible behaviour change. Boycott attrition expected within 4-6 weeks." },
];

const ADVISORY = {
  recommendation: "MODIFY BEFORE PROCEEDING",
  summary: "The simulation identifies a critical gap between the commercial rationale and the public reception. While the policy is commercially defensible, the execution creates avoidable harm to frontline employees and hands political actors a low-cost cultural wedge issue.",
  actions: [
    "Delay announcement until a proactive employee safety protocol is in place — the 50% aggression spike is predictable and preventable",
    "Pre-brief Opposition office to reduce the political ambush advantage — the 24hr amplification window is the vulnerability",
    "Lead with food and celebration framing rather than merchandise withdrawal — reframe as addition, not subtraction",
    "Prepare CEO media response before announcement, not in reaction to backlash",
    "Consider phased approach: reduce range rather than eliminate, preserving flags and core items while discontinuing low-demand SKUs",
  ],
};

// --- Components ---

function MetricCard({ label, value, sub }) {
  return (
    <div style={{ padding: "14px 18px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 6 }}>
      <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "#94a3b8", marginBottom: 4, fontFamily: "'JetBrains Mono', monospace" }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 600, color: "#e2e8f0", fontFamily: "'Instrument Serif', Georgia, serif" }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function RiskGauge({ score }) {
  const r = 70;
  const circ = Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color = score > 70 ? "#ef4444" : score > 40 ? "#f59e0b" : "#22c55e";

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <svg width="160" height="90" viewBox="0 0 160 90">
        <path d="M 10 85 A 70 70 0 0 1 150 85" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" strokeLinecap="round" />
        <path d="M 10 85 A 70 70 0 0 1 150 85" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
          strokeDasharray={circ} strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1.5s ease-out" }} />
        <text x="80" y="78" textAnchor="middle" fill={color} fontSize="32" fontWeight="700" fontFamily="'JetBrains Mono', monospace">{score}</text>
        <text x="80" y="50" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="'JetBrains Mono', monospace">RISK SCORE</text>
      </svg>
    </div>
  );
}

function SeverityBadge({ severity }) {
  const colors = {
    critical: { bg: "rgba(239,68,68,0.15)", text: "#ef4444", border: "rgba(239,68,68,0.3)" },
    high: { bg: "rgba(245,158,11,0.15)", text: "#f59e0b", border: "rgba(245,158,11,0.3)" },
    medium: { bg: "rgba(99,102,241,0.15)", text: "#818cf8", border: "rgba(99,102,241,0.3)" },
    low: { bg: "rgba(34,197,94,0.15)", text: "#22c55e", border: "rgba(34,197,94,0.3)" },
  };
  const c = colors[severity] || colors.medium;
  return (
    <span style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", padding: "3px 8px", borderRadius: 4, background: c.bg, color: c.text, border: `1px solid ${c.border}`, fontFamily: "'JetBrains Mono', monospace" }}>
      {severity}
    </span>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload) return null;
  return (
    <div style={{ background: "#1e293b", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, padding: "10px 14px", fontSize: 12, fontFamily: "'JetBrains Mono', monospace" }}>
      <div style={{ color: "#94a3b8", marginBottom: 6 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, marginBottom: 2 }}>
          {p.name}: <strong>{p.value}</strong> actions
        </div>
      ))}
    </div>
  );
};

export default function ManaSimDashboard() {
  const [loaded, setLoaded] = useState(false);
  const [activeSegment, setActiveSegment] = useState(null);
  const [showAdvisory, setShowAdvisory] = useState(false);
  const [advisoryText, setAdvisoryText] = useState("");
  const advisoryRef = useRef(null);

  useEffect(() => {
    const link = document.createElement("link");
    link.href = "https://fonts.googleapis.com/css2?family=Instrument+Serif&family=JetBrains+Mono:wght@400;500;600;700&family=DM+Sans:wght@400;500;600&display=swap";
    link.rel = "stylesheet";
    document.head.appendChild(link);
    setTimeout(() => setLoaded(true), 200);
  }, []);

  useEffect(() => {
    if (showAdvisory && !advisoryText) {
      const full = `${ADVISORY.summary}\n\nRecommended actions:\n${ADVISORY.actions.map((a, i) => `${i + 1}. ${a}`).join("\n")}`;
      let idx = 0;
      const interval = setInterval(() => {
        idx += 2;
        setAdvisoryText(full.slice(0, idx));
        if (idx >= full.length) clearInterval(interval);
      }, 15);
      return () => clearInterval(interval);
    }
  }, [showAdvisory]);

  const segDetail = activeSegment !== null ? SEGMENTS[activeSegment] : null;

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0c0f1a",
      color: "#e2e8f0",
      fontFamily: "'DM Sans', sans-serif",
      padding: 0,
      opacity: loaded ? 1 : 0,
      transition: "opacity 0.6s ease",
    }}>
      {/* Subtle grid bg */}
      <div style={{ position: "fixed", inset: 0, backgroundImage: "radial-gradient(rgba(255,255,255,0.02) 1px, transparent 1px)", backgroundSize: "24px 24px", pointerEvents: "none", zIndex: 0 }} />

      <div style={{ position: "relative", zIndex: 1, maxWidth: 1200, margin: "0 auto", padding: "32px 24px" }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 32, flexWrap: "wrap", gap: 16 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e", boxShadow: "0 0 8px rgba(34,197,94,0.5)" }} />
              <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.12em", color: "#64748b", fontFamily: "'JetBrains Mono', monospace" }}>ManaSim Policy Advisor</span>
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 400, fontFamily: "'Instrument Serif', Georgia, serif", margin: 0, lineHeight: 1.2, color: "#f1f5f9" }}>
              Swarm Intelligence Analysis
            </h1>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 11, color: "#64748b", fontFamily: "'JetBrains Mono', monospace" }}>SIMULATION</div>
            <div style={{ fontSize: 13, color: "#94a3b8", fontFamily: "'JetBrains Mono', monospace" }}>25 agents · 7 segments · 336 rounds</div>
            <div style={{ fontSize: 11, color: "#475569", fontFamily: "'JetBrains Mono', monospace", marginTop: 2 }}>14 simulated days · GPT-4o-mini</div>
          </div>
        </div>

        {/* Company + Policy bar */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
          <div style={{ padding: "20px 24px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8 }}>
            <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "#64748b", marginBottom: 10, fontFamily: "'JetBrains Mono', monospace" }}>Company Profile</div>
            <div style={{ fontSize: 20, fontFamily: "'Instrument Serif', Georgia, serif", marginBottom: 8 }}>{COMPANY.name} <span style={{ fontSize: 13, color: "#64748b" }}>{COMPANY.ticker}</span></div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8 }}>
              {[["Revenue", COMPANY.revenue], ["Employees", COMPANY.employees], ["Stores", COMPANY.stores], ["Market Share", COMPANY.marketShare]].map(([l, v]) => (
                <div key={l}>
                  <div style={{ fontSize: 10, color: "#475569", fontFamily: "'JetBrains Mono', monospace" }}>{l}</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#cbd5e1" }}>{v}</div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ padding: "20px 24px", background: "rgba(239,68,68,0.04)", border: "1px solid rgba(239,68,68,0.12)", borderRadius: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "#64748b", fontFamily: "'JetBrains Mono', monospace" }}>Policy Under Test</div>
              <SeverityBadge severity="high" />
            </div>
            <div style={{ fontSize: 17, fontFamily: "'Instrument Serif', Georgia, serif", marginBottom: 6, color: "#f1f5f9" }}>{POLICY.title}</div>
            <div style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.5 }}>{POLICY.description}</div>
          </div>
        </div>

        {/* Risk Score + Key Metrics */}
        <div style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: 16, marginBottom: 24 }}>
          <div style={{ padding: "20px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, display: "flex", justifyContent: "center", alignItems: "center" }}>
            <RiskGauge score={RISK_SCORE} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
            <MetricCard label="Boycott Reach" value="~20%" sub="of population (vocal minority)" />
            <MetricCard label="Employee Risk" value="+50%" sub="predicted aggression spike" />
            <MetricCard label="Revenue Impact" value="Negligible" sub="price-focused majority unaffected" />
            <MetricCard label="Reversal Pressure" value="High" sub="within 12 months" />
          </div>
        </div>

        {/* Timeline Chart */}
        <div style={{ padding: "20px 24px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, marginBottom: 24 }}>
          <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "#64748b", marginBottom: 16, fontFamily: "'JetBrains Mono', monospace" }}>Simulated Activity Timeline — 14 Days</div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={TIMELINE_DATA} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <XAxis dataKey="day" tick={{ fill: "#475569", fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }} axisLine={{ stroke: "rgba(255,255,255,0.06)" }} tickLine={false} />
              <YAxis tick={{ fill: "#475569", fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }} axisLine={false} tickLine={false} width={30} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="boycott" name="Boycott Advocates" stackId="1" stroke="#ef4444" fill="rgba(239,68,68,0.25)" strokeWidth={2} />
              <Area type="monotone" dataKey="political" name="Political Actors" stackId="1" stroke="#ec4899" fill="rgba(236,72,153,0.2)" strokeWidth={1.5} />
              <Area type="monotone" dataKey="employee" name="Employee Distress" stackId="1" stroke="#f59e0b" fill="rgba(245,158,11,0.2)" strokeWidth={1.5} />
              <Area type="monotone" dataKey="progressive" name="Progressive Support" stackId="1" stroke="#22c55e" fill="rgba(34,197,94,0.15)" strokeWidth={1.5} />
              <Area type="monotone" dataKey="mainstream" name="Mainstream Shoppers" stackId="1" stroke="#64748b" fill="rgba(100,116,139,0.1)" strokeWidth={1} />
            </AreaChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", gap: 20, marginTop: 12, flexWrap: "wrap" }}>
            {[["Boycott Advocates", "#ef4444"], ["Political Actors", "#ec4899"], ["Employee Distress", "#f59e0b"], ["Progressive Support", "#22c55e"], ["Mainstream Shoppers", "#64748b"]].map(([n, c]) => (
              <div key={n} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#94a3b8", fontFamily: "'JetBrains Mono', monospace" }}>
                <div style={{ width: 8, height: 8, borderRadius: 2, background: c }} /> {n}
              </div>
            ))}
          </div>
        </div>

        {/* Stakeholder Segments */}
        <div style={{ padding: "20px 24px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, marginBottom: 24 }}>
          <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "#64748b", marginBottom: 16, fontFamily: "'JetBrains Mono', monospace" }}>Stakeholder Impact Breakdown</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
            {SEGMENTS.map((seg, i) => (
              <div
                key={seg.name}
                onClick={() => setActiveSegment(activeSegment === i ? null : i)}
                style={{
                  padding: "16px 18px",
                  background: activeSegment === i ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.02)",
                  border: `1px solid ${activeSegment === i ? seg.color + "66" : "rgba(255,255,255,0.04)"}`,
                  borderRadius: 6,
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 2, background: seg.color }} />
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>{seg.name}</span>
                  </div>
                  <SeverityBadge severity={seg.risk === "Critical" ? "critical" : seg.risk === "High" ? "high" : seg.risk === "Medium" ? "medium" : "low"} />
                </div>
                <div style={{ display: "flex", gap: 16, fontSize: 11, color: "#64748b", fontFamily: "'JetBrains Mono', monospace" }}>
                  <span>{seg.agents} agents</span>
                  <span>Sentiment: <span style={{ color: seg.sentiment === "Hostile" ? "#ef4444" : seg.sentiment === "Distressed" ? "#f59e0b" : seg.sentiment === "Supportive" ? "#22c55e" : "#94a3b8" }}>{seg.sentiment}</span></span>
                  <span>{seg.actionShare}% of discourse</span>
                </div>
                {activeSegment === i && (
                  <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.06)", fontSize: 13, color: "#94a3b8", lineHeight: 1.6 }}>
                    {seg.detail}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Risk Flags */}
        <div style={{ padding: "20px 24px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, marginBottom: 24 }}>
          <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "#64748b", marginBottom: 16, fontFamily: "'JetBrains Mono', monospace" }}>Predicted Risk Signals</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {RISK_FLAGS.map((flag, i) => (
              <div key={i} style={{ display: "flex", gap: 14, padding: "14px 16px", background: "rgba(255,255,255,0.01)", borderRadius: 6, border: "1px solid rgba(255,255,255,0.03)" }}>
                <div style={{ paddingTop: 2 }}>
                  <SeverityBadge severity={flag.severity} />
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", marginBottom: 4 }}>{flag.title}</div>
                  <div style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.5 }}>{flag.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Advisory Report */}
        <div style={{ padding: "24px", background: "rgba(99,102,241,0.04)", border: "1px solid rgba(99,102,241,0.15)", borderRadius: 8, marginBottom: 32 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", color: "#818cf8", fontFamily: "'JetBrains Mono', monospace" }}>ManaSim Advisory</div>
              <div style={{ fontSize: 20, fontFamily: "'Instrument Serif', Georgia, serif", color: "#f1f5f9", marginTop: 4 }}>{ADVISORY.recommendation}</div>
            </div>
            {!showAdvisory && (
              <button
                onClick={() => setShowAdvisory(true)}
                style={{
                  padding: "10px 24px",
                  background: "rgba(99,102,241,0.15)",
                  border: "1px solid rgba(99,102,241,0.3)",
                  borderRadius: 6,
                  color: "#818cf8",
                  fontSize: 13,
                  fontWeight: 600,
                  fontFamily: "'JetBrains Mono', monospace",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
                onMouseEnter={e => { e.target.style.background = "rgba(99,102,241,0.25)"; }}
                onMouseLeave={e => { e.target.style.background = "rgba(99,102,241,0.15)"; }}
              >
                Generate Advisory Report
              </button>
            )}
          </div>
          {showAdvisory && (
            <div ref={advisoryRef} style={{
              fontSize: 14,
              color: "#cbd5e1",
              lineHeight: 1.7,
              fontFamily: "'DM Sans', sans-serif",
              whiteSpace: "pre-wrap",
              padding: "16px 20px",
              background: "rgba(0,0,0,0.2)",
              borderRadius: 6,
              border: "1px solid rgba(255,255,255,0.04)",
              minHeight: 120,
            }}>
              {advisoryText}
              <span style={{ opacity: advisoryText.length < (ADVISORY.summary + ADVISORY.actions.join("")).length + 50 ? 1 : 0, transition: "opacity 0.3s", color: "#818cf8" }}>|</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ textAlign: "center", padding: "24px 0 16px", borderTop: "1px solid rgba(255,255,255,0.04)" }}>
          <div style={{ fontSize: 11, color: "#334155", fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.08em" }}>
            MANASIM · SWARM INTELLIGENCE POLICY ADVISOR · HAKAMANA
          </div>
        </div>
      </div>
    </div>
  );
}
