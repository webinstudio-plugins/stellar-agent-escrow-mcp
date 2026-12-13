/**
 * OrbitEscrow — Dark Institutional Web UI (Self-Contained HTML + CSS + Vanilla JS)
 * Brand: Webin Studio (webinstudio-plugins / support@webinstudio.co.kr)
 */

function safeJsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

function escapeAttr(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function renderDashboardHtml({ baseUrl, config, liveProof }) {
  const safeBaseUrl = escapeAttr(baseUrl);
  const bootstrapJson = safeJsonForScript({
    baseUrl,
    network: config.network,
    horizonUrl: config.horizonUrl,
    explorerBaseUrl: config.explorerBaseUrl,
    liveProof: liveProof || null,
  });

  const hasHappyProof = Boolean(liveProof?.happyPath?.claimTxHash);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>OrbitEscrow — Verifiable AI Agent Escrow &amp; Micro-Settlement on Stellar Layer 1</title>
  <meta name="description" content="Trustless AI agent task escrow and instant micro-settlement powered by native Stellar Layer-1 Claimable Balances, Time-Bound Predicates, SHA-256 Receipt Anchoring, SEP-0007, and Streamable HTTP MCP." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg-canvas: #060911;
      --bg-panel: #0B111E;
      --bg-surface: #101829;
      --bg-input: #070C17;
      --border-subtle: #1B263B;
      --border-strong: #2A3B59;
      --text-primary: #EDF2F9;
      --text-secondary: #94A3B8;
      --text-muted: #64748B;
      --accent-stellar: #38BDF8;
      --accent-stellar-dim: rgba(56, 189, 248, 0.12);
      --accent-amber: #F59E0B;
      --accent-amber-dim: rgba(245, 158, 11, 0.13);
      --accent-emerald: #10B981;
      --accent-emerald-dim: rgba(16, 185, 129, 0.13);
      --accent-rose: #F43F5E;
      --accent-rose-dim: rgba(244, 63, 94, 0.13);
      --font-sans: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
      --radius-sm: 6px;
      --radius-md: 10px;
      --radius-lg: 14px;
    }

    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--bg-canvas);
      color: var(--text-primary);
      font-family: var(--font-sans);
      font-size: 14px;
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }

    body {
      background-image:
        radial-gradient(ellipse 80% 45% at 50% -10%, rgba(56, 189, 248, 0.09), transparent 70%),
        linear-gradient(180deg, #060911 0%, #05080F 100%);
      min-height: 100vh;
    }

    a { color: var(--accent-stellar); text-decoration: none; }
    a:hover { text-decoration: underline; }

    .container {
      max-width: 1220px;
      margin: 0 auto;
      padding: 0 20px;
    }

    /* Top Bar */
    .topbar {
      position: sticky;
      top: 0;
      z-index: 40;
      background: rgba(6, 9, 17, 0.88);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border-subtle);
    }

    .topbar-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      height: 62px;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 11px;
      font-weight: 700;
      letter-spacing: -0.02em;
      font-size: 16px;
      color: var(--text-primary);
    }

    .brand-badge {
      font-family: var(--font-mono);
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      padding: 2px 7px;
      border-radius: 999px;
      background: var(--accent-stellar-dim);
      color: var(--accent-stellar);
      border: 1px solid rgba(56, 189, 248, 0.3);
    }

    .nav-links {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .nav-link {
      color: var(--text-secondary);
      font-size: 13px;
      font-weight: 500;
      padding: 6px 11px;
      border-radius: var(--radius-sm);
      transition: background 0.15s, color 0.15s;
    }

    .nav-link:hover {
      background: var(--bg-surface);
      color: var(--text-primary);
      text-decoration: none;
    }

    .net-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-family: var(--font-mono);
      font-size: 11.5px;
      color: var(--text-secondary);
      background: var(--bg-panel);
      border: 1px solid var(--border-subtle);
      border-radius: 999px;
      padding: 5px 12px;
      white-space: nowrap;
    }

    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--accent-emerald);
      box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.6);
      animation: pulse 2.2s infinite;
    }

    @keyframes pulse {
      0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.55); }
      70% { box-shadow: 0 0 0 7px rgba(16, 185, 129, 0); }
      100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
    }

    /* Hero */
    .hero {
      padding: 36px 0 24px;
    }

    .hero-grid {
      display: grid;
      grid-template-columns: 1.55fr 1fr;
      gap: 24px;
      align-items: stretch;
    }

    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-family: var(--font-mono);
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--accent-stellar);
      margin-bottom: 10px;
    }

    h1 {
      margin: 0 0 12px;
      font-size: clamp(26px, 3.2vw, 38px);
      line-height: 1.14;
      letter-spacing: -0.03em;
      font-weight: 700;
      color: #F8FAFC;
    }

    .hero-sub {
      margin: 0 0 20px;
      color: var(--text-secondary);
      font-size: 15px;
      max-width: 64ch;
    }

    .primitive-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .chip {
      font-family: var(--font-mono);
      font-size: 11.5px;
      color: #CBD5E1;
      background: var(--bg-panel);
      border: 1px solid var(--border-subtle);
      padding: 4px 10px;
      border-radius: var(--radius-sm);
    }

    /* Telemetry Box */
    .telemetry-card {
      background: var(--bg-panel);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      padding: 18px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      align-content: center;
    }

    .kpi {
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      padding: 12px 14px;
    }

    .kpi-label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-muted);
      margin-bottom: 4px;
    }

    .kpi-value {
      font-family: var(--font-mono);
      font-size: 17px;
      font-weight: 600;
      color: var(--text-primary);
      font-variant-numeric: tabular-nums;
    }

    .kpi-sub {
      font-size: 11.5px;
      color: var(--text-secondary);
      margin-top: 2px;
    }

    /* Verified Proof Ribbon */
    .proof-ribbon {
      margin: 4px 0 28px;
      background: linear-gradient(90deg, rgba(16, 185, 129, 0.08), rgba(56, 189, 248, 0.06));
      border: 1px solid rgba(16, 185, 129, 0.28);
      border-radius: var(--radius-md);
      padding: 13px 16px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .proof-ribbon-left {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 13px;
    }

    .proof-links {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    /* Sections */
    .section {
      margin-bottom: 34px;
    }

    .section-head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 16px;
      flex-wrap: wrap;
    }

    .section-title {
      margin: 0;
      font-size: 19px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }

    .section-desc {
      margin: 4px 0 0;
      color: var(--text-secondary);
      font-size: 13.5px;
    }

    /* Stepper */
    .stepper {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      margin-bottom: 18px;
    }

    .step-indicator {
      background: var(--bg-panel);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      padding: 12px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .step-indicator.active { border-color: var(--accent-stellar); background: rgba(56, 189, 248, 0.06); }
    .step-indicator.done { border-color: rgba(16, 185, 129, 0.45); background: rgba(16, 185, 129, 0.05); }

    .step-num {
      font-family: var(--font-mono);
      font-size: 12px;
      font-weight: 600;
      color: var(--accent-stellar);
    }

    .step-title {
      font-weight: 600;
      font-size: 13.5px;
    }

    /* Panels & Cards */
    .panel {
      background: var(--bg-panel);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      padding: 20px;
      margin-bottom: 16px;
    }

    .panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
      flex-wrap: wrap;
    }

    .panel-title {
      font-size: 15.5px;
      font-weight: 600;
      margin: 0;
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 999px;
      border: 1px solid transparent;
    }

    .badge-idle { background: rgba(100, 116, 139, 0.14); color: var(--text-secondary); border-color: var(--border-subtle); }
    .badge-info { background: var(--accent-stellar-dim); color: var(--accent-stellar); border-color: rgba(56, 189, 248, 0.35); }
    .badge-amber { background: var(--accent-amber-dim); color: var(--accent-amber); border-color: rgba(245, 158, 11, 0.35); }
    .badge-ok { background: var(--accent-emerald-dim); color: var(--accent-emerald); border-color: rgba(16, 185, 129, 0.35); }
    .badge-err { background: var(--accent-rose-dim); color: var(--accent-rose); border-color: rgba(244, 63, 94, 0.35); }

    /* Buttons */
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-family: var(--font-sans);
      font-size: 13.5px;
      font-weight: 600;
      padding: 10px 16px;
      border-radius: var(--radius-sm);
      border: 1px solid transparent;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .btn:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }

    .btn-primary {
      background: #0EA5E9;
      color: #04101B;
      border-color: #38BDF8;
    }
    .btn-primary:hover:not(:disabled) { background: #38BDF8; }

    .btn-amber {
      background: #D97706;
      color: #FFFBEB;
      border-color: #F59E0B;
    }
    .btn-amber:hover:not(:disabled) { background: #F59E0B; color: #1A1002; }

    .btn-emerald {
      background: #059669;
      color: #ECFDF5;
      border-color: #10B981;
    }
    .btn-emerald:hover:not(:disabled) { background: #10B981; color: #022015; }

    .btn-ghost {
      background: var(--bg-surface);
      color: var(--text-primary);
      border-color: var(--border-strong);
      font-size: 12.5px;
      padding: 7px 12px;
    }
    .btn-ghost:hover:not(:disabled) {
      border-color: var(--accent-stellar);
      color: var(--accent-stellar);
    }

    .btn-sm {
      font-size: 12px;
      padding: 5px 10px;
    }

    /* Forms */
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }

    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }

    .grid-2 > *, .grid-3 > * {
      min-width: 0;
    }

    .field {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 12px;
      min-width: 0;
    }

    .field label {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-secondary);
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
    }

    input, textarea, select {
      width: 100%;
      background: var(--bg-input);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-sm);
      color: var(--text-primary);
      font-family: var(--font-mono);
      font-size: 12.5px;
      padding: 9px 11px;
      outline: none;
      transition: border-color 0.15s;
    }

    input:focus, textarea:focus, select:focus {
      border-color: var(--accent-stellar);
    }

    textarea {
      resize: vertical;
      min-height: 92px;
      line-height: 1.5;
    }

    /* Result Surfaces */
    .agent-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      padding: 14px;
    }

    .mono { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
    .break-all { word-break: break-all; }

    .kv-list {
      display: grid;
      gap: 8px;
      margin-top: 10px;
    }

    .kv-row {
      display: grid;
      grid-template-columns: 160px 1fr;
      gap: 10px;
      font-size: 12.5px;
      padding: 7px 10px;
      background: rgba(6, 9, 17, 0.55);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      align-items: start;
    }

    .kv-k {
      color: var(--text-muted);
      font-weight: 500;
    }

    .kv-v {
      color: var(--text-primary);
      font-family: var(--font-mono);
      font-size: 12px;
      word-break: break-all;
    }

    .alert {
      border-radius: var(--radius-sm);
      padding: 10px 13px;
      font-size: 12.5px;
      margin-top: 12px;
      border: 1px solid transparent;
    }
    .alert-err { background: var(--accent-rose-dim); border-color: rgba(244, 63, 94, 0.35); color: #FDA4AF; }
    .alert-ok { background: var(--accent-emerald-dim); border-color: rgba(16, 185, 129, 0.35); color: #6EE7B7; }
    .alert-info { background: var(--accent-stellar-dim); border-color: rgba(56, 189, 248, 0.3); color: #BAE6FD; }

    .pill-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 12px;
    }

    .tab-btn {
      background: var(--bg-surface);
      color: var(--text-secondary);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      padding: 7px 13px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .tab-btn.active {
      background: var(--accent-stellar-dim);
      color: var(--accent-stellar);
      border-color: rgba(56, 189, 248, 0.45);
    }

    pre.code-out {
      margin: 12px 0 0;
      padding: 14px;
      background: #04070E;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      font-family: var(--font-mono);
      font-size: 12px;
      line-height: 1.5;
      color: #CBD5E1;
      overflow-x: auto;
      max-height: 420px;
    }

    .hidden { display: none !important; }

    .actions-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
    }

    .footer {
      border-top: 1px solid var(--border-subtle);
      padding: 24px 0 42px;
      margin-top: 32px;
      color: var(--text-muted);
      font-size: 12.5px;
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 14px;
    }

    @media (max-width: 920px) {
      .hero-grid, .stepper, .grid-2, .grid-3 { grid-template-columns: 1fr; }
      .nav-links { display: none; }
      .kv-row { grid-template-columns: 1fr; gap: 4px; }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="container topbar-inner">
      <div class="brand">
        <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="11" stroke="#38BDF8" stroke-width="1.8" stroke-dasharray="4 3" />
          <ellipse cx="14" cy="14" rx="12" ry="5.5" transform="rotate(-24 14 14)" stroke="#F59E0B" stroke-width="1.6" />
          <circle cx="14" cy="14" r="3.4" fill="#10B981" />
        </svg>
        <span>OrbitEscrow</span>
        <span class="brand-badge">Stellar L1</span>
      </div>

      <nav class="nav-links" aria-label="Primary sections">
        <a class="nav-link" href="#walkthrough">Live Demo</a>
        <a class="nav-link" href="#inspector">Ledger Inspector</a>
        <a class="nav-link" href="#mcp-tester">MCP Tester</a>
        <a class="nav-link" href="/api/health" target="_blank" rel="noopener">REST API</a>
      </nav>

      <div class="net-pill" id="netPill">
        <span class="pulse-dot"></span>
        <span id="netStatusText">Connecting Horizon Testnet…</span>
      </div>
    </div>
  </header>

  <main class="container">
    <!-- Hero -->
    <section class="hero">
      <div class="hero-grid">
        <div>
          <div class="eyebrow">Stellar Hacks: Full Orbit · Webin Studio</div>
          <h1>Verifiable AI Agent Task Escrow &amp; Instant Micro-Settlement</h1>
          <p class="hero-sub">
            Zero-custodian escrow protocol for autonomous AI agents built natively on <strong>Stellar Layer 1</strong>.
            Lock XLM into time-bound <strong>Claimable Balances</strong> bound to SHA-256 task specs via <code>Memo.hash</code>,
            settle atomically with on-chain <code>ManageData</code> deliverable receipts, and verify via <strong>Streamable HTTP MCP</strong>.
          </p>
          <div class="primitive-chips">
            <span class="chip">Claimable Balances</span>
            <span class="chip">Time-Bound Refund Predicates</span>
            <span class="chip">Memo.hash SHA-256 Binding</span>
            <span class="chip">ManageData Receipts</span>
            <span class="chip">SEP-0007 URIs</span>
            <span class="chip">MCP JSON-RPC 2.0</span>
          </div>
        </div>

        <div class="telemetry-card">
          <div class="kpi">
            <div class="kpi-label">Testnet Ledger</div>
            <div class="kpi-value" id="kpiLedger">—</div>
            <div class="kpi-sub" id="kpiLedgerTime">Horizon Testnet live</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Base L1 Fee</div>
            <div class="kpi-value" id="kpiFee">0.00001 XLM</div>
            <div class="kpi-sub">Sub-cent micro-settlement</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Consensus Finality</div>
            <div class="kpi-value">~5.0 sec</div>
            <div class="kpi-sub">Deterministic SCP</div>
          </div>
          <div class="kpi">
            <div class="kpi-label">Custody Risk</div>
            <div class="kpi-value" style="color:var(--accent-emerald);">0 Custodian</div>
            <div class="kpi-sub">Auto-expiry L1 refund</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Verified On-Chain Proof Ribbon -->
    <section id="proofRibbon" class="proof-ribbon ${hasHappyProof ? "" : "hidden"}">
      <div class="proof-ribbon-left">
        <span class="badge badge-ok">LIVE TESTNET VERIFIED</span>
        <span>Pre-verified end-to-end Stellar Testnet escrows (Happy Settlement + Trustless Expiry Refund) ready to audit:</span>
      </div>
      <div class="proof-links" id="proofLinks"></div>
    </section>

    <!-- Section 1: 3-Step Live Walkthrough -->
    <section id="walkthrough" class="section">
      <div class="section-head">
        <div>
          <h2 class="section-title">Interactive 3-Step Live Stellar Testnet Walkthrough</h2>
          <p class="section-desc">
            Every click executes a real Ed25519-signed transaction on <code>horizon-testnet.stellar.org</code> with zero mocks.
            Ephemeral Testnet keys remain strictly in your browser memory.
          </p>
        </div>
        <button class="btn btn-ghost btn-sm" id="btnResetDemo" type="button">Reset Session</button>
      </div>

      <div class="stepper">
        <div class="step-indicator active" id="indStep1">
          <div>
            <div class="step-num">STEP 01</div>
            <div class="step-title">Friendbot Provisioning</div>
          </div>
          <span class="badge badge-info" id="badgeStep1">READY</span>
        </div>
        <div class="step-indicator" id="indStep2">
          <div>
            <div class="step-num">STEP 02</div>
            <div class="step-title">Lock Claimable Balance</div>
          </div>
          <span class="badge badge-idle" id="badgeStep2">WAITING</span>
        </div>
        <div class="step-indicator" id="indStep3">
          <div>
            <div class="step-num">STEP 03</div>
            <div class="step-title">Deliver &amp; Claim On-Chain</div>
          </div>
          <span class="badge badge-idle" id="badgeStep3">WAITING</span>
        </div>
      </div>

      <!-- STEP 1 PANEL -->
      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">
            <span class="mono" style="color:var(--accent-stellar);">01</span>
            Provision Client &amp; Worker AI Agents on Stellar Testnet
          </h3>
          <button class="btn btn-primary" id="btnStep1" type="button">
            1. Provision Client &amp; Worker Agents (Friendbot)
          </button>
        </div>
        <p style="margin:0 0 12px;color:var(--text-secondary);font-size:13px;">
          Generates two fresh Ed25519 Stellar keypairs and funds each with <strong>10,000 Testnet XLM</strong> via official
          <code>friendbot.stellar.org</code>. Real funding transaction hashes are verifiable immediately on Stellar Expert.
        </p>
        <div id="step1Error" class="alert alert-err hidden"></div>
        <div id="step1Output" class="grid-2 hidden"></div>
      </div>

      <!-- STEP 2 PANEL -->
      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">
            <span class="mono" style="color:var(--accent-amber);">02</span>
            Lock Time-Bound XLM Task Escrow On-Chain
          </h3>
          <button class="btn btn-amber" id="btnStep2" type="button" disabled>
            2. Lock 25 XLM Escrow On-Chain
          </button>
        </div>

        <div class="grid-3">
          <div class="field">
            <label for="escrowAmount">Escrow Amount (XLM)</label>
            <input id="escrowAmount" type="number" min="1" max="5000" step="0.5" value="25" />
          </div>
          <div class="field">
            <label for="escrowDeadline">
              <span>Deadline Window (seconds)</span>
              <span style="font-weight:400;color:var(--text-muted);">Synced to L1 ledger time</span>
            </label>
            <input id="escrowDeadline" type="number" min="15" max="86400" step="15" value="3600" />
          </div>
          <div class="field">
            <label>Quick Deadline Presets</label>
            <div class="actions-row" style="padding-top:2px;">
              <button class="btn btn-ghost btn-sm" type="button" data-ttl="20">20s (Test Refund)</button>
              <button class="btn btn-ghost btn-sm" type="button" data-ttl="600">10m</button>
              <button class="btn btn-ghost btn-sm" type="button" data-ttl="3600">1h</button>
            </div>
          </div>
        </div>

        <div class="field">
          <label for="taskSpecInput">
            <span>Task Specification JSON (SHA-256 anchored in Stellar <code>Memo.hash</code>)</span>
            <span class="mono" style="font-size:11px;color:var(--text-muted);">Canonical JSON -&gt; 32-byte Memo.hash</span>
          </label>
          <textarea id="taskSpecInput">{
  "taskId": "orbit-audit-2026-001",
  "title": "Autonomous Supply-Chain & Dependency Audit",
  "clientAgent": "Webin-Orchestrator-v1",
  "workerAgent": "SecAudit-Worker-v2",
  "deliverableFormat": "application/json",
  "acceptanceCriteria": "Return verified CVE matrix and remediation digest before deadline"
}</textarea>
        </div>

        <div id="step2Error" class="alert alert-err hidden"></div>
        <div id="step2Output" class="hidden"></div>
      </div>

      <!-- STEP 3 PANEL -->
      <div class="panel">
        <div class="panel-head">
          <h3 class="panel-title">
            <span class="mono" style="color:var(--accent-emerald);">03</span>
            Deliver Result &amp; Claim Escrow Atomically On-Chain
          </h3>
          <div class="actions-row">
            <button class="btn btn-emerald" id="btnStep3" type="button" disabled>
              3. Deliver Result &amp; Claim On-Chain
            </button>
            <button class="btn btn-ghost" id="btnReclaim" type="button" disabled title="Available after deadline expires">
              Reclaim Expired Escrow (Client)
            </button>
          </div>
        </div>

        <div class="field">
          <label for="deliverableInput">
            <span>Worker Agent Deliverable Payload (SHA-256 anchored via atomic <code>manageData</code> + <code>Memo.hash</code>)</span>
            <span class="mono" style="font-size:11px;color:var(--text-muted);">Immutable On-Chain Receipt</span>
          </label>
          <textarea id="deliverableInput">{
  "taskId": "orbit-audit-2026-001",
  "status": "PASS_WITH_RECOMMENDATIONS",
  "packagesAudited": 42,
  "criticalFindings": 0,
  "highFindings": 0,
  "recommendation": "Pin transitive lockfile hashes and enforce L1 multi-sig for treasury agents.",
  "completedBy": "SecAudit-Worker-v2"
}</textarea>
        </div>

        <div id="step3Error" class="alert alert-err hidden"></div>
        <div id="step3Output" class="hidden"></div>
        <div id="reclaimOutput" class="hidden"></div>
      </div>
    </section>

    <!-- Section 2: Live Horizon Ledger Inspector -->
    <section id="inspector" class="section">
      <div class="section-head">
        <div>
          <h2 class="section-title">Live Stellar Horizon Testnet Inspector</h2>
          <p class="section-desc">
            Query live ledger state directly from <code>horizon-testnet.stellar.org</code> — inspect accounts, decoded
            <code>orbit_rcpt_*</code> receipts, multi-sig thresholds, time-bound Claimable Balance predicates, and transaction SHA-256 proofs.
          </p>
        </div>
      </div>

      <div class="panel">
        <div class="pill-row">
          <button class="tab-btn active" type="button" data-inspect-mode="tx">Transaction Hash</button>
          <button class="tab-btn" type="button" data-inspect-mode="account">Account (G...)</button>
          <button class="tab-btn" type="button" data-inspect-mode="balanceId">Claimable Balance ID</button>
        </div>

        <div class="pill-row" id="inspectorQuickPills"></div>

        <div class="field">
          <label for="inspectQueryInput" id="inspectQueryLabel">64-Character Stellar Testnet Transaction Hash</label>
          <input id="inspectQueryInput" type="text" placeholder="Paste Stellar Testnet transaction hash, G... account, or 72-char Balance ID" />
        </div>

        <div class="field" id="inspectDeliverableWrap">
          <label for="inspectDeliverableInput">Optional Deliverable Text / JSON (to cryptographically verify SHA-256 against on-chain receipt)</label>
          <textarea id="inspectDeliverableInput" style="min-height:66px;" placeholder="Optional: paste deliverable payload to verify SHA-256 match against Memo.hash &amp; ManageData"></textarea>
        </div>

        <div class="actions-row">
          <button class="btn btn-primary" id="btnInspect" type="button">Inspect Live Ledger State</button>
        </div>

        <div id="inspectError" class="alert alert-err hidden"></div>
        <div id="inspectSummary" class="hidden" style="margin-top:14px;"></div>
        <pre id="inspectRaw" class="code-out hidden"></pre>
      </div>
    </section>

    <!-- Section 3: Live MCP JSON-RPC Tester -->
    <section id="mcp-tester" class="section">
      <div class="section-head">
        <div>
          <h2 class="section-title">Streamable HTTP MCP JSON-RPC 2.0 Tester (<code>POST /mcp</code>)</h2>
          <p class="section-desc">
            Native Model Context Protocol endpoint so Claude, Cursor, and autonomous agents can inspect Stellar accounts,
            verify task settlement hashes, and build SEP-0007 escrow URIs directly.
          </p>
        </div>
      </div>

      <div class="panel">
        <div class="pill-row">
          <button class="tab-btn active" type="button" data-mcp-preset="list">tools/list</button>
          <button class="tab-btn" type="button" data-mcp-preset="verify">stellar_verify_receipt_tx</button>
          <button class="tab-btn" type="button" data-mcp-preset="account">stellar_inspect_account</button>
          <button class="tab-btn" type="button" data-mcp-preset="balance">stellar_inspect_escrow_balance</button>
          <button class="tab-btn" type="button" data-mcp-preset="sep7">stellar_build_sep7_escrow_uri</button>
        </div>

        <div class="grid-2">
          <div>
            <div class="field">
              <label for="mcpPayload">JSON-RPC 2.0 Request Body -&gt; <code>POST ${safeBaseUrl}/mcp</code></label>
              <textarea id="mcpPayload" style="min-height:210px;"></textarea>
            </div>
            <div class="actions-row">
              <button class="btn btn-primary" id="btnSendMcp" type="button">Send JSON-RPC Request</button>
              <span class="mono" style="font-size:12px;color:var(--text-muted);" id="mcpStatusBadge">Ready</span>
            </div>
          </div>

          <div>
            <div class="field">
              <label>Live MCP JSON-RPC Response</label>
              <pre id="mcpResponse" class="code-out" style="margin-top:0;min-height:210px;">Click "Send JSON-RPC Request" to call /mcp live.</pre>
            </div>
          </div>
        </div>

        <div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--border-subtle);">
          <div style="font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">
            Connect from Claude Desktop / Cursor / MCP Clients:
          </div>
          <pre class="code-out" style="margin-top:0;max-height:140px;">{
  "mcpServers": {
    "orbit-escrow-stellar": {
      "url": "${safeBaseUrl}/mcp"
    }
  }
}</pre>
        </div>
      </div>
    </section>

    <footer class="footer">
      <div>
        <strong>OrbitEscrow</strong> by <strong>Webin Studio</strong> (<code>webinstudio-plugins</code> ·
        <a href="mailto:support@webinstudio.co.kr">support@webinstudio.co.kr</a>)
      </div>
      <div>
        Stellar Testnet Only · Zero Custodian · Zero Server Key Persistence · Powered by <code>@stellar/stellar-sdk</code> &amp; Horizon
      </div>
    </footer>
  </main>

  <script>
    const BOOTSTRAP = ${bootstrapJson};
    const state = {
      client: null,
      worker: null,
      escrow: null,
      claim: null,
      inspectMode: "tx",
    };

    const $ = (id) => document.getElementById(id);

    function esc(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    function shortHash(val, head = 10, tail = 8) {
      const s = String(val || "");
      return s.length > head + tail + 3 ? s.slice(0, head) + "…" + s.slice(-tail) : s;
    }

    async function apiJson(path, options = {}) {
      const res = await fetch(path, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...(options.headers || {}),
        },
      });
      const text = await res.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
      if (!res.ok) {
        throw new Error(data?.error || ("HTTP " + res.status));
      }
      return data;
    }

    function showErr(id, msg) {
      const el = $(id);
      if (!msg) {
        el.classList.add("hidden");
        el.textContent = "";
      } else {
        el.textContent = msg;
        el.classList.remove("hidden");
      }
    }

    function setStepBadge(stepNum, status, text) {
      const ind = $("indStep" + stepNum);
      const badge = $("badgeStep" + stepNum);
      ind.classList.remove("active", "done");
      badge.className = "badge";
      if (status === "running") {
        ind.classList.add("active");
        badge.classList.add("badge-amber");
      } else if (status === "done") {
        ind.classList.add("done");
        badge.classList.add("badge-ok");
      } else if (status === "ready") {
        ind.classList.add("active");
        badge.classList.add("badge-info");
      } else {
        badge.classList.add("badge-idle");
      }
      badge.textContent = text;
    }

    async function loadNetworkStatus() {
      try {
        const net = await apiJson("/api/network");
        $("netStatusText").textContent = "Testnet Live · Ledger #" + net.sequence.toLocaleString();
        $("kpiLedger").textContent = "#" + net.sequence.toLocaleString();
        $("kpiLedgerTime").textContent = "Closed " + new Date(net.closedAt).toISOString().slice(11, 19) + " UTC";
        $("kpiFee").textContent = (net.baseFeeStroops / 1e7).toFixed(5) + " XLM";
      } catch (e) {
        $("netStatusText").textContent = "Horizon Testnet (" + e.message + ")";
      }
    }

    function renderProofRibbon() {
      const lp = BOOTSTRAP.liveProof;
      if (!lp || !lp.happyPath) return;
      const links = $("proofLinks");
      const items = [
        { label: "Lock Tx (25 XLM)", url: lp.happyPath.createStellarExpertUrl },
        { label: "Claim + Receipt Tx", url: lp.happyPath.claimStellarExpertUrl },
      ];
      if (lp.expiryRefundPath?.reclaimStellarExpertUrl) {
        items.push({ label: "Expiry Refund Tx", url: lp.expiryRefundPath.reclaimStellarExpertUrl });
      }
      links.innerHTML = items.map((it) =>
        '<a class="btn btn-ghost btn-sm" href="' + esc(it.url) + '" target="_blank" rel="noopener">' + esc(it.label) + ' ↗</a>'
      ).join("") +
        '<button class="btn btn-emerald btn-sm" type="button" id="btnLoadVerifiedClaim">Inspect Verified Claim Tx</button>';

      $("btnLoadVerifiedClaim").addEventListener("click", () => {
        setInspectMode("tx");
        $("inspectQueryInput").value = lp.happyPath.claimTxHash;
        $("inspectDeliverableInput").value = lp.happyPath.canonicalDeliverable || "";
        document.getElementById("inspector").scrollIntoView({ behavior: "smooth" });
        runInspector();
      });
    }

    function refreshQuickPills() {
      const wrap = $("inspectorQuickPills");
      const pills = [];
      if (state.claim?.claimTxHash) {
        pills.push({ label: "Session Claim Tx", mode: "tx", val: state.claim.claimTxHash, deliv: $("deliverableInput").value });
      }
      if (state.escrow?.txHash) {
        pills.push({ label: "Session Lock Tx", mode: "tx", val: state.escrow.txHash });
        pills.push({ label: "Session Balance ID", mode: "balanceId", val: state.escrow.claimableBalanceId });
      }
      if (state.worker?.publicKey) {
        pills.push({ label: "Session Worker Account", mode: "account", val: state.worker.publicKey });
      }
      const lp = BOOTSTRAP.liveProof;
      if (lp?.happyPath) {
        pills.push({
          label: "Proof: Verified Claim Tx",
          mode: "tx",
          val: lp.happyPath.claimTxHash,
          deliv: lp.happyPath.canonicalDeliverable || "",
        });
        pills.push({ label: "Proof: Lock Tx", mode: "tx", val: lp.happyPath.createTxHash });
        pills.push({ label: "Proof: Worker Account", mode: "account", val: lp.happyPath.workerPublicKey });
      }
      if (lp?.expiryRefundPath?.reclaimTxHash) {
        pills.push({ label: "Proof: Expiry Refund Tx", mode: "tx", val: lp.expiryRefundPath.reclaimTxHash });
      }

      wrap.innerHTML = pills.map((p, idx) =>
        '<button class="btn btn-ghost btn-sm" type="button" data-qpill="' + idx + '">' + esc(p.label) + '</button>'
      ).join("");

      wrap.querySelectorAll("[data-qpill]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = pills[Number(btn.dataset.qpill)];
          setInspectMode(item.mode);
          $("inspectQueryInput").value = item.val;
          if (item.deliv !== undefined) $("inspectDeliverableInput").value = item.deliv;
          runInspector();
        });
      });
    }

    /* ---------------------- STEP 1: Provision Friendbot ---------------------- */
    $("btnStep1").addEventListener("click", async () => {
      showErr("step1Error", "");
      $("btnStep1").disabled = true;
      $("btnStep1").textContent = "Funding Client & Worker on Stellar Friendbot…";
      setStepBadge(1, "running", "FUNDING…");

      try {
        const [client, worker] = await Promise.all([
          apiJson("/api/testnet/faucet", { method: "POST", body: JSON.stringify({ role: "client-agent" }) }),
          apiJson("/api/testnet/faucet", { method: "POST", body: JSON.stringify({ role: "worker-agent" }) }),
        ]);

        state.client = client;
        state.worker = worker;
        state.escrow = null;
        state.claim = null;

        $("step1Output").innerHTML = [
          { title: "Client Agent (Hiring AI)", data: client, accent: "var(--accent-stellar)" },
          { title: "Worker Agent (Fulfillment AI)", data: worker, accent: "var(--accent-emerald)" },
        ].map(({ title, data, accent }) => (
          '<div class="agent-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
              '<strong style="color:' + accent + ';">' + esc(title) + '</strong>' +
              '<span class="badge badge-ok">' + esc(Number(data.balanceXlm).toLocaleString()) + ' XLM</span>' +
            '</div>' +
            '<div class="kv-list">' +
              '<div class="kv-row"><div class="kv-k">Public Key</div><div class="kv-v">' + esc(data.publicKey) + '</div></div>' +
              '<div class="kv-row"><div class="kv-k">Friendbot Tx</div><div class="kv-v"><a href="' + esc(data.stellarExpertTxUrl) + '" target="_blank" rel="noopener">' + esc(shortHash(data.fundingTxHash, 14, 10)) + ' ↗</a></div></div>' +
              '<div class="kv-row"><div class="kv-k">Key Custody</div><div class="kv-v" style="color:var(--text-secondary);">In-browser Testnet memory only (never stored on server)</div></div>' +
            '</div>' +
          '</div>'
        )).join("");

        $("step1Output").classList.remove("hidden");
        setStepBadge(1, "done", "FUNDED");
        setStepBadge(2, "ready", "READY");
        $("btnStep2").disabled = false;
        $("btnStep1").textContent = "Re-Provision Fresh Agent Accounts";
        $("btnStep1").disabled = false;
        refreshQuickPills();
        loadMcpPreset("account");
      } catch (err) {
        showErr("step1Error", "Friendbot provisioning failed: " + err.message);
        setStepBadge(1, "ready", "RETRY");
        $("btnStep1").textContent = "1. Provision Client & Worker Agents (Friendbot)";
        $("btnStep1").disabled = false;
      }
    });

    /* ---------------------- STEP 2: Lock Escrow On-Chain ---------------------- */
    function syncLockButtonLabel() {
      const amt = $("escrowAmount").value || "25";
      $("btnStep2").textContent = "2. Lock " + amt + " XLM Escrow On-Chain";
    }
    $("escrowAmount").addEventListener("input", syncLockButtonLabel);

    document.querySelectorAll("[data-ttl]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("escrowDeadline").value = btn.dataset.ttl;
      });
    });

    $("btnStep2").addEventListener("click", async () => {
      if (!state.client || !state.worker) return;
      showErr("step2Error", "");
      $("btnStep2").disabled = true;
      $("btnStep2").textContent = "Submitting createClaimableBalance to Stellar Testnet…";
      setStepBadge(2, "running", "LOCKING…");

      try {
        let taskSpec = $("taskSpecInput").value.trim();
        try { taskSpec = JSON.parse(taskSpec); } catch { /* allow plain text */ }

        const res = await apiJson("/api/escrow/create", {
          method: "POST",
          body: JSON.stringify({
            clientSecret: state.client.secretKey,
            workerPublicKey: state.worker.publicKey,
            amountXlm: $("escrowAmount").value,
            deadlineSeconds: Number($("escrowDeadline").value || 3600),
            taskSpec,
          }),
        });

        state.escrow = res;
        $("step2Output").innerHTML =
          '<div class="alert alert-ok" style="margin-bottom:12px;">' +
            '<strong>Locked ' + esc(res.amountXlm) + ' XLM on Stellar Ledger #' + esc(res.ledger) + '</strong> — Native Claimable Balance active with SHA-256 task Memo.hash.' +
          '</div>' +
          '<div class="kv-list">' +
            '<div class="kv-row"><div class="kv-k">Stellar Expert Proof</div><div class="kv-v"><a href="' + esc(res.stellarExpertTxUrl) + '" target="_blank" rel="noopener">' + esc(res.txHash) + ' ↗</a></div></div>' +
            '<div class="kv-row"><div class="kv-k">Claimable Balance ID</div><div class="kv-v">' + esc(res.claimableBalanceId) + '</div></div>' +
            '<div class="kv-row"><div class="kv-k">Task SHA-256 (Memo)</div><div class="kv-v">' + esc(res.taskHashSha256) + '</div></div>' +
            '<div class="kv-row"><div class="kv-k">Worker Predicate</div><div class="kv-v" style="color:var(--accent-emerald);">' + esc(res.predicates.worker) + '</div></div>' +
            '<div class="kv-row"><div class="kv-k">Client Refund Safety</div><div class="kv-v" style="color:var(--accent-amber);">' + esc(res.predicates.clientRefund) + '</div></div>' +
            '<div class="kv-row"><div class="kv-k">SEP-0007 Payment URI</div><div class="kv-v">' + esc(res.sep7PayUri) + '</div></div>' +
          '</div>';

        $("step2Output").classList.remove("hidden");
        setStepBadge(2, "done", "LOCKED");
        setStepBadge(3, "ready", "READY");
        $("btnStep3").disabled = false;
        $("btnReclaim").disabled = false;
        syncLockButtonLabel();
        $("btnStep2").disabled = false;
        refreshQuickPills();
        loadNetworkStatus();
      } catch (err) {
        showErr("step2Error", "Escrow creation failed: " + err.message);
        setStepBadge(2, "ready", "RETRY");
        syncLockButtonLabel();
        $("btnStep2").disabled = false;
      }
    });

    /* ---------------------- STEP 3: Deliver & Claim On-Chain ---------------------- */
    $("btnStep3").addEventListener("click", async () => {
      if (!state.worker || !state.escrow) return;
      showErr("step3Error", "");
      $("btnStep3").disabled = true;
      $("btnStep3").textContent = "Claiming Balance & Anchoring SHA-256 Receipt…";
      setStepBadge(3, "running", "SETTLING…");

      try {
        let deliverablePayload = $("deliverableInput").value.trim();
        try { deliverablePayload = JSON.parse(deliverablePayload); } catch { /* allow plain text */ }

        const res = await apiJson("/api/escrow/claim", {
          method: "POST",
          body: JSON.stringify({
            workerSecret: state.worker.secretKey,
            claimableBalanceId: state.escrow.claimableBalanceId,
            deliverablePayload,
            expectedTaskHash: state.escrow.taskHashSha256,
          }),
        });

        state.claim = res;
        $("step3Output").innerHTML =
          '<div class="alert alert-ok" style="margin-bottom:12px;">' +
            '<strong>Settled ' + esc(res.claimedAmountXlm) + ' XLM on Ledger #' + esc(res.ledger) + '!</strong> Atomic <code>claimClaimableBalance</code> + <code>manageData</code> SHA-256 receipt confirmed.' +
          '</div>' +
          '<div class="kv-list">' +
            '<div class="kv-row"><div class="kv-k">Claim Tx (Stellar Expert)</div><div class="kv-v"><a href="' + esc(res.stellarExpertTxUrl) + '" target="_blank" rel="noopener">' + esc(res.claimTxHash) + ' ↗</a></div></div>' +
            '<div class="kv-row"><div class="kv-k">Receipt Ledger Key</div><div class="kv-v" style="color:var(--accent-stellar);">' + esc(res.receiptDataKey) + '</div></div>' +
            '<div class="kv-row"><div class="kv-k">Deliverable SHA-256</div><div class="kv-v" style="color:var(--accent-emerald);">' + esc(res.deliverableSha256) + '</div></div>' +
            '<div class="kv-row"><div class="kv-k">Worker New Balance</div><div class="kv-v">' + esc(res.workerNewBalanceXlm) + ' XLM</div></div>' +
            '<div class="kv-row"><div class="kv-k">Client Current Balance</div><div class="kv-v">' + esc(res.sponsorCurrentBalanceXlm) + ' XLM</div></div>' +
          '</div>' +
          '<div class="actions-row" style="margin-top:12px;">' +
            '<button class="btn btn-primary btn-sm" type="button" id="btnVerifyViaMcp">Verify Cryptographically via MCP Tool</button>' +
          '</div>' +
          '<div id="mcpQuickVerifyResult" class="hidden"></div>';

        $("step3Output").classList.remove("hidden");
        setStepBadge(3, "done", "SETTLED");
        $("btnStep3").textContent = "3. Deliver Result & Claim On-Chain";
        $("btnStep3").disabled = true;
        $("btnReclaim").disabled = true;
        refreshQuickPills();
        loadNetworkStatus();

        $("btnVerifyViaMcp").addEventListener("click", async () => {
          const box = $("mcpQuickVerifyResult");
          box.className = "alert alert-info";
          box.textContent = "Running MCP stellar_verify_receipt_tx against Horizon Testnet…";
          try {
            let deliv = $("deliverableInput").value.trim();
            try {
              const parsed = JSON.parse(deliv);
              // Send canonical JSON or raw; let's inspect exact hash match!
              const sortDeep = (v) => Array.isArray(v) ? v.map(sortDeep) : (v && typeof v === "object" ? Object.keys(v).sort().reduce((a, k) => (a[k] = sortDeep(v[k]), a), {}) : v);
              deliv = JSON.stringify(sortDeep(parsed));
            } catch { /* raw string */ }

            const rpc = await apiJson("/mcp", {
              method: "POST",
              body: JSON.stringify({
                jsonrpc: "2.0",
                id: 101,
                method: "tools/call",
                params: {
                  name: "stellar_verify_receipt_tx",
                  arguments: {
                    txHash: res.claimTxHash,
                    deliverableText: deliv,
                  },
                },
              }),
            });
            const v = rpc?.result?.structuredContent?.verification;
            if (v?.verified) {
              box.className = "alert alert-ok";
              box.innerHTML =
                '<strong>CRYPTOGRAPHIC RECEIPT VERIFIED ON STELLAR LEDGER!</strong> ' +
                'Memo.hash match: <code>' + esc(v.matchedMemoHash) + '</code> · ' +
                'ManageData <code>orbit_rcpt_*</code> match: <code>' + esc(v.matchedManageDataReceipt) + '</code>';
            } else {
              box.className = "alert alert-err";
              box.textContent = "Verification mismatch: " + JSON.stringify(v);
            }
          } catch (e) {
            box.className = "alert alert-err";
            box.textContent = "MCP verification error: " + e.message;
          }
        });
      } catch (err) {
        showErr("step3Error", "Claim failed: " + err.message);
        setStepBadge(3, "ready", "RETRY");
        $("btnStep3").textContent = "3. Deliver Result & Claim On-Chain";
        $("btnStep3").disabled = false;
      }
    });

    /* ---------------------- RECLAIM EXPIRED ESCROW ---------------------- */
    $("btnReclaim").addEventListener("click", async () => {
      if (!state.client || !state.escrow) return;
      showErr("step3Error", "");
      $("btnReclaim").disabled = true;
      $("btnReclaim").textContent = "Checking Expiry & Reclaiming…";
      try {
        const res = await apiJson("/api/escrow/reclaim", {
          method: "POST",
          body: JSON.stringify({
            clientSecret: state.client.secretKey,
            claimableBalanceId: state.escrow.claimableBalanceId,
          }),
        });
        $("reclaimOutput").innerHTML =
          '<div class="alert alert-ok">' +
            '<strong>Trustless Refund Confirmed on Ledger #' + esc(res.ledger) + '!</strong> ' +
            'Reclaimed ' + esc(res.reclaimedAmountXlm) + ' XLM back to Client Agent without Worker signature. ' +
            '<a href="' + esc(res.stellarExpertTxUrl) + '" target="_blank" rel="noopener">View on Stellar Expert ↗</a>' +
          '</div>';
        $("reclaimOutput").classList.remove("hidden");
        setStepBadge(3, "done", "REFUNDED");
        $("btnStep3").disabled = true;
        $("btnReclaim").textContent = "Reclaimed";
      } catch (err) {
        showErr("step3Error", err.message);
        $("btnReclaim").textContent = "Reclaim Expired Escrow (Client)";
        $("btnReclaim").disabled = false;
      }
    });

    $("btnResetDemo").addEventListener("click", () => {
      state.client = null;
      state.worker = null;
      state.escrow = null;
      state.claim = null;
      ["step1Output", "step2Output", "step3Output", "reclaimOutput"].forEach((id) => $(id).classList.add("hidden"));
      ["step1Error", "step2Error", "step3Error"].forEach((id) => showErr(id, ""));
      setStepBadge(1, "ready", "READY");
      setStepBadge(2, "idle", "WAITING");
      setStepBadge(3, "idle", "WAITING");
      $("btnStep1").disabled = false;
      $("btnStep1").textContent = "1. Provision Client & Worker Agents (Friendbot)";
      $("btnStep2").disabled = true;
      $("btnStep3").disabled = true;
      $("btnReclaim").disabled = true;
      refreshQuickPills();
    });

    /* ---------------------- SECTION 2: LEDGER INSPECTOR ---------------------- */
    function setInspectMode(mode) {
      state.inspectMode = mode;
      document.querySelectorAll("[data-inspect-mode]").forEach((b) => {
        b.classList.toggle("active", b.dataset.inspectMode === mode);
      });
      const label = $("inspectQueryLabel");
      const delivWrap = $("inspectDeliverableWrap");
      if (mode === "tx") {
        label.textContent = "64-Character Stellar Testnet Transaction Hash";
        delivWrap.classList.remove("hidden");
      } else if (mode === "account") {
        label.textContent = "Stellar Ed25519 Account Public Key (G...)";
        delivWrap.classList.add("hidden");
      } else {
        label.textContent = "72-Character Stellar Claimable Balance ID";
        delivWrap.classList.add("hidden");
      }
    }

    document.querySelectorAll("[data-inspect-mode]").forEach((btn) => {
      btn.addEventListener("click", () => setInspectMode(btn.dataset.inspectMode));
    });

    async function runInspector() {
      showErr("inspectError", "");
      const q = $("inspectQueryInput").value.trim();
      if (!q) {
        showErr("inspectError", "Enter a Stellar Testnet transaction hash, account public key, or Claimable Balance ID.");
        return;
      }
      $("btnInspect").disabled = true;
      $("btnInspect").textContent = "Querying Horizon Testnet…";

      try {
        const params = new URLSearchParams();
        params.set(state.inspectMode, q);
        if (state.inspectMode === "tx") {
          const deliv = $("inspectDeliverableInput").value.trim();
          if (deliv) params.set("deliverable", deliv);
        }
        const data = await apiJson("/api/inspect?" + params.toString());

        let summaryHtml = "";
        if (data.type === "transaction") {
          summaryHtml =
            '<div class="kv-list">' +
              '<div class="kv-row"><div class="kv-k">Transaction</div><div class="kv-v"><a href="' + esc(data.stellarExpertTxUrl) + '" target="_blank" rel="noopener">' + esc(data.txHash) + ' ↗</a> (Ledger #' + esc(data.ledger) + ')</div></div>' +
              '<div class="kv-row"><div class="kv-k">Status &amp; Ops</div><div class="kv-v">' + (data.successful ? "SUCCESS" : "FAILED") + ' · ' + esc(data.operations.map((o) => o.type).join(", ")) + '</div></div>' +
              '<div class="kv-row"><div class="kv-k">Memo Hash (Hex)</div><div class="kv-v">' + esc(data.memoHashHex || data.memo || "None") + '</div></div>' +
              (data.orbitReceiptsAnchored?.length
                ? '<div class="kv-row"><div class="kv-k">Anchored Receipts</div><div class="kv-v" style="color:var(--accent-emerald);">' + esc(data.orbitReceiptsAnchored.map((r) => r.key + " = " + r.deliverableSha256).join(" | ")) + '</div></div>'
                : '') +
              (data.verification
                ? '<div class="kv-row"><div class="kv-k">SHA-256 Verification</div><div class="kv-v" style="color:' + (data.verification.verified ? "var(--accent-emerald)" : "var(--accent-rose)") + ';">' + (data.verification.verified ? "VERIFIED MATCH ON-CHAIN" : "MISMATCH") + ' (computed: ' + esc(data.verification.computedDeliverableSha256 || "") + ')</div></div>'
                : '') +
            '</div>';
        } else if (data.type === "account") {
          summaryHtml =
            '<div class="kv-list">' +
              '<div class="kv-row"><div class="kv-k">Account</div><div class="kv-v"><a href="' + esc(data.stellarExpertAccountUrl) + '" target="_blank" rel="noopener">' + esc(data.publicKey) + ' ↗</a></div></div>' +
              '<div class="kv-row"><div class="kv-k">XLM Balance</div><div class="kv-v" style="color:var(--accent-emerald);">' + esc(data.xlmBalance) + ' XLM</div></div>' +
              '<div class="kv-row"><div class="kv-k">Multi-Sig</div><div class="kv-v">' + (data.multisigEnabled ? "ENABLED" : "Single-Key") + ' · Signers: ' + esc(data.signers.length) + ' · Thresholds (L/M/H): ' + esc(data.thresholds.low_threshold + "/" + data.thresholds.med_threshold + "/" + data.thresholds.high_threshold) + '</div></div>' +
              '<div class="kv-row"><div class="kv-k">OrbitEscrow Receipts</div><div class="kv-v">' + (data.orbitReceipts.length ? esc(data.orbitReceipts.map((r) => r.key + " -> " + shortHash(r.deliverableSha256, 12, 8)).join("; ")) : "None") + '</div></div>' +
              '<div class="kv-row"><div class="kv-k">Active Escrows</div><div class="kv-v">' + esc(data.activeClaimableBalances.length) + ' active Claimable Balance(s)</div></div>' +
            '</div>';
        } else {
          summaryHtml =
            '<div class="kv-list">' +
              '<div class="kv-row"><div class="kv-k">Balance Status</div><div class="kv-v">' + esc(data.status) + (data.amountXlm ? " · " + esc(data.amountXlm) + " XLM" : "") + '</div></div>' +
              '<div class="kv-row"><div class="kv-k">Balance ID</div><div class="kv-v">' + esc(data.claimableBalanceId) + '</div></div>' +
              (data.claimants
                ? data.claimants.map((c, idx) =>
                    '<div class="kv-row"><div class="kv-k">Claimant ' + (idx + 1) + '</div><div class="kv-v">' + esc(shortHash(c.destination, 10, 8)) + ' · ' + esc(c.predicateSummary) + ' · Claimable now: <strong>' + esc(c.claimableNow) + '</strong></div></div>'
                  ).join("")
                : '<div class="kv-row"><div class="kv-k">Note</div><div class="kv-v">' + esc(data.note) + '</div></div>') +
            '</div>';
        }

        $("inspectSummary").innerHTML = summaryHtml;
        $("inspectSummary").classList.remove("hidden");
        $("inspectRaw").textContent = JSON.stringify(data, null, 2);
        $("inspectRaw").classList.remove("hidden");
      } catch (err) {
        showErr("inspectError", err.message);
      } finally {
        $("btnInspect").disabled = false;
        $("btnInspect").textContent = "Inspect Live Ledger State";
      }
    }

    $("btnInspect").addEventListener("click", runInspector);

    /* ---------------------- SECTION 3: MCP TESTER ---------------------- */
    function loadMcpPreset(name) {
      document.querySelectorAll("[data-mcp-preset]").forEach((b) => {
        b.classList.toggle("active", b.dataset.mcpPreset === name);
      });
      const lp = BOOTSTRAP.liveProof?.happyPath;
      const sampleAccount = state.worker?.publicKey || lp?.workerPublicKey || "GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7";
      const sampleTx = state.claim?.claimTxHash || lp?.claimTxHash || "0000000000000000000000000000000000000000000000000000000000000000";
      const sampleBalance = state.escrow?.claimableBalanceId || lp?.claimableBalanceId || "000000000000000000000000000000000000000000000000000000000000000000000000";
      const sampleDeliv = lp?.canonicalDeliverable || "";

      const presets = {
        list: {
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
          params: {},
        },
        verify: {
          jsonrpc: "2.0",
          id: 2,
          method: "tools/call",
          params: {
            name: "stellar_verify_receipt_tx",
            arguments: {
              txHash: sampleTx,
              ...(sampleDeliv ? { deliverableText: sampleDeliv } : {}),
            },
          },
        },
        account: {
          jsonrpc: "2.0",
          id: 3,
          method: "tools/call",
          params: {
            name: "stellar_inspect_account",
            arguments: { account: sampleAccount },
          },
        },
        balance: {
          jsonrpc: "2.0",
          id: 4,
          method: "tools/call",
          params: {
            name: "stellar_inspect_escrow_balance",
            arguments: { balanceId: sampleBalance },
          },
        },
        sep7: {
          jsonrpc: "2.0",
          id: 5,
          method: "tools/call",
          params: {
            name: "stellar_build_sep7_escrow_uri",
            arguments: {
              destination: sampleAccount,
              amountXlm: "25",
              taskSpecText: "Audit Smart Contract Dependencies v2026.12",
              message: "OrbitEscrow Agent Task Settlement",
            },
          },
        },
      };

      $("mcpPayload").value = JSON.stringify(presets[name] || presets.list, null, 2);
    }

    document.querySelectorAll("[data-mcp-preset]").forEach((btn) => {
      btn.addEventListener("click", () => loadMcpPreset(btn.dataset.mcpPreset));
    });

    $("btnSendMcp").addEventListener("click", async () => {
      $("btnSendMcp").disabled = true;
      $("mcpStatusBadge").textContent = "Calling POST /mcp…";
      try {
        const body = JSON.parse($("mcpPayload").value);
        const res = await fetch("/mcp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const json = await res.json();
        $("mcpStatusBadge").textContent = "HTTP " + res.status + " OK";
        $("mcpResponse").textContent = JSON.stringify(json, null, 2);
      } catch (err) {
        $("mcpStatusBadge").textContent = "Error: " + err.message;
        $("mcpResponse").textContent = JSON.stringify({ error: err.message }, null, 2);
      } finally {
        $("btnSendMcp").disabled = false;
      }
    });

    // Boot
    renderProofRibbon();
    refreshQuickPills();
    loadMcpPreset("list");
    loadNetworkStatus();
  </script>
</body>
</html>`;
}
