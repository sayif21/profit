import { useState, useEffect, useCallback } from "react";

const PERIODS = [
  { key: "today", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
];

const euro = (n) => "€" + Math.round(Math.abs(n)).toLocaleString("en");
const pct = (n) => n.toFixed(1) + "%";
const rx = (n) => n.toFixed(2) + "x";
const gc = (n) => n >= 0 ? "#16a34a" : "#dc2626";

function compute(p, adSpend) {
  const spend = adSpend ?? 0;
  const fees = p.sales * 0.05;
  const profit = p.sales - p.cogs - fees - spend;
  const roas = spend > 0 ? p.sales / spend : 0;
  const margin = p.sales > 0 ? (profit / p.sales) * 100 : 0;
  const cogsPct = p.sales > 0 ? (p.cogs / p.sales) * 100 : 0;
  const adPct = p.sales > 0 ? (spend / p.sales) * 100 : 0;
  const beRoas = (p.sales - p.cogs - fees) > 0 ? p.sales / (p.sales - p.cogs - fees) : 0;
  return { ...p, fees, profit, roas, margin, cogsPct, adPct, beRoas, adSpend: spend };
}

function KPI({ label, value, sub, color }) {
  return (
    <div style={{ background: "#f8fafc", borderRadius: 10, padding: "14px 16px", border: "1px solid #e2e8f0" }}>
      <div style={{ fontSize: 10, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 600, color: color || "#0f172a", fontFamily: "monospace" }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 3 }}>{sub}</div>}
    </div>
  );
}

