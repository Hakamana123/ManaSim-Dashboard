import { useState, useEffect, useRef } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

// ============================================================
// SHARED STYLES
// ============================================================
const FONTS = {
  serif: "'Instrument Serif', Georgia, serif",
  mono: "'JetBrains Mono', monospace",
  sans: "'DM Sans', sans-serif",
};

const inputStyle = {
  width: "100%",
  padding: "10px 14px",
  background: "rgba(255,255,255,0.04)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 6,
  color: "#e2e8f0",
  fontSize: 14,
  fontFamily: FONTS.sans,
  outline: "none",
  transition: "border-color 0.2s",
};

const labelStyle = {
  fontSize: 11,
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  color: "#64748b",
  fontFamily: FONTS.mono,
  marginBottom: 6,
  display: "block",
};

// ============================================================
// SEGMENT COLOR MAPPING
// ============================================================
const SEGMENT_COLORS = {
  "Conservative Boycott Advocate": "#ef4444",
  "Political Amplifier": "#ec4899",
  "Frontline Store Employee": "#f59e0b",
  "Progressive Supporter": "#22c55e",
  "Price-Focused Mainstream Shopper": "#64748b",
  "Woolworths Executive Team": "#6366f1",
  "Competitor (Coles)": "#06b6d4",
};

const MOCK_RISK_FLAGS = [
  { severity: "critical", title: "Employee Safety Risk", desc: "Simulation predicts 50%+ spike in customer aggression toward frontline staff within 72 hours of announcement. Physical vandalism incidents probable in politically sensitive regions." },
  { severity: "high", title: "Political Weaponisation", desc: "Opposition Leader agent initiated boycott call within 24 simulated hours. Media amplification accelerated controversy to national level before corporate communications could respond." },
  { severity: "high", title: "Discourse Asymmetry", desc: "Boycott advocates generated 3.2x the post volume of supporters despite representing ~20% of the population. Silent majority remained disengaged, creating perception of overwhelming opposition." },
  { severity: "medium", title: "Reversal Pressure", desc: "Sustained negative sentiment and employee safety data create conditions for policy reversal within 12 months. Reversal framing will require careful positioning to avoid appearing as capitulation." },
  { severity: "low", title: "Revenue Impact", desc: "No material revenue shift predicted. Price-focused majority segment shows negligible behaviour change. Boycott attrition expected within 4-6 weeks." },
];

const MOCK_ADVISORY = {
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

// ============================================================
// SMALL COMPONENTS
// ============================================================
function SeverityBadge({ severity }) {
  const colors = {
    critical: { bg: "rgba(239,68,68,0.15)", text: "#ef4444", border: "rgba(239,68,68,0.3)" },
    high: { bg: "rgba(245,158,11,0.15)", text: "#f59e0b", border: "rgba(245,158,11,0.3)" },
    medium: { bg: "rgba(99,102,241,0.15)", text: "#818cf8", border: "rgba(99,102,241,0.3)" },
    low: { bg: "rgba(34,197,94,0.15)", text: "#22c55e", border: "rgba(34,197,94,0.3)" },
  };
  const c = colors[severity] || colors.medium;
  return (
    <span style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", padding: "3px 8px", borderRadius: 4, background: c.bg, color: c.text, border: `1px solid ${c.border}`, fontFamily: FONTS.mono }}>
      {severity}
    </span>
  );
}

function MetricCard({ label, value, sub }) {
  return (
    <div style={{ padding: "14px 18px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 6 }}>
      <div style={{ ...labelStyle, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 600, color: "#e2e8f0", fontFamily: FONTS.serif }}>{value}</div>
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
          strokeDasharray={circ} strokeDashoffset={offset} style={{ transition: "stroke-dashoffset 1.5s ease-out" }} />
        <text x="80" y="78" textAnchor="middle" fill={color} fontSize="32" fontWeight="700" fontFamily={FONTS.mono}>{score}</text>
        <text x="80" y="50" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily={FONTS.mono}>RISK SCORE</text>
      </svg>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload) return null;
  return (
    <div style={{ background: "#1e293b", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, padding: "10px 14px", fontSize: 12, fontFamily: FONTS.mono }}>
      <div style={{ color: "#94a3b8", marginBottom: 6 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, marginBottom: 2 }}>{p.name}: <strong>{p.value}</strong></div>
      ))}
    </div>
  );
};

function StepIndicator({ steps, current }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 0, marginBottom: 40 }}>
      {steps.map((step, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <div style={{
              width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 13, fontWeight: 600, fontFamily: FONTS.mono,
              background: i < current ? "rgba(99,102,241,0.3)" : i === current ? "rgba(99,102,241,0.15)" : "rgba(255,255,255,0.03)",
              border: `1.5px solid ${i <= current ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.08)"}`,
              color: i <= current ? "#818cf8" : "#475569",
              transition: "all 0.4s ease",
            }}>
              {i < current ? "✓" : i + 1}
            </div>
            <span style={{ fontSize: 10, color: i <= current ? "#94a3b8" : "#334155", fontFamily: FONTS.mono, textTransform: "uppercase", letterSpacing: "0.06em", whiteSpace: "nowrap" }}>
              {step}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div style={{ width: 60, height: 1, background: i < current ? "rgba(99,102,241,0.3)" : "rgba(255,255,255,0.06)", margin: "0 8px", marginBottom: 20, transition: "background 0.4s" }} />
          )}
        </div>
      ))}
    </div>
  );
}

// ============================================================
// STAGE 1: INPUT
// ============================================================

