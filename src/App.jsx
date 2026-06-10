import { useState, useEffect, useCallback } from "react";

// --- Utility Functions ---
const formatCurrency = (val) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val || 0);

const formatPercent = (val) =>
  new Intl.NumberFormat("pt-BR", { style: "percent", minimumFractionDigits: 2 }).format((val || 0) / 100);

const parseNumber = (str) => parseFloat(String(str).replace(/[^\d,.-]/g, "").replace(",", ".")) || 0;

// --- Credit Products ---
const PRODUCTS = {
  pessoal: {
    label: "Crédito Pessoal",
    icon: "👤",
    rateMin: 1.8,
    rateMax: 5.5,
    prazoMin: 6,
    prazoMax: 48,
    valorMin: 500,
    valorMax: 50000,
    color: "#2563eb",
  },
  consignado: {
    label: "Crédito Consignado",
    icon: "📋",
    rateMin: 1.2,
    rateMax: 2.1,
    prazoMin: 12,
    prazoMax: 84,
    valorMin: 1000,
    valorMax: 150000,
    color: "#059669",
  },
  veiculo: {
    label: "Financiamento Veículo",
    icon: "🚗",
    rateMin: 1.0,
    rateMax: 2.8,
    prazoMin: 12,
    prazoMax: 60,
    valorMin: 5000,
    valorMax: 300000,
    color: "#7c3aed",
  },
  imobiliario: {
    label: "Crédito Imobiliário",
    icon: "🏠",
    rateMin: 0.65,
    rateMax: 1.2,
    prazoMin: 60,
    prazoMax: 360,
    valorMin: 50000,
    valorMax: 2000000,
    color: "#d97706",
  },
  capital: {
    label: "Capital de Giro",
    icon: "🏢",
    rateMin: 1.5,
    rateMax: 4.0,
    prazoMin: 6,
    prazoMax: 36,
    valorMin: 5000,
    valorMax: 500000,
    color: "#db2777",
  },
};

// Price Table (Price) amortization
function calcPrice(pv, rate, n) {
  const r = rate / 100;
  const pmt = (pv * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const rows = [];
  let saldo = pv;
  for (let i = 1; i <= n; i++) {
    const juros = saldo * r;
    const amort = pmt - juros;
    saldo -= amort;
    rows.push({ parcela: i, pmt, juros, amort, saldo: Math.max(0, saldo) });
  }
  return { pmt, rows, totalPago: pmt * n, totalJuros: pmt * n - pv };
}

// SAC amortization
function calcSAC(pv, rate, n) {
  const r = rate / 100;
  const amort = pv / n;
  const rows = [];
  let saldo = pv;
  let totalPago = 0;
  for (let i = 1; i <= n; i++) {
    const juros = saldo * r;
    const pmt = amort + juros;
    saldo -= amort;
    totalPago += pmt;
    rows.push({ parcela: i, pmt, juros, amort, saldo: Math.max(0, saldo) });
  }
  return { pmt: rows[0].pmt, pmtFinal: rows[rows.length - 1].pmt, rows, totalPago, totalJuros: totalPago - pv };
}

// --- Slider Component ---
function Slider({ label, value, min, max, step = 1, onChange, format }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 13, color: "#94a3b8", fontFamily: "'DM Sans', sans-serif" }}>{label}</span>
        <span style={{ fontSize: 14, fontWeight: 700, color: "#f1f5f9", fontFamily: "'DM Mono', monospace" }}>
          {format ? format(value) : value}
        </span>
      </div>
      <div style={{ position: "relative", height: 6, borderRadius: 3, background: "#1e293b" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            height: "100%",
            width: `${pct}%`,
            borderRadius: 3,
            background: "linear-gradient(90deg, #3b82f6, #06b6d4)",
            transition: "width 0.15s",
          }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          style={{
            position: "absolute",
            top: -7,
            left: 0,
            width: "100%",
            opacity: 0,
            cursor: "pointer",
            height: 20,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: `${pct}%`,
            transform: "translate(-50%, -50%)",
            width: 16,
            height: 16,
            borderRadius: "50%",
            background: "#06b6d4",
            border: "2px solid #0f172a",
            boxShadow: "0 0 8px #06b6d480",
            pointerEvents: "none",
          }}
        />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
        <span style={{ fontSize: 11, color: "#475569" }}>{format ? format(min) : min}</span>
        <span style={{ fontSize: 11, color: "#475569" }}>{format ? format(max) : max}</span>
      </div>
    </div>
  );
}