function Card({ p, adSpend, onApply }) {
  const [input, setInput] = useState(adSpend ?? 0);
  const c = compute(p, adSpend);
  const pc = gc(c.profit);
  const rc = c.roas >= c.beRoas ? "#16a34a" : c.roas >= c.beRoas * 0.8 ? "#d97706" : "#dc2626";
  const barW = Math.min(100, Math.max(0, c.margin)).toFixed(1);
  const barColor = c.margin > 20 ? "#16a34a" : c.margin > 10 ? "#d97706" : "#dc2626";

  const metrics = [
    { l: "Sales",    v: euro(p.sales),     color: "#0f172a" },
    { l: "COGS",     v: euro(c.cogs),      color: "#64748b" },
    { l: "Fees 5%",  v: euro(c.fees),      color: "#64748b" },
    { l: "Ad spend", v: euro(c.adSpend),   color: "#d97706" },
    { l: "Profit",   v: euro(c.profit),    color: pc },
    { l: "ROAS",     v: rx(c.roas),        color: rc },
    { l: "Margin",   v: pct(c.margin),     color: pc },
    { l: "COGS %",   v: pct(c.cogsPct),   color: "#64748b" },
    { l: "BE ROAS",  v: rx(c.beRoas),      color: "#94a3b8" },
  ];

  return (
    <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#0f172a" }}>{p.name}</div>
          <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 3, fontFamily: "monospace" }}>{p.orders} orders · {p.units} units</div>
        </div>
        <div style={{ padding: "4px 10px", borderRadius: 8, background: c.profit >= 0 ? "#dcfce7" : "#fee2e2", color: pc, fontSize: 13, fontWeight: 600, fontFamily: "monospace" }}>
          {euro(c.profit)}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, marginBottom: 12 }}>
        {metrics.map((m) => (
          <div key={m.l} style={{ background: "#f8fafc", borderRadius: 8, padding: "7px 10px" }}>
            <div style={{ fontSize: 9, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 3 }}>{m.l}</div>
            <div style={{ fontSize: 13, fontWeight: 600, fontFamily: "monospace", color: m.color }}>{m.v}</div>
          </div>
        ))}
      </div>

      <div style={{ height: 3, borderRadius: 2, background: "#e2e8f0", overflow: "hidden", marginBottom: 12 }}>
        <div style={{ height: "100%", width: barW + "%", background: barColor, borderRadius: 2, transition: "width 0.3s" }} />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 8, paddingTop: 10, borderTop: "1px solid #f1f5f9" }}>
        <span style={{ fontSize: 12, color: "#64748b", whiteSpace: "nowrap" }}>Ad spend:</span>
        <input
          type="number"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={{ flex: 1, fontSize: 13, fontFamily: "monospace", padding: "5px 9px", border: "1px solid #e2e8f0", borderRadius: 8, background: "#f8fafc", color: "#0f172a", outline: "none" }}
        />
        <button
          onClick={() => onApply(p.name, parseFloat(input) || 0)}
          style={{ fontSize: 12, padding: "5px 14px", borderRadius: 8, border: "none", background: "#0f172a", color: "#fff", cursor: "pointer", whiteSpace: "nowrap" }}
        >
          Apply
        </button>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [period, setPeriod] = useState("today");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [adSpends, setAdSpends] = useState({});
  const [lastSync, setLastSync] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/shopify?period=${period}`);
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      setData(json);
      setLastSync(new Date().toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" }));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const products = (data?.products || []).map((p) => compute(p, adSpends[p.name]));

  const T = products.reduce((a, p) => ({
    sales: a.sales + p.sales, cogs: a.cogs + p.cogs, fees: a.fees + p.fees,
    adSpend: a.adSpend + p.adSpend, profit: a.profit + p.profit, orders: a.orders + p.orders,
  }), { sales: 0, cogs: 0, fees: 0, adSpend: 0, profit: 0, orders: 0 });

  const tRoas = T.adSpend > 0 ? T.sales / T.adSpend : 0;
  const tMargin = T.sales > 0 ? (T.profit / T.sales) * 100 : 0;

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
      <style>{`* { box-sizing: border-box; margin: 0; padding: 0; } @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>

      {/* Nav */}
      <div style={{ background: "#fff", borderBottom: "1px solid #e2e8f0", padding: "0 28px", height: 54, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#0ea5e9" }} />
          <span style={{ fontWeight: 700, fontSize: 14, color: "#0f172a", letterSpacing: 1 }}>ILLORYA</span>
          <span style={{ color: "#cbd5e1" }}>/</span>
          <span style={{ color: "#94a3b8", fontSize: 13 }}>Profit Dashboard</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {lastSync && <span style={{ fontSize: 11, color: "#94a3b8", fontFamily: "monospace" }}>synced {lastSync}</span>}
          <button onClick={fetchData} disabled={loading} style={{ fontSize: 12, padding: "6px 16px", borderRadius: 8, border: "none", background: loading ? "#e2e8f0" : "#0f172a", color: loading ? "#64748b" : "#fff", cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ display: "inline-block", animation: loading ? "spin 1s linear infinite" : "none" }}>⟳</span>
            {loading ? "Syncing..." : "Refresh"}
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 28px" }}>
        {/* Partial banner */}
        {data?.isPartial && (
          <div style={{ background: "#fffbeb", border: "1px solid #fbbf24", borderRadius: 10, padding: "10px 16px", marginBottom: 20, fontSize: 12, color: "#92400e" }}>
            ⚠️ Partial data — mid-day numbers. Ad spend is manual. Final numbers after midnight.
          </div>
        )}

        {error && (
          <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 10, padding: "10px 16px", marginBottom: 20, fontSize: 12, color: "#991b1b" }}>
            Error: {error}
          </div>
        )}

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: "#0f172a" }}>Overview</h1>
            <p style={{ fontSize: 12, color: "#94a3b8", marginTop: 3 }}>{products.length} products · {T.orders} orders</p>
          </div>
          <div style={{ display: "flex", gap: 4, background: "#f1f5f9", borderRadius: 10, padding: 4 }}>
            {PERIODS.map((p) => (
              <button key={p.key} onClick={() => setPeriod(p.key)} style={{ fontSize: 12, padding: "5px 13px", borderRadius: 7, cursor: "pointer", border: period === p.key ? "1px solid #bae6fd" : "1px solid transparent", background: period === p.key ? "#e0f2fe" : "transparent", color: period === p.key ? "#0369a1" : "#64748b" }}>
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* KPIs */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(5,minmax(0,1fr))", gap: 10, marginBottom: 24 }}>
          <KPI label="Revenue"    value={euro(T.sales)}   sub={T.orders + " orders"} />
          <KPI label="COGS"       value={euro(T.cogs)}    sub={pct(T.sales > 0 ? (T.cogs/T.sales)*100 : 0) + " of rev"} color="#64748b" />
          <KPI label="Fees (5%)"  value={euro(T.fees)}    sub="platform" color="#64748b" />
          <KPI label="Ad Spend"   value={euro(T.adSpend)} sub={"ROAS " + rx(tRoas)} color="#d97706" />
          <KPI label="Net Profit" value={euro(T.profit)}  sub={"margin " + pct(tMargin)} color={gc(T.profit)} />
        </div>

        {/* Cards */}
        <div style={{ fontSize: 11, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 12 }}>Products</div>
        {loading && !data && <div style={{ textAlign: "center", padding: 60, color: "#94a3b8" }}>Loading from Shopify...</div>}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 14 }}>
          {products.map((p) => (
            <Card key={p.name} p={p} adSpend={adSpends[p.name]} onApply={(name, val) => setAdSpends(prev => ({ ...prev, [name]: val }))} />
          ))}
        </div>
      </div>
    </div>
  );
}