// Load pdf.js from CDN
function loadPdfJs() {
  return new Promise((resolve, reject) => {
    if (window.pdfjsLib) return resolve(window.pdfjsLib);
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    script.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      resolve(window.pdfjsLib);
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

async function extractPdfText(file, maxPages = 15) {
  const pdfjsLib = await loadPdfJs();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pagesToRead = Math.min(pdf.numPages, maxPages);
  let fullText = "";
  for (let i = 1; i <= pagesToRead; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map(item => item.str).join(" ");
    fullText += `\n--- Page ${i} ---\n${pageText}`;
  }
  return { text: fullText, pagesRead: pagesToRead, totalPages: pdf.numPages };
}

const MODELS = [
  { id: "gpt-4o-mini", label: "GPT-4o Mini", desc: "Fast, cheap (~$0.03/extract)" },
  { id: "gpt-4o", label: "GPT-4o", desc: "Smarter, pricier (~$0.50/extract)" },
];

function InputStage({ onSubmit }) {
  const [company, setCompany] = useState({
    name: "", ticker: "", revenue: "", employees: "", industry: "", marketPosition: "",
  });
  const [policy, setPolicy] = useState({ title: "", description: "" });
  const [dragOver, setDragOver] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [extracting, setExtracting] = useState(false);
  const [extractionStatus, setExtractionStatus] = useState("");
  const [extractionInfo, setExtractionInfo] = useState(null);
  const [extractionError, setExtractionError] = useState("");
  const [model, setModel] = useState("gpt-4o-mini");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState([
    { role: "assistant", text: "Describe your company and the policy you want to test. I will help you structure the inputs." }
  ]);

  const fileInputRef = useRef(null);

  const handleFileDrop = async (e) => {
    e.preventDefault();
    setDragOver(false);
    setExtractionError("");
    setExtractionInfo(null);
    const file = e.dataTransfer?.files?.[0] || e.target?.files?.[0];
    if (!file) return;

    setUploadedFile(file.name);

    // Handle JSON files directly
    if (file.name.endsWith(".json")) {
      setExtracting(true);
      setExtractionStatus("Reading JSON file...");
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        if (data.name || data.company_name) {
          setCompany({
            name: data.name || data.company_name || "",
            ticker: data.ticker || data.asx_ticker || "",
            revenue: data.revenue || data.annual_revenue || data.annual_revenue_aud || "",
            employees: data.employees || data.employee_count || "",
            industry: data.industry || "",
            marketPosition: data.market_position || data.marketPosition || data.market_share_australian_grocery || "",
          });
        }
        setExtractionStatus("JSON parsed successfully");
        setExtracting(false);
        return;
      } catch (err) {
        setExtractionError("Failed to parse JSON file");
        setExtracting(false);
        return;
      }
    }

    // Handle PDF files
    if (file.name.endsWith(".pdf")) {
      setExtracting(true);
      try {
        setExtractionStatus("Extracting text from PDF...");
        const { text, pagesRead, totalPages } = await extractPdfText(file, 15);
        setExtractionStatus(`Extracted ${pagesRead} of ${totalPages} pages. Sending to ${model} for analysis...`);

        const response = await fetch("/api/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, model }),
        });

        if (!response.ok) {
          const err = await response.json();
          throw new Error(err.error || "Extraction API failed");
        }

        const result = await response.json();
        const c = result.company;
        setCompany({
          name: c.name || "",
          ticker: c.ticker || "",
          revenue: c.revenue || "",
          employees: c.employees || "",
          industry: c.industry || "",
          marketPosition: c.marketPosition || "",
        });
        setExtractionInfo({
          model: result.model,
          inputTokens: result.inputTokens,
          outputTokens: result.outputTokens,
          cost: result.cost,
          pagesRead,
          totalPages,
        });
        setExtractionStatus("Extraction complete");
      } catch (err) {
        setExtractionError(err.message || "PDF extraction failed");
        setExtractionStatus("");
      } finally {
        setExtracting(false);
      }
      return;
    }

    // Unsupported file type
    setExtractionError("Unsupported file type. Please upload a PDF or JSON file.");
  };

  const handleChatSend = () => {
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    setChatMessages(prev => [...prev, { role: "user", text: userMsg }]);
    setChatInput("");
    setTimeout(() => {
      if (userMsg.toLowerCase().includes("woolworths") || userMsg.toLowerCase().includes("supermarket")) {
        setCompany({
          name: "Woolworths Group", ticker: "ASX: WOW", revenue: "A$64.3B",
          employees: "~200,000", industry: "Retail / Supermarkets", marketPosition: "33% Australian grocery market share, ~1,000+ stores",
        });
        setChatMessages(prev => [...prev, { role: "assistant", text: "I have populated the company profile with Woolworths Group data. Now describe the policy you want to test." }]);
      } else if (userMsg.toLowerCase().includes("australia day") || userMsg.toLowerCase().includes("merchandise")) {
        setPolicy({
          title: "Discontinue Australia Day Merchandise",
          description: "Cease stocking Australia Day-specific merchandise (themed plates, decorations, face paint) in all Woolworths and BIG W stores, citing declining sales demand.",
        });
        setChatMessages(prev => [...prev, { role: "assistant", text: "Policy captured. The form fields have been updated. You can review and edit them, then run the simulation when ready." }]);
      } else {
        setChatMessages(prev => [...prev, { role: "assistant", text: "Could you be more specific? Try mentioning the company name and the policy you want to simulate." }]);
      }
    }, 800);
  };

  const canSubmit = company.name && policy.title && policy.description;

  const demoFill = () => {
    setCompany({
      name: "Woolworths Group", ticker: "ASX: WOW", revenue: "A$64.3B",
      employees: "~200,000", industry: "Retail / Supermarkets", marketPosition: "33% Australian grocery market share, ~1,000+ stores",
    });
    setPolicy({
      title: "Discontinue Australia Day Merchandise",
      description: "Cease stocking Australia Day-specific merchandise (themed plates, decorations, face paint) in all Woolworths and BIG W stores, citing declining sales demand.",
    });
  };

  const selectStyle = {
    ...inputStyle,
    appearance: "none",
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2364748b' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
    backgroundRepeat: "no-repeat",
    backgroundPosition: "right 12px center",
    paddingRight: 32,
    cursor: "pointer",
  };

  return (
    <div style={{ maxWidth: 800, margin: "0 auto" }}>

      {/* Model Selector */}
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12, gap: 12, alignItems: "center" }}>
        <label style={{ fontSize: 10, color: "#475569", fontFamily: FONTS.mono, textTransform: "uppercase", letterSpacing: "0.08em" }}>
          Extraction Model
        </label>
        <select value={model} onChange={e => setModel(e.target.value)} style={{ ...selectStyle, width: 200 }}>
          {MODELS.map(m => (
            <option key={m.id} value={m.id} style={{ background: "#1e293b", color: "#e2e8f0" }}>
              {m.label} — {m.desc}
            </option>
          ))}
        </select>
      </div>

      {/* Document Upload Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleFileDrop}
        onClick={() => !extracting && fileInputRef.current?.click()}
        style={{
          padding: "28px 24px",
          border: `2px dashed ${extracting ? "rgba(99,102,241,0.3)" : dragOver ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.08)"}`,
          borderRadius: 8,
          background: extracting ? "rgba(99,102,241,0.03)" : dragOver ? "rgba(99,102,241,0.05)" : "rgba(255,255,255,0.01)",
          textAlign: "center",
          cursor: extracting ? "wait" : "pointer",
          transition: "all 0.2s",
          marginBottom: 8,
        }}
      >
        <input ref={fileInputRef} type="file" accept=".pdf,.json" onChange={handleFileDrop} style={{ display: "none" }} />
        <div style={{ fontSize: 28, marginBottom: 8, opacity: 0.4 }}>
          {extracting ? "⟳" : uploadedFile ? "✓" : "↑"}
        </div>
        <div style={{ fontSize: 14, color: uploadedFile ? "#818cf8" : "#64748b", fontFamily: FONTS.sans }}>
          {extracting ? extractionStatus : uploadedFile ? `Uploaded: ${uploadedFile}` : "Drop a company annual report or financial document here"}
        </div>
        <div style={{ fontSize: 11, color: "#334155", fontFamily: FONTS.mono, marginTop: 4 }}>
          PDF or JSON — extracts company profile using {MODELS.find(m => m.id === model)?.label}
        </div>
      </div>

      {/* Extraction Info */}
      {extractionInfo && (
        <div style={{ display: "flex", gap: 16, padding: "8px 16px", marginBottom: 16, fontSize: 11, fontFamily: FONTS.mono, color: "#475569", background: "rgba(34,197,94,0.05)", border: "1px solid rgba(34,197,94,0.1)", borderRadius: 4 }}>
          <span>Model: <span style={{ color: "#94a3b8" }}>{extractionInfo.model}</span></span>
          <span>Pages: <span style={{ color: "#94a3b8" }}>{extractionInfo.pagesRead}/{extractionInfo.totalPages}</span></span>
          <span>Tokens: <span style={{ color: "#94a3b8" }}>{extractionInfo.inputTokens?.toLocaleString()} in / {extractionInfo.outputTokens?.toLocaleString()} out</span></span>
          <span>Cost: <span style={{ color: "#4ade80" }}>{extractionInfo.cost}</span></span>
        </div>
      )}

      {/* Extraction Error */}
      {extractionError && (
        <div style={{ padding: "8px 16px", marginBottom: 16, fontSize: 12, fontFamily: FONTS.mono, color: "#ef4444", background: "rgba(239,68,68,0.05)", border: "1px solid rgba(239,68,68,0.1)", borderRadius: 4 }}>
          {extractionError}
        </div>
      )}

      {/* Company Profile Form */}
      <div style={{ padding: "24px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div style={{ ...labelStyle, marginBottom: 0, fontSize: 12 }}>Company Profile</div>
          <button onClick={demoFill} style={{
            padding: "5px 12px", background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)",
            borderRadius: 4, color: "#818cf8", fontSize: 10, fontFamily: FONTS.mono, cursor: "pointer",
            letterSpacing: "0.06em", textTransform: "uppercase",
          }}>
            Load Demo Data
          </button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 14, marginBottom: 14 }}>
          <div>
            <label style={labelStyle}>Company Name *</label>
            <input style={inputStyle} value={company.name} onChange={e => setCompany({ ...company, name: e.target.value })}
              placeholder="e.g. Woolworths Group" onFocus={e => e.target.style.borderColor = "rgba(99,102,241,0.4)"} onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.1)"} />
          </div>
          <div>
            <label style={labelStyle}>Ticker</label>
            <input style={inputStyle} value={company.ticker} onChange={e => setCompany({ ...company, ticker: e.target.value })}
              placeholder="e.g. ASX: WOW" onFocus={e => e.target.style.borderColor = "rgba(99,102,241,0.4)"} onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.1)"} />
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 14 }}>
          <div>
            <label style={labelStyle}>Annual Revenue</label>
            <input style={inputStyle} value={company.revenue} onChange={e => setCompany({ ...company, revenue: e.target.value })}
              placeholder="e.g. A$64.3B" onFocus={e => e.target.style.borderColor = "rgba(99,102,241,0.4)"} onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.1)"} />
          </div>
          <div>
            <label style={labelStyle}>Employee Count</label>
            <input style={inputStyle} value={company.employees} onChange={e => setCompany({ ...company, employees: e.target.value })}
              placeholder="e.g. ~200,000" onFocus={e => e.target.style.borderColor = "rgba(99,102,241,0.4)"} onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.1)"} />
          </div>
          <div>
            <label style={labelStyle}>Industry</label>
            <input style={inputStyle} value={company.industry} onChange={e => setCompany({ ...company, industry: e.target.value })}
              placeholder="e.g. Retail / Supermarkets" onFocus={e => e.target.style.borderColor = "rgba(99,102,241,0.4)"} onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.1)"} />
          </div>
        </div>
        <div>
          <label style={labelStyle}>Market Position</label>
          <input style={inputStyle} value={company.marketPosition} onChange={e => setCompany({ ...company, marketPosition: e.target.value })}
            placeholder="e.g. 33% market share, 1,000+ stores nationally" onFocus={e => e.target.style.borderColor = "rgba(99,102,241,0.4)"} onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.1)"} />
        </div>
      </div>

      {/* Policy Form */}
      <div style={{ padding: "24px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, marginBottom: 20 }}>
        <div style={{ ...labelStyle, marginBottom: 16, fontSize: 12 }}>Policy Under Test</div>
        <div style={{ marginBottom: 14 }}>
          <label style={labelStyle}>Policy Title *</label>
          <input style={inputStyle} value={policy.title} onChange={e => setPolicy({ ...policy, title: e.target.value })}
            placeholder="e.g. Discontinue Australia Day Merchandise" onFocus={e => e.target.style.borderColor = "rgba(99,102,241,0.4)"} onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.1)"} />
        </div>
        <div>
          <label style={labelStyle}>Policy Description *</label>
          <textarea style={{ ...inputStyle, minHeight: 100, resize: "vertical" }} value={policy.description}
            onChange={e => setPolicy({ ...policy, description: e.target.value })}
            placeholder="Describe the policy or strategic decision you want to simulate. Be specific about what changes and who it affects."
            onFocus={e => e.target.style.borderColor = "rgba(99,102,241,0.4)"} onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.1)"} />
        </div>
      </div>

      {/* Chat Assist */}
      <div style={{ marginBottom: 24 }}>
        <button onClick={() => setChatOpen(!chatOpen)} style={{
          padding: "8px 16px", background: "transparent", border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 6, color: "#64748b", fontSize: 12, fontFamily: FONTS.mono, cursor: "pointer",
          display: "flex", alignItems: "center", gap: 8,
        }}>
          <span style={{ fontSize: 14 }}>◉</span> {chatOpen ? "Close" : "Open"} AI Assist
        </button>

        {chatOpen && (
          <div style={{ marginTop: 12, padding: "16px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8 }}>
            <div style={{ maxHeight: 200, overflowY: "auto", marginBottom: 12 }}>
              {chatMessages.map((msg, i) => (
                <div key={i} style={{
                  padding: "8px 12px", marginBottom: 8, borderRadius: 6,
                  background: msg.role === "user" ? "rgba(99,102,241,0.1)" : "rgba(255,255,255,0.03)",
                  border: `1px solid ${msg.role === "user" ? "rgba(99,102,241,0.15)" : "rgba(255,255,255,0.04)"}`,
                  fontSize: 13, color: "#cbd5e1", lineHeight: 1.5,
                }}>
                  <span style={{ fontSize: 10, color: "#475569", fontFamily: FONTS.mono, textTransform: "uppercase", display: "block", marginBottom: 4 }}>
                    {msg.role === "user" ? "You" : "ManaSim"}
                  </span>
                  {msg.text}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                style={{ ...inputStyle, flex: 1 }}
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleChatSend()}
                placeholder="e.g. I want to simulate Woolworths dropping Australia Day merchandise"
                onFocus={e => e.target.style.borderColor = "rgba(99,102,241,0.4)"} onBlur={e => e.target.style.borderColor = "rgba(255,255,255,0.1)"}
              />
              <button onClick={handleChatSend} style={{
                padding: "10px 20px", background: "rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.3)",
                borderRadius: 6, color: "#818cf8", fontSize: 13, fontFamily: FONTS.mono, cursor: "pointer",
              }}>Send</button>
            </div>
          </div>
        )}
      </div>

      {/* Submit */}
      <button
        onClick={() => canSubmit && onSubmit({ company, policy })}
        disabled={!canSubmit}
        style={{
          width: "100%", padding: "16px", borderRadius: 8, border: "none", fontSize: 15, fontWeight: 600,
          fontFamily: FONTS.mono, cursor: canSubmit ? "pointer" : "not-allowed", letterSpacing: "0.04em",
          background: canSubmit ? "linear-gradient(135deg, rgba(99,102,241,0.3), rgba(99,102,241,0.15))" : "rgba(255,255,255,0.03)",
          color: canSubmit ? "#c7d2fe" : "#334155",
          border: `1px solid ${canSubmit ? "rgba(99,102,241,0.4)" : "rgba(255,255,255,0.06)"}`,
          transition: "all 0.3s ease",
        }}
      >
        RUN SWARM SIMULATION
      </button>
    </div>
  );
}

// ============================================================
// STAGE 2: PROCESSING ANIMATION
// ============================================================
function ProcessingStage({ onComplete }) {
  const [progress, setProgress] = useState(0);
  const [currentPhase, setCurrentPhase] = useState(0);
  const [agentLog, setAgentLog] = useState([]);

  const phases = [
    { label: "Analysing company profile", duration: 12 },
    { label: "Generating stakeholder agents", duration: 18 },
    { label: "Initialising swarm environment", duration: 10 },
    { label: "Running simulation — Round 1 of 336", duration: 8 },
    { label: "Running simulation — Agents reacting", duration: 15 },
    { label: "Running simulation — Cascade dynamics", duration: 12 },
    { label: "Aggregating agent behaviours", duration: 10 },
    { label: "Computing risk signals", duration: 8 },
    { label: "Generating stakeholder analysis", duration: 7 },
  ];

  const agentMessages = [
    { agent: "Agent 0 (CEO)", action: "CREATE_POST", content: "Announcing merchandise decision..." },
    { agent: "Agent 2 (Opposition)", action: "QUOTE_POST", content: "Responding to announcement — boycott framing" },
    { agent: "Agent 4 (Boycott)", action: "REPOST", content: "Amplifying boycott call" },
    { agent: "Agent 5 (Boycott)", action: "CREATE_POST", content: "Calling for consumer action" },
    { agent: "Agent 8 (Progressive)", action: "QUOTE_POST", content: "Counter-signalling boycott" },
    { agent: "Agent 11 (Employee)", action: "CREATE_POST", content: "Reporting customer aggression spike" },
    { agent: "Agent 6 (Boycott)", action: "REPOST", content: "Amplifying boycott sentiment" },
    { agent: "Agent 3 (PM)", action: "CREATE_POST", content: "Worker impact framing — warning against boycott" },
    { agent: "Agent 14 (Employee)", action: "CREATE_POST", content: "Describing service desk incident" },
    { agent: "Agent 0 (CEO)", action: "CREATE_POST", content: "Full-page ad — redirecting anger from staff" },
    { agent: "Agent 24 (Coles)", action: "CREATE_POST", content: "Neutral product availability statement" },
    { agent: "Agent 16 (Shopper)", action: "DO_NOTHING", content: "Disengaged — no action taken" },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(p => {
        const next = p + 1;
        if (next >= 100) {
          clearInterval(interval);
          setTimeout(onComplete, 600);
          return 100;
        }
        // Update phase
        let cumulative = 0;
        for (let i = 0; i < phases.length; i++) {
          cumulative += phases[i].duration;
          if (next <= cumulative) { setCurrentPhase(i); break; }
        }
        // Add agent log entries
        const logIdx = Math.floor((next / 100) * agentMessages.length);
        if (logIdx > 0 && agentLog.length < logIdx) {
          setAgentLog(agentMessages.slice(0, logIdx));
        }
        return next;
      });
    }, 80);
    return () => clearInterval(interval);
  }, []);

  return (
    <div style={{ maxWidth: 700, margin: "0 auto", textAlign: "center" }}>
      {/* Pulsing orb */}
      <div style={{ margin: "0 auto 32px", width: 80, height: 80, position: "relative" }}>
        <div style={{
          width: 80, height: 80, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(99,102,241,0.3) 0%, rgba(99,102,241,0) 70%)",
          animation: "pulse 2s ease-in-out infinite",
        }} />
        <style>{`@keyframes pulse { 0%, 100% { transform: scale(1); opacity: 0.6; } 50% { transform: scale(1.3); opacity: 1; } }`}</style>
        <div style={{
          position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
          width: 24, height: 24, borderRadius: "50%", background: "rgba(99,102,241,0.5)",
          boxShadow: "0 0 20px rgba(99,102,241,0.4)",
        }} />
      </div>

      {/* Phase label */}
      <div style={{ fontSize: 16, color: "#e2e8f0", fontFamily: FONTS.sans, marginBottom: 8 }}>
        {phases[currentPhase]?.label}
      </div>
      <div style={{ fontSize: 12, color: "#475569", fontFamily: FONTS.mono, marginBottom: 24 }}>
        25 agents · 7 segments · GPT-4o-mini
      </div>

      {/* Progress bar */}
      <div style={{ width: "100%", height: 4, background: "rgba(255,255,255,0.06)", borderRadius: 2, marginBottom: 8, overflow: "hidden" }}>
        <div style={{
          height: "100%", background: "linear-gradient(90deg, #6366f1, #818cf8)", borderRadius: 2,
          width: `${progress}%`, transition: "width 0.08s linear",
        }} />
      </div>
      <div style={{ fontSize: 11, color: "#475569", fontFamily: FONTS.mono, marginBottom: 32 }}>
        {progress}%
      </div>

      {/* Agent activity log */}
      <div style={{ textAlign: "left", padding: "16px 20px", background: "rgba(0,0,0,0.2)", borderRadius: 8, border: "1px solid rgba(255,255,255,0.04)", maxHeight: 260, overflowY: "auto" }}>
        <div style={{ ...labelStyle, marginBottom: 10 }}>Agent Activity Log</div>
        {agentLog.map((entry, i) => (
          <div key={i} style={{
            display: "flex", gap: 12, fontSize: 12, fontFamily: FONTS.mono, color: "#64748b",
            padding: "6px 0", borderBottom: "1px solid rgba(255,255,255,0.03)",
            opacity: i === agentLog.length - 1 ? 1 : 0.6,
          }}>
            <span style={{ color: "#818cf8", minWidth: 180 }}>{entry.agent}</span>
            <span style={{ color: entry.action === "DO_NOTHING" ? "#334155" : "#f59e0b", minWidth: 100 }}>{entry.action}</span>
            <span style={{ color: "#94a3b8" }}>{entry.content}</span>
          </div>
        ))}
        {agentLog.length === 0 && (
          <div style={{ fontSize: 12, color: "#334155", fontFamily: FONTS.mono }}>Waiting for agent activity...</div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// STAGE 3: RESULTS DASHBOARD
// ============================================================
function ResultsDashboard({ inputData, onGenerateReport }) {
  const [activeSegment, setActiveSegment] = useState(null);
  const [simResults, setSimResults] = useState(null);
  const [loading, setLoading] = useState(true);

  const company = inputData?.company || {};
  const policy = inputData?.policy || {};

  useEffect(() => {
    fetch("/simulation_results.json")
      .then(r => r.json())
      .then(data => { setSimResults(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const segments = simResults
    ? Object.values(simResults.per_segment).map(seg => {
        const dominantEntry = Object.entries(seg.action_counts).reduce((a, b) => a[1] > b[1] ? a : b);
        return {
          name: seg.segment,
          agents: seg.agent_count,
          actionShare: simResults.patterns.segment_activity_share_pct[seg.segment] ?? 0,
          dominantAction: dominantEntry[0].replace(/_/g, " "),
          totalActions: seg.total_actions,
          actionCounts: seg.action_counts,
          color: SEGMENT_COLORS[seg.segment] || "#94a3b8",
        };
      })
    : [];

  const timeline = simResults?.timeline ?? [];
  const patterns = simResults?.patterns ?? {};
  const posts = simResults?.first_20_posts ?? [];

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "80px 0", color: "#64748b", fontFamily: FONTS.mono, fontSize: 13 }}>
        Loading simulation results...
      </div>
    );
  }

  return (
    <div>
      {/* Company + Policy bar */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
        <div style={{ padding: "20px 24px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8 }}>
          <div style={{ ...labelStyle, marginBottom: 10 }}>Company Profile</div>
          <div style={{ fontSize: 20, fontFamily: FONTS.serif, marginBottom: 8 }}>
            {company.name} {company.ticker && <span style={{ fontSize: 13, color: "#64748b" }}>{company.ticker}</span>}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            {[["Revenue", company.revenue], ["Employees", company.employees], ["Industry", company.industry]].filter(([, v]) => v).map(([l, v]) => (
              <div key={l}>
                <div style={{ fontSize: 10, color: "#475569", fontFamily: FONTS.mono }}>{l}</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#cbd5e1" }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ padding: "20px 24px", background: "rgba(239,68,68,0.04)", border: "1px solid rgba(239,68,68,0.12)", borderRadius: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <div style={labelStyle}>Policy Under Test</div>
            <SeverityBadge severity="high" />
          </div>
          <div style={{ fontSize: 17, fontFamily: FONTS.serif, marginBottom: 6, color: "#f1f5f9" }}>{policy.title}</div>
          <div style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.5 }}>{policy.description}</div>
        </div>
      </div>

      {/* Risk Score + Key Metrics */}
      <div style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: 16, marginBottom: 24 }}>
        <div style={{ padding: "20px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, display: "flex", justifyContent: "center", alignItems: "center" }}>
          <RiskGauge score={72} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
          <MetricCard
            label="Boycott Share"
            value={`${patterns.segment_activity_share_pct?.["Conservative Boycott Advocate"] ?? "—"}%`}
            sub="of total discourse"
          />
          <MetricCard
            label="Boycott / Shopper Ratio"
            value={`${patterns.dynamics_assessment?.boycott_vs_shopper_ratio ?? "—"}x`}
            sub="boycotters vs mainstream"
          />
          <MetricCard
            label="Total Simulated Posts"
            value={patterns.total_posts ?? "—"}
            sub={`${patterns.original_posts ?? 0} original · ${patterns.reposts ?? 0} reposts`}
          />
          <MetricCard
            label="Quote Posts"
            value={patterns.quote_posts ?? "—"}
            sub="engagement interactions"
          />
        </div>
      </div>

      {/* Timeline Chart */}
      <div style={{ padding: "20px 24px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, marginBottom: 24 }}>
        <div style={{ ...labelStyle, marginBottom: 16 }}>Simulated Activity Timeline — {timeline.length} Rounds</div>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={timeline} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <XAxis dataKey="round" tickFormatter={v => `Round ${v}`} tick={{ fill: "#475569", fontSize: 10, fontFamily: FONTS.mono }} axisLine={{ stroke: "rgba(255,255,255,0.06)" }} tickLine={false} />
            <YAxis tick={{ fill: "#475569", fontSize: 10, fontFamily: FONTS.mono }} axisLine={false} tickLine={false} width={30} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="Conservative Boycott Advocate" name="Conservative Boycott Advocate" stackId="1" stroke="#ef4444" fill="rgba(239,68,68,0.25)" strokeWidth={2} />
            <Area type="monotone" dataKey="Political Amplifier" name="Political Amplifier" stackId="1" stroke="#ec4899" fill="rgba(236,72,153,0.2)" strokeWidth={1.5} />
            <Area type="monotone" dataKey="Frontline Store Employee" name="Frontline Store Employee" stackId="1" stroke="#f59e0b" fill="rgba(245,158,11,0.2)" strokeWidth={1.5} />
            <Area type="monotone" dataKey="Progressive Supporter" name="Progressive Supporter" stackId="1" stroke="#22c55e" fill="rgba(34,197,94,0.15)" strokeWidth={1.5} />
            <Area type="monotone" dataKey="Price-Focused Mainstream Shopper" name="Price-Focused Mainstream Shopper" stackId="1" stroke="#64748b" fill="rgba(100,116,139,0.1)" strokeWidth={1} />
            <Area type="monotone" dataKey="Woolworths Executive Team" name="Woolworths Executive Team" stackId="1" stroke="#6366f1" fill="rgba(99,102,241,0.15)" strokeWidth={1.5} />
            <Area type="monotone" dataKey="Competitor (Coles)" name="Competitor (Coles)" stackId="1" stroke="#06b6d4" fill="rgba(6,182,212,0.1)" strokeWidth={1} />
          </AreaChart>
        </ResponsiveContainer>
        <div style={{ display: "flex", gap: 20, marginTop: 12, flexWrap: "wrap" }}>
          {Object.entries(SEGMENT_COLORS).map(([n, c]) => (
            <div key={n} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#94a3b8", fontFamily: FONTS.mono }}>
              <div style={{ width: 8, height: 8, borderRadius: 2, background: c }} /> {n}
            </div>
          ))}
        </div>
      </div>

      {/* Stakeholder Segments */}
      <div style={{ padding: "20px 24px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, marginBottom: 24 }}>
        <div style={{ ...labelStyle, marginBottom: 16 }}>Stakeholder Impact Breakdown</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
          {segments.map((seg, i) => (
            <div key={seg.name} onClick={() => setActiveSegment(activeSegment === i ? null : i)}
              style={{
                padding: "16px 18px",
                background: activeSegment === i ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.02)",
                border: `1px solid ${activeSegment === i ? seg.color + "66" : "rgba(255,255,255,0.04)"}`,
                borderRadius: 6, cursor: "pointer", transition: "all 0.2s ease",
              }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: seg.color }} />
                <span style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>{seg.name}</span>
              </div>
              <div style={{ display: "flex", gap: 16, fontSize: 11, color: "#64748b", fontFamily: FONTS.mono, flexWrap: "wrap" }}>
                <span>{seg.agents} agents</span>
                <span>{seg.actionShare}% of discourse</span>
                <span>{seg.totalActions} actions</span>
              </div>
              <div style={{ marginTop: 6, fontSize: 11, color: "#475569", fontFamily: FONTS.mono }}>
                Dominant: <span style={{ color: seg.color }}>{seg.dominantAction}</span>
              </div>
              {activeSegment === i && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.06)", fontSize: 12, color: "#94a3b8", lineHeight: 1.7 }}>
                  {Object.entries(seg.actionCounts).map(([action, count]) => (
                    <div key={action} style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>{action.replace(/_/g, " ")}</span>
                      <span style={{ color: "#cbd5e1" }}>{count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Agent Posts */}
      <div style={{ padding: "20px 24px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, marginBottom: 24 }}>
        <div style={{ ...labelStyle, marginBottom: 16 }}>Agent Posts — First 20</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {posts.map(post => (
            <div key={post.post_id} style={{ padding: "12px 16px", background: "rgba(255,255,255,0.01)", borderRadius: 6, border: `1px solid ${(SEGMENT_COLORS[post.segment] || "#475569")}33` }}>
              <div style={{ display: "flex", gap: 10, marginBottom: 6, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ width: 8, height: 8, borderRadius: 2, background: SEGMENT_COLORS[post.segment] || "#94a3b8", flexShrink: 0 }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: "#e2e8f0", fontFamily: FONTS.mono }}>{post.agent_name}</span>
                <span style={{ fontSize: 11, color: "#475569", fontFamily: FONTS.mono }}>{post.segment}</span>
                <span style={{ marginLeft: "auto", fontSize: 10, color: "#f59e0b", fontFamily: FONTS.mono, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  {post.action.replace(/_/g, " ")}
                </span>
              </div>
              <div style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.5, paddingLeft: 18 }}>{post.content}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Risk Flags */}
      <div style={{ padding: "20px 24px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 8, marginBottom: 24 }}>
        <div style={{ ...labelStyle, marginBottom: 16 }}>Predicted Risk Signals</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {MOCK_RISK_FLAGS.map((flag, i) => (
            <div key={i} style={{ display: "flex", gap: 14, padding: "14px 16px", background: "rgba(255,255,255,0.01)", borderRadius: 6, border: "1px solid rgba(255,255,255,0.03)" }}>
              <div style={{ paddingTop: 2 }}><SeverityBadge severity={flag.severity} /></div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", marginBottom: 4 }}>{flag.title}</div>
                <div style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.5 }}>{flag.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Generate Report Button */}
      <button onClick={onGenerateReport} style={{
        width: "100%", padding: "16px", borderRadius: 8, fontSize: 15, fontWeight: 600,
        fontFamily: FONTS.mono, cursor: "pointer", letterSpacing: "0.04em",
        background: "linear-gradient(135deg, rgba(99,102,241,0.3), rgba(99,102,241,0.15))",
        color: "#c7d2fe", border: "1px solid rgba(99,102,241,0.4)", transition: "all 0.3s ease",
      }}>
        GENERATE ADVISORY REPORT
      </button>
    </div>
  );
}

// ============================================================
// STAGE 4: ADVISORY REPORT
// ============================================================
function AdvisoryReport({ onBack }) {
  const [advisoryText, setAdvisoryText] = useState("");

  useEffect(() => {
    const full = `RECOMMENDATION: ${MOCK_ADVISORY.recommendation}\n\n${MOCK_ADVISORY.summary}\n\nRecommended actions:\n${MOCK_ADVISORY.actions.map((a, i) => `${i + 1}. ${a}`).join("\n")}`;
    let idx = 0;
    const interval = setInterval(() => {
      idx += 2;
      setAdvisoryText(full.slice(0, idx));
      if (idx >= full.length) clearInterval(interval);
    }, 15);
    return () => clearInterval(interval);
  }, []);

  return (
    <div>
      <div style={{ padding: "28px", background: "rgba(99,102,241,0.04)", border: "1px solid rgba(99,102,241,0.15)", borderRadius: 8, marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#818cf8", boxShadow: "0 0 8px rgba(99,102,241,0.5)" }} />
          <div style={{ ...labelStyle, marginBottom: 0, color: "#818cf8", fontSize: 12 }}>ManaSim Advisory Report</div>
        </div>
        <div style={{
          fontSize: 14, color: "#cbd5e1", lineHeight: 1.8, fontFamily: FONTS.sans, whiteSpace: "pre-wrap",
          padding: "20px 24px", background: "rgba(0,0,0,0.2)", borderRadius: 6, border: "1px solid rgba(255,255,255,0.04)",
          minHeight: 200,
        }}>
          {advisoryText}
          <span style={{ opacity: advisoryText.length < 500 ? 1 : 0, transition: "opacity 0.3s", color: "#818cf8" }}>|</span>
        </div>
      </div>

      <div style={{ display: "flex", gap: 12 }}>
        <button onClick={onBack} style={{
          flex: 1, padding: "14px", borderRadius: 8, fontSize: 13, fontFamily: FONTS.mono,
          background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)",
          color: "#94a3b8", cursor: "pointer",
        }}>
          ← Back to Results
        </button>
        <button style={{
          flex: 1, padding: "14px", borderRadius: 8, fontSize: 13, fontFamily: FONTS.mono,
          background: "rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.3)",
          color: "#818cf8", cursor: "pointer",
        }}>
          Export PDF
        </button>
        <button onClick={() => window.location.reload()} style={{
          flex: 1, padding: "14px", borderRadius: 8, fontSize: 13, fontFamily: FONTS.mono,
          background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.2)",
          color: "#4ade80", cursor: "pointer",
        }}>
          New Simulation
        </button>
      </div>
    </div>
  );
}

// ============================================================
// MAIN APP — ORCHESTRATES ALL STAGES
// ============================================================
export default function ManaSimDashboard() {
  const [stage, setStage] = useState(0); // 0=input, 1=processing, 2=results, 3=report
  const [inputData, setInputData] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const link = document.createElement("link");
    link.href = "https://fonts.googleapis.com/css2?family=Instrument+Serif&family=JetBrains+Mono:wght@400;500;600;700&family=DM+Sans:wght@400;500;600&display=swap";
    link.rel = "stylesheet";
    document.head.appendChild(link);
    setTimeout(() => setLoaded(true), 200);
  }, []);

  const stageNames = ["Input", "Simulation", "Results", "Advisory"];

  return (
    <div style={{
      minHeight: "100vh", background: "#0c0f1a", color: "#e2e8f0", fontFamily: FONTS.sans,
      opacity: loaded ? 1 : 0, transition: "opacity 0.6s ease",
    }}>
      {/* Grid bg */}
      <div style={{ position: "fixed", inset: 0, backgroundImage: "radial-gradient(rgba(255,255,255,0.02) 1px, transparent 1px)", backgroundSize: "24px 24px", pointerEvents: "none", zIndex: 0 }} />

      <div style={{ position: "relative", zIndex: 1, maxWidth: 1200, margin: "0 auto", padding: "32px 24px" }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, flexWrap: "wrap", gap: 16 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e", boxShadow: "0 0 8px rgba(34,197,94,0.5)" }} />
              <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.12em", color: "#64748b", fontFamily: FONTS.mono }}>ManaSim Policy Advisor</span>
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 400, fontFamily: FONTS.serif, margin: 0, lineHeight: 1.2, color: "#f1f5f9" }}>
              {stage === 0 ? "Configure Simulation" : stage === 1 ? "Running Swarm Intelligence" : stage === 3 ? "Advisory Report" : "Swarm Intelligence Analysis"}
            </h1>
          </div>
          {stage >= 2 && (
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 11, color: "#64748b", fontFamily: FONTS.mono }}>SIMULATION COMPLETE</div>
              <div style={{ fontSize: 13, color: "#94a3b8", fontFamily: FONTS.mono }}>25 agents · 7 segments · 336 rounds</div>
            </div>
          )}
        </div>

        {/* Step Indicator */}
        <div style={{ display: "flex", justifyContent: "center" }}>
          <StepIndicator steps={stageNames} current={stage} />
        </div>

        {/* Stage Content */}
        {stage === 0 && (
          <InputStage onSubmit={(data) => { setInputData(data); setStage(1); }} />
        )}
        {stage === 1 && (
          <ProcessingStage onComplete={() => setStage(2)} />
        )}
        {stage === 2 && (
          <ResultsDashboard inputData={inputData} onGenerateReport={() => setStage(3)} />
        )}
        {stage === 3 && (
          <AdvisoryReport onBack={() => setStage(2)} />
        )}

        {/* Footer */}
        <div style={{ textAlign: "center", padding: "32px 0 16px", borderTop: "1px solid rgba(255,255,255,0.04)", marginTop: 32 }}>
          <div style={{ fontSize: 11, color: "#334155", fontFamily: FONTS.mono, letterSpacing: "0.08em" }}>
            MANASIM · SWARM INTELLIGENCE POLICY ADVISOR · HAKAMANA
          </div>
        </div>
      </div>
    </div>
  );
}