// --- Main App ---
export default function SimuladorCredito() {
  const [produto, setProduto] = useState("pessoal");
  const [valor, setValor] = useState(10000);
  const [prazo, setPrazo] = useState(24);
  const [taxa, setTaxa] = useState(2.5);
  const [sistema, setSistema] = useState("price");
  const [entrada, setEntrada] = useState(0);
  const [showTabela, setShowTabela] = useState(false);
  const [activeTab, setActiveTab] = useState("simular");

  const prod = PRODUCTS[produto];

  // Reset quando muda produto
  useEffect(() => {
    setValor(Math.round((prod.valorMin + prod.valorMax) / 4));
    setPrazo(Math.round((prod.prazoMin + prod.prazoMax) / 3));
    setTaxa(parseFloat(((prod.rateMin + prod.rateMax) / 2).toFixed(2)));
    setEntrada(0);
  }, [produto]);

  const pv = valor - entrada;
  const result = sistema === "price" ? calcPrice(pv, taxa, prazo) : calcSAC(pv, taxa, prazo);
  const cet = taxa * 1.15; // CET estimado
  const iof = pv * 0.0038 + pv * 0.000082 * Math.min(prazo * 30, 365);

  const Card = ({ children, style }) => (
    <div
      style={{
        background: "rgba(15,23,42,0.8)",
        border: "1px solid rgba(255,255,255,0.06)",
        borderRadius: 16,
        padding: 24,
        backdropFilter: "blur(12px)",
        ...style,
      }}
    >
      {children}
    </div>
  );

  const MetricBox = ({ label, value, sub, accent }) => (
    <div
      style={{
        background: accent ? `${accent}18` : "rgba(255,255,255,0.03)",
        border: `1px solid ${accent ? `${accent}40` : "rgba(255,255,255,0.06)"}`,
        borderRadius: 12,
        padding: "16px 20px",
        flex: 1,
        minWidth: 140,
      }}
    >
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4, fontFamily: "'DM Sans', sans-serif" }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color: accent || "#f1f5f9", fontFamily: "'DM Mono', monospace" }}>
        {value}
      </div>
      {sub && <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>{sub}</div>}
    </div>
  );

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#020817",
        fontFamily: "'DM Sans', sans-serif",
        padding: "32px 16px",
        backgroundImage: `
          radial-gradient(ellipse 60% 40% at 20% 10%, rgba(37,99,235,0.12) 0%, transparent 60%),
          radial-gradient(ellipse 50% 30% at 80% 80%, rgba(6,182,212,0.08) 0%, transparent 60%)
        `,
      }}
    >
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=DM+Mono:wght@400;500;700&display=swap" rel="stylesheet" />

      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 40 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              background: "rgba(37,99,235,0.1)",
              border: "1px solid rgba(37,99,235,0.3)",
              borderRadius: 100,
              padding: "6px 16px",
              marginBottom: 16,
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#3b82f6", display: "inline-block" }} />
            <span style={{ fontSize: 12, color: "#60a5fa", letterSpacing: 1.5, textTransform: "uppercase" }}>
              Simulação de Crédito
            </span>
          </div>
          <h1
            style={{
              fontSize: "clamp(28px, 5vw, 46px)",
              fontWeight: 800,
              color: "#f1f5f9",
              margin: 0,
              lineHeight: 1.1,
              letterSpacing: -1,
            }}
          >
            Proposta de{" "}
            <span
              style={{
                background: "linear-gradient(135deg, #3b82f6, #06b6d4)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Crédito
            </span>
          </h1>
          <p style={{ color: "#64748b", marginTop: 10, fontSize: 15 }}>
            Simule valores, prazos e sistemas de amortização em tempo real
          </p>
        </div>

        {/* Product selector */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 28, justifyContent: "center" }}>
          {Object.entries(PRODUCTS).map(([key, p]) => (
            <button
              key={key}
              onClick={() => setProduto(key)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 18px",
                borderRadius: 10,
                border: `1px solid ${produto === key ? p.color + "80" : "rgba(255,255,255,0.06)"}`,
                background: produto === key ? `${p.color}20` : "rgba(15,23,42,0.6)",
                color: produto === key ? "#f1f5f9" : "#64748b",
                cursor: "pointer",
                fontSize: 13,
                fontWeight: 600,
                transition: "all 0.2s",
                fontFamily: "'DM Sans', sans-serif",
              }}
            >
              <span>{p.icon}</span>
              {p.label}
            </button>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, marginBottom: 24, background: "rgba(15,23,42,0.8)", borderRadius: 12, padding: 4, border: "1px solid rgba(255,255,255,0.06)" }}>
          {[["simular", "⚙️ Simulação"], ["resultado", "📊 Resultado"], ["tabela", "📋 Tabela de Parcelas"]].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              style={{
                flex: 1,
                padding: "10px 12px",
                borderRadius: 8,
                border: "none",
                background: activeTab === key ? "rgba(37,99,235,0.3)" : "transparent",
                color: activeTab === key ? "#93c5fd" : "#475569",
                cursor: "pointer",
                fontSize: 13,
                fontWeight: 600,
                fontFamily: "'DM Sans', sans-serif",
                transition: "all 0.2s",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* TAB: Simulação */}
        {activeTab === "simular" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
            <Card>
              <h3 style={{ color: "#94a3b8", fontSize: 13, textTransform: "uppercase", letterSpacing: 1, marginBottom: 24, marginTop: 0 }}>
                Parâmetros do Crédito
              </h3>
              <Slider
                label="Valor do Crédito"
                value={valor}
                min={prod.valorMin}
                max={prod.valorMax}
                step={prod.valorMax > 50000 ? 1000 : 100}
                onChange={setValor}
                format={formatCurrency}
              />
              <Slider
                label="Entrada / Sinal"
                value={entrada}
                min={0}
                max={Math.round(valor * 0.7)}
                step={100}
                onChange={setEntrada}
                format={formatCurrency}
              />
              <Slider
                label="Prazo (meses)"
                value={prazo}
                min={prod.prazoMin}
                max={prod.prazoMax}
                step={6}
                onChange={setPrazo}
                format={(v) => `${v} meses`}
              />
              <Slider
                label="Taxa de Juros (% a.m.)"
                value={taxa}
                min={prod.rateMin}
                max={prod.rateMax}
                step={0.05}
                onChange={setTaxa}
                format={(v) => `${v.toFixed(2)}%`}
              />
            </Card>

            <Card>
              <h3 style={{ color: "#94a3b8", fontSize: 13, textTransform: "uppercase", letterSpacing: 1, marginBottom: 24, marginTop: 0 }}>
                Sistema de Amortização
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {[
                  ["price", "Tabela Price (PMT Fixo)", "Parcelas iguais durante todo o período. Mais comum em crédito pessoal e veículos."],
                  ["sac", "SAC (Amortização Constante)", "Amortização fixa, juros decrescentes. Parcelas diminuem ao longo do tempo."],
                ].map(([key, name, desc]) => (
                  <div
                    key={key}
                    onClick={() => setSistema(key)}
                    style={{
                      padding: 16,
                      borderRadius: 12,
                      border: `1px solid ${sistema === key ? "#3b82f680" : "rgba(255,255,255,0.06)"}`,
                      background: sistema === key ? "rgba(59,130,246,0.1)" : "rgba(255,255,255,0.02)",
                      cursor: "pointer",
                      transition: "all 0.2s",
                    }}
                  >
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <div
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: "50%",
                          border: `2px solid ${sistema === key ? "#3b82f6" : "#334155"}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {sistema === key && (
                          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#3b82f6" }} />
                        )}
                      </div>
                      <span style={{ color: "#f1f5f9", fontWeight: 600, fontSize: 14 }}>{name}</span>
                    </div>
                    <p style={{ color: "#64748b", fontSize: 12, margin: "8px 0 0 26px", lineHeight: 1.5 }}>{desc}</p>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 24, padding: 16, background: "rgba(6,182,212,0.05)", borderRadius: 12, border: "1px solid rgba(6,182,212,0.15)" }}>
                <div style={{ fontSize: 12, color: "#06b6d4", marginBottom: 8, fontWeight: 600 }}>📋 Produto selecionado</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#f1f5f9" }}>{prod.icon} {prod.label}</div>
                <div style={{ fontSize: 12, color: "#475569", marginTop: 6 }}>
                  Prazo: {prod.prazoMin}–{prod.prazoMax} meses &nbsp;|&nbsp;
                  Taxa: {prod.rateMin.toFixed(2)}–{prod.rateMax.toFixed(2)}% a.m.
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* TAB: Resultado */}
        {activeTab === "resultado" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Metrics row */}
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <MetricBox
                label={sistema === "price" ? "Parcela Fixa" : "1ª Parcela"}
                value={formatCurrency(result.pmt)}
                sub={sistema === "sac" ? `Última: ${formatCurrency(result.pmtFinal)}` : `${prazo}x fixas`}
                accent="#3b82f6"
              />
              <MetricBox
                label="Total a Pagar"
                value={formatCurrency(result.totalPago + entrada)}
                sub="Incluindo entrada"
                accent="#06b6d4"
              />
              <MetricBox
                label="Total de Juros"
                value={formatCurrency(result.totalJuros)}
                sub={`${((result.totalJuros / pv) * 100).toFixed(1)}% do principal`}
                accent="#f59e0b"
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
              <Card>
                <h3 style={{ color: "#94a3b8", fontSize: 13, textTransform: "uppercase", letterSpacing: 1, marginBottom: 20, marginTop: 0 }}>
                  Composição do Crédito
                </h3>
                {[
                  ["Valor Solicitado", formatCurrency(valor), "#f1f5f9"],
                  ["Entrada / Sinal", formatCurrency(entrada), "#10b981"],
                  ["Valor Financiado", formatCurrency(pv), "#3b82f6"],
                  ["Prazo", `${prazo} meses (${(prazo / 12).toFixed(1)} anos)`, "#f1f5f9"],
                  ["Taxa Nominal", `${taxa.toFixed(2)}% a.m. / ${((Math.pow(1 + taxa / 100, 12) - 1) * 100).toFixed(2)}% a.a.`, "#f1f5f9"],
                  ["CET Estimado", `${cet.toFixed(2)}% a.m.`, "#f59e0b"],
                  ["IOF Estimado", formatCurrency(iof), "#ef4444"],
                  ["Sistema", sistema === "price" ? "Tabela Price" : "SAC", "#a78bfa"],
                ].map(([k, v, c]) => (
                  <div
                    key={k}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "10px 0",
                      borderBottom: "1px solid rgba(255,255,255,0.04)",
                    }}
                  >
                    <span style={{ color: "#64748b", fontSize: 13 }}>{k}</span>
                    <span style={{ color: c, fontSize: 13, fontWeight: 600, fontFamily: "'DM Mono', monospace" }}>{v}</span>
                  </div>
                ))}
              </Card>

              <Card>
                <h3 style={{ color: "#94a3b8", fontSize: 13, textTransform: "uppercase", letterSpacing: 1, marginBottom: 20, marginTop: 0 }}>
                  Distribuição de Pagamento
                </h3>
                {/* Mini bar chart */}
                {[
                  ["Principal", pv, result.totalPago, "#3b82f6"],
                  ["Juros", result.totalJuros, result.totalPago, "#f59e0b"],
                  ["IOF", iof, result.totalPago, "#ef4444"],
                ].map(([label, val, total, color]) => {
                  const pct = (val / total) * 100;
                  return (
                    <div key={label} style={{ marginBottom: 16 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                        <span style={{ color: "#94a3b8", fontSize: 13 }}>{label}</span>
                        <span style={{ color: "#f1f5f9", fontSize: 13, fontWeight: 700, fontFamily: "'DM Mono', monospace" }}>
                          {formatCurrency(val)} <span style={{ color: "#475569", fontWeight: 400 }}>({pct.toFixed(1)}%)</span>
                        </span>
                      </div>
                      <div style={{ height: 8, background: "#1e293b", borderRadius: 4 }}>
                        <div
                          style={{
                            height: "100%",
                            width: `${pct}%`,
                            background: color,
                            borderRadius: 4,
                            transition: "width 0.5s ease",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}

                <div style={{ marginTop: 24, padding: 14, background: "rgba(16,185,129,0.08)", borderRadius: 10, border: "1px solid rgba(16,185,129,0.2)" }}>
                  <div style={{ fontSize: 12, color: "#10b981", marginBottom: 4 }}>💡 Economia comparativa</div>
                  <div style={{ fontSize: 12, color: "#64748b", lineHeight: 1.6 }}>
                    {sistema === "sac"
                      ? `No SAC você paga ${formatCurrency(Math.abs(calcPrice(pv, taxa, prazo).totalJuros - result.totalJuros))} a menos em juros comparado à Tabela Price.`
                      : `Na Price você paga ${formatCurrency(Math.abs(result.totalJuros - calcSAC(pv, taxa, prazo).totalJuros))} a mais em juros que no SAC. Porém tem parcelas fixas e previsíveis.`}
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* TAB: Tabela de Parcelas */}
        {activeTab === "tabela" && (
          <Card>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ color: "#94a3b8", fontSize: 13, textTransform: "uppercase", letterSpacing: 1, margin: 0 }}>
                Evolução das Parcelas — {sistema === "price" ? "Tabela Price" : "SAC"}
              </h3>
              <span style={{ fontSize: 12, color: "#475569" }}>{prazo} parcelas</span>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr>
                    {["#", "Vencimento", "Parcela", "Amortização", "Juros", "Saldo Devedor"].map((h) => (
                      <th
                        key={h}
                        style={{
                          padding: "10px 12px",
                          textAlign: "right",
                          color: "#475569",
                          fontWeight: 600,
                          borderBottom: "1px solid rgba(255,255,255,0.06)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows.slice(0, 60).map((row, i) => {
                    const venc = new Date();
                    venc.setMonth(venc.getMonth() + row.parcela);
                    return (
                      <tr
                        key={i}
                        style={{
                          background: i % 2 === 0 ? "rgba(255,255,255,0.01)" : "transparent",
                        }}
                      >
                        <td style={{ padding: "9px 12px", color: "#64748b", textAlign: "right", fontFamily: "'DM Mono', monospace" }}>
                          {row.parcela}
                        </td>
                        <td style={{ padding: "9px 12px", color: "#94a3b8", textAlign: "right" }}>
                          {venc.toLocaleDateString("pt-BR", { month: "short", year: "numeric" })}
                        </td>
                        <td style={{ padding: "9px 12px", color: "#60a5fa", fontWeight: 700, textAlign: "right", fontFamily: "'DM Mono', monospace" }}>
                          {formatCurrency(row.pmt)}
                        </td>
                        <td style={{ padding: "9px 12px", color: "#34d399", textAlign: "right", fontFamily: "'DM Mono', monospace" }}>
                          {formatCurrency(row.amort)}
                        </td>
                        <td style={{ padding: "9px 12px", color: "#fbbf24", textAlign: "right", fontFamily: "'DM Mono', monospace" }}>
                          {formatCurrency(row.juros)}
                        </td>
                        <td style={{ padding: "9px 12px", color: "#f1f5f9", textAlign: "right", fontFamily: "'DM Mono', monospace" }}>
                          {formatCurrency(row.saldo)}
                        </td>
                      </tr>
                    );
                  })}
                  {result.rows.length > 60 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: 12, color: "#475569", fontSize: 12 }}>
                        ... {result.rows.length - 60} parcelas omitidas para brevidade
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr style={{ borderTop: "1px solid rgba(255,255,255,0.1)" }}>
                    <td colSpan={2} style={{ padding: "12px", color: "#64748b", fontSize: 13, fontWeight: 700 }}>TOTAL</td>
                    <td style={{ padding: "12px", color: "#60a5fa", fontWeight: 800, textAlign: "right", fontFamily: "'DM Mono', monospace" }}>
                      {formatCurrency(result.totalPago)}
                    </td>
                    <td style={{ padding: "12px", color: "#34d399", fontWeight: 800, textAlign: "right", fontFamily: "'DM Mono', monospace" }}>
                      {formatCurrency(pv)}
                    </td>
                    <td style={{ padding: "12px", color: "#fbbf24", fontWeight: 800, textAlign: "right", fontFamily: "'DM Mono', monospace" }}>
                      {formatCurrency(result.totalJuros)}
                    </td>
                    <td style={{ padding: "12px", color: "#475569", textAlign: "right" }}>—</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>
        )}

        {/* Footer */}
        <div style={{ textAlign: "center", marginTop: 32, color: "#1e293b", fontSize: 12 }}>
          Simulação meramente ilustrativa • IOF e CET são estimativas • Consulte um gerente para proposta oficial
        </div>
      </div>
    </div>
  );
}
