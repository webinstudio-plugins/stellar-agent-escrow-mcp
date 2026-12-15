// Inline vectors and markup keep the Worker independent of a build pipeline.
const paths = {
  pulse: 'M2 12h5l3-9 4 18 3-9h5',
  refresh: 'M21 4v6h-6M3 20v-6h6M20 9a8.5 8.5 0 0 0-16-1m0 7a8.5 8.5 0 0 0 16 1',
  play: 'M6 4l13 8-13 8z',
  proof: 'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8.5 11.5l2.5 2.5 5-5',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  code: 'M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18',
  data: 'M3 6c0-5 18-5 18 0S3 11 3 6v12c0 5 18 5 18 0V6M3 12c0 5 18 5 18 0',
  scales: 'M12 2v19M7 21h10M3 6l9-2 9 2M5 6l-4 9q4 4 8 0zM19 6l-4 9q4 4 8 0zM1 15h8m6 0h8',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
  gate: 'M3 5h18v14H3zM3 10h18M6 15h4',
  nodes: 'M9 3h6v5H9zM2 16h6v5H2zM16 16h6v5h-6zM12 8v4M5 16v-4h14v4',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  copy: 'M9 9h12v12H9zM5 15H3V3h12v2',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  terminal: 'M4 5l7 7-7 7m9 0h8',
  bolt: 'M13 2L4 14h7l-1 8 10-13h-8z',
  hash: 'M10 3L6 21M18 3l-4 18M4 9h17M3 15h17',
};
function icon(name) {
  return `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
}

const emblem = `<svg width="38" height="38" viewBox="0 0 40 40" fill="none" stroke="#f5b731" aria-hidden="true">
  <circle cx="20" cy="20" r="13.2" stroke-width="3.3"/>
  <ellipse cx="20" cy="20" rx="21" ry="5.8" transform="rotate(-34 20 20)" stroke-width="2.3"/>
  <circle cx="34" cy="8" r="3.5" fill="#ffe49a" stroke="#05070b" stroke-width="1.5"/>
</svg>`;

function agent(x, label, color) {
  return `<g transform="translate(${x} 115)" color="${color}">
    <circle r="40" fill="currentColor" opacity=".16" filter="url(#halo)"/>
    <g stroke="currentColor" fill="none">
      <circle r="38" stroke-dasharray="1 5" opacity=".55"/>
      <circle r="34" stroke-dasharray="33 20.4" transform="rotate(17)" opacity=".8"/>
      <circle r="29" fill="#0a131c" stroke-width="1.4"/>
      <g stroke-width="2" stroke-linecap="round">
        <rect x="-13" y="-9" width="26" height="20" rx="6"/>
        <path d="M0-9v-5m-17 13v5m34-5v5M-5-1v3m10-3v3M-3 7h6"/>
        <circle cy="-15" r="1.4" fill="currentColor"/>
      </g>
    </g>
    <text y="59" fill="currentColor">${label} AGENT</text>
  </g>`;
}

// A deterministic star field keeps server renders stable, even across refreshes.
function orbitalMap() {
  let seed = 41;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = Array.from({length: 220}, () =>
    `<circle cx="${Math.round(rnd()*660)}" cy="${Math.round(rnd()*265)}" r="${rnd() > .91 ? 1.2 : .65}" opacity=".${Math.ceil(rnd()*8)}"/>`).join('');
  return `<svg class="orbit" viewBox="0 0 660 265" role="img" aria-label="Client agent funds a Stellar L1 claimable vault. The worker can claim or the arbiter can split the balance.">
    <defs>
      <filter id="halo" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="9"/></filter>
      <filter id="glint" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.8"/></filter>
      <radialGradient id="sun"><stop stop-color="#ffcc50" stop-opacity=".5"/><stop offset=".5" stop-color="#f59918" stop-opacity=".17"/><stop offset="1" stop-color="#dd8100" stop-opacity="0"/></radialGradient>
      <linearGradient id="facet" x2="1" y2="1"><stop stop-color="#ffe098"/><stop offset=".48" stop-color="#df9419"/><stop offset="1" stop-color="#78400e"/></linearGradient>
      <linearGradient id="arc"><stop stop-color="#b4730f" stop-opacity=".22"/><stop offset=".5" stop-color="#ffcd64"/><stop offset="1" stop-color="#b4730f" stop-opacity=".22"/></linearGradient>
      <path id="flow" d="M122 115H270M390 115H538"/>
      <path id="cell" d="M0-49 44-24V24L0 49-44 24V-24z"/>
      <pattern id="grid" width="33" height="33" patternUnits="userSpaceOnUse"><path d="M33 0H0V33" fill="none" stroke="#99b4d0" opacity=".12"/></pattern>
    </defs>
    <path fill="url(#grid)" d="M0 0h660v265H0z"/>
    <g fill="#d2e7ff">${stars}</g>
    <g transform="translate(330 115)">
      <ellipse rx="201" ry="137" fill="url(#sun)"/>
      <g fill="none" stroke="#e9ad40">
        <ellipse rx="287" ry="93" stroke-dasharray="2 6" opacity=".34"/>
        <ellipse rx="249" ry="82" transform="rotate(9)" opacity=".22"/>
        <ellipse rx="227" ry="73" transform="rotate(-12)" opacity=".45" stroke="url(#arc)"/>
        <ellipse rx="213" ry="62" transform="rotate(-12)" stroke-width="1.25" stroke="url(#arc)"/>
        <circle r="91" stroke-dasharray="1 6.1" stroke-width="4" opacity=".27"/>
        <circle r="78" opacity=".28"/>
        <circle r="70" stroke-dasharray="45 10 2 8" opacity=".63"/>
        <circle r="60" opacity=".32"/>
      </g>
      <g fill="#ffc549">${[[-199,-27],[178,-71],[-118,75],[128,30],[64,-85],[-74,-25]].map(([x,y])=>`<g transform="translate(${x} ${y})"><circle r="5" filter="url(#glint)"/><circle r="2.3" fill="#fff4c2"/></g>`).join('')}</g>
      <g id="sweep"><circle r="77" fill="none"/><path d="M-70 0A70 70 0 0 1 0-70" stroke="url(#arc)" stroke-width="2" fill="none"/><circle cy="-70" r="6" fill="#ffaa0a" filter="url(#glint)"/><circle cy="-70" r="2.8" fill="#fff3bc"/></g>
      <use href="#cell" fill="#ffb20a" filter="url(#halo)" opacity=".75"/>
      <g stroke="#ffd47a" stroke-linejoin="round">
        <use href="#cell" fill="#251704" stroke-width="2"/>
        <path d="M0-49 44-24 35-19 0-39-35-19-44-24z" fill="#fac258"/>
        <path d="M-44-24-35-19V19L0 39V49L-44 24zM44-24 35-19V19L0 39V49L44 24z" fill="url(#facet)"/>
        <use href="#cell" transform="scale(.72)" fill="#ffaa00" fill-opacity=".09" stroke-dasharray="2 2"/>
      </g>
      <g fill="none" stroke="#ffcf60" stroke-width="3.5" stroke-linecap="round">
        <path d="M-17 2a17 17 0 0 1 30-13M17-2a17 17 0 0 1-30 13M-21 7L21-14M-21 14L21-7"/>
      </g>
    </g>
    <g fill="none" stroke="#ffbf3b">
      <use href="#flow" stroke-width="6" filter="url(#glint)" opacity=".45"/>
      <use href="#flow" stroke-dasharray="3 4"/>
      <path id="packets" d="M122 115H270M390 115H538" stroke="#fff4ae" stroke-width="2.5" stroke-dasharray="13 135"/>
      <path d="M195 110l6 5-6 5m266-10 6 5-6 5" stroke-width="2"/>
      <path d="M330 168v19m0 26v12" stroke="#fb7185" stroke-dasharray="3 3"/>
    </g>
    ${agent(84,'CLIENT','#58caff')}${agent(576,'WORKER','#52df97')}
    <rect x="214" y="187" width="232" height="25" rx="5" stroke="#725523" fill="#17130e"/>
    <text x="330" y="204" fill="#ffd477">STELLAR L1 CLAIMABLE VAULT</text>
    <g transform="translate(269 224)">
      <rect width="122" height="30" rx="15" fill="#201017" stroke="#853g4d"/>
      <path d="${paths.scales}" transform="translate(13 5) scale(.8)" stroke="#fb7185" fill="none" stroke-width="1.9" stroke-linejoin="round"/>
      <text x="73" y="20" fill="#ff93a5">ARBITER</text>
    </g>
  </svg>`;
}

const scenarios = [
  ['code','Autonomous AI Code Audit Milestone Escrow','Lock 10 + 15 XLM in one transaction. Claim each milestone with a separate SHA-256 receipt.','Atomic milestones'],
  ['data','Multi-Agent Research Data Settlement','Unlock a research dataset with a 25 XLM escrow. Follow the HTTP 402 challenge through attestation.','x402 + SEP-0007'],
  ['scales','Dispute Arbitration & Trustless Clawback','Split 12 XLM in one verdict. Pay the worker 40% and return the remaining 60% to the client.','Arbiter split'],
];
function scenarioCards() {
  return scenarios.map(([glyph,title,description,tag],i)=>`
    <article class="panel scenario tone${i}">
      <div class="row"><span class="glyph">${icon(glyph)}</span><span class="micro">Scenario 0${i+1}</span>
        <span class="tag">${tag}</span></div>
      <h3>${title}</h3><p>${description}</p>
      <button class="primary" data-run="${i}">${icon('play')} Run Live on Testnet</button>
      <button data-replay="${i}">${icon('refresh')} Replay Verified Proof</button>
    </article>`).join('');
}

export function renderDashboardHtml({ baseUrl, config, liveProof }) {
  const bootstrap = JSON.stringify({ baseUrl, explorerBaseUrl:config.explorerBaseUrl, liveProof })
    .replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#05070B">
<title>OrbitEscrow · Live Stellar Agent Escrow Cockpit | Webin Studio</title>
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(emblem.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))}">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&amp;family=JetBrains+Mono:wght@400;500;600;700&amp;family=Space+Grotesk:wght@500;600;700&amp;display=swap" media="print" onload="this.media='all'">
<script async src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
<style>
:root{color-scheme:dark;--space:#05070b;--panel:#0b0f17;--console:#101724;--well:#070a10;--ink:#f4f1ea;--muted:#94a3b8;--gold:#f5b731;--green:#22c55e;--blue:#38bdf8;--red:#fb7185;--line:rgba(244,241,234,.10);--warm:rgba(245,183,49,.28);--display:'Space Grotesk',Arial,sans-serif;--mono:'JetBrains Mono',Consolas,monospace;--tone:var(--gold)}
*{box-sizing:border-box;min-width:0}
html,body{margin:0;overflow-x:clip;scroll-padding-top:92px}
body{background:var(--space);color:var(--ink);font:15px/1.55 'IBM Plex Sans',Arial,sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
body:before{content:'';position:absolute;z-index:-1;inset:0 0 auto;height:970px;background:radial-gradient(ellipse at 68% 31%,#f5b7310b,transparent 55%),radial-gradient(#8cabc335 0.7px,transparent 1px) 0 0/38px 38px,linear-gradient(90deg,#a0bfff06 1px,transparent 1px) 0 0/76px 76px,linear-gradient(#a0bfff06 1px,transparent 1px) 0 0/76px 76px;mask-image:linear-gradient(black 45%,transparent)}
.wrap{width:min(90.5%,1320px);margin:auto}
.row,.spread,.brand,nav,.actions,.tabs,.chip,.tag,.status,.section-title,.dash-title{display:flex;align-items:center;gap:10px}
.spread,.section-title{justify-content:space-between}
.spread,.tabs,.actions,.section-title{flex-wrap:wrap}
[hidden]{display:none!important}
h1,h2,h3,p,pre{margin:0}
h1,h2,h3,.brand,.dash-title{font-family:var(--display);line-height:1.17;letter-spacing:-.035em;font-weight:700}
h2{font-size:clamp(25px,2.2vw,34px)}
h3{font-size:21px}
a{color:inherit;text-decoration:none}
p,small,.muted,label{color:var(--muted)}
small{font-size:13px}
button,input,textarea,select{color:inherit;font:inherit}
button,.btn{cursor:pointer;background:#10151e;border:1px solid #ffffff24;border-radius:7px;font-size:14px;font-weight:600;padding:10px 15px;line-height:1.35;display:inline-flex;align-items:center;justify-content:center;gap:9px;transition:background .18s,border-color .18s,color .18s,transform .18s}
button:hover:not(:disabled),.btn:hover{background:#1a212e;border-color:#ffffff50}
button:active:not(:disabled),.btn:active{transform:translateY(1px)}
button:disabled{opacity:.56;cursor:not-allowed}
:focus-visible{outline:2px solid var(--blue);outline-offset:3px}
.primary{background:var(--gold);border-color:#ffc958;color:#151005;box-shadow:inset 0 1px #ffffff40,0 3px 18px #ffc3470c}
.primary:hover:not(:disabled){background:#ffcb54;border-color:#ffda84}
.icon{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round;flex:none}
.primary .icon{stroke-width:2.1}
.micro,.tag,.chip,.status,.num,.state,.metric,.hash,code,pre,.mini,th,.eyebrow{font-family:var(--mono)}
.micro,.eyebrow,th{text-transform:uppercase;letter-spacing:.1em;font-size:11px;font-weight:600;color:var(--muted)}
.tag,.chip,.status{display:inline-flex;font-size:11px;line-height:1.35;gap:7px;font-weight:500;border-radius:5px;padding:5px 9px;background:#ffffff05;border:1px solid var(--line)}
.tag,.status{color:var(--tone);border-color:color-mix(in srgb,currentColor 27%,transparent);background:color-mix(in srgb,currentColor 6%,transparent)}
.tone1,.cyan{--tone:var(--blue)}
.tone2,.bad{--tone:var(--red)}
.good{--tone:var(--green)}
.cyan,.bad,.good{color:var(--tone)}
.dot{display:inline-block;width:7px;height:7px;flex:none;border-radius:100%;background:currentColor;box-shadow:0 0 10px currentColor}
.good .dot{animation:pulse 2.4s infinite}
@keyframes pulse{50%{box-shadow:0 0 0 5px #22c55e1a}}
header{position:sticky;top:0;z-index:10;background:#06090ff5;border-bottom:1px solid var(--line);backdrop-filter:blur(14px)}
header .wrap{height:74px;flex-wrap:nowrap}
.brand{font-size:23px;gap:9px;white-space:nowrap}
.brand-tag{font-size:10px;letter-spacing:.05em;margin-left:5px}
nav{gap:clamp(16px,2.15vw,36px);font-size:14px;color:#b7c1d1;font-weight:500}
nav a:hover,nav a.current,.gold{color:var(--gold)}
#network{padding:9px 13px;border-radius:30px;gap:9px;font-size:12px}
#network .icon{width:14px;height:14px}
#menu{display:none}
.hero{display:grid;grid-template-columns: .94fr 1.06fr;align-items:center;gap:4%;padding:55px 0 52px}
.eyebrow{font-size:12px;color:var(--gold);display:flex;align-items:center;gap:11px;margin-bottom:18px;letter-spacing:.105em}
.eyebrow:before{content:'';width:26px;height:2px;background:var(--gold)}
h1{font-size:clamp(46px,4.55vw,69px);letter-spacing:-.055em;line-height:1.045}
h1 span{display:block}
h1 b{font-weight:inherit;color:var(--gold)}
.intro p{font-size:clamp(16px,1.22vw,18px);line-height:1.55;color:#aab6c8;max-width:555px;margin:21px 0}
.chips{display:flex;flex-wrap:wrap;gap:8px;max-width:510px}
.chip{font-size:12px;padding:6px 10px;color:#c6cfdb;background:#0d121b}
.chip .icon{width:15px;height:15px;color:var(--gold)}
.actions{margin-top:28px;gap:12px}
.actions .btn{min-height:48px;padding:12px 19px;font-size:15px}
.actions .primary{box-shadow:0 4px 24px #ffae001a}
.panel{border:1px solid var(--line);background:var(--panel);border-radius:12px}
.machine{position:relative;border-color:var(--warm);box-shadow:0 20px 70px #0004,0 0 55px #efaf2806}
.machine:before,.machine:after{content:'';position:absolute;border:2px solid var(--gold);width:16px;height:16px;pointer-events:none}
.machine:before{top:-1px;left:-1px;border-right:none;border-bottom:none;border-radius:12px 0 0}
.machine:after{bottom:-1px;right:-1px;border-top:none;border-left:none;border-radius:0 0 12px}
.bar{padding:15px 20px;border-bottom:1px solid var(--line)}
.dash-title{font-size:18px;font-weight:600;letter-spacing:-.02em}
.dash-title .icon{color:var(--gold);width:21px;height:21px}
#state{letter-spacing:.05em;text-transform:uppercase}
.orbit{display:block;width:100%;background:linear-gradient(#080c13,#090d14)}
.orbit text{font:600 13px var(--mono);letter-spacing:1.1px;text-anchor:middle}
.states{padding:14px 5% 13px;border-top:1px solid var(--line);background:linear-gradient(#ffffff03,transparent)}
.track{display:flex;align-items:center;justify-content:space-between;gap:8px}
.track i{flex:1;height:1px;background:#334056;position:relative}
.track i:after{content:'';position:absolute;right:0;top:-3px;width:6px;height:6px;transform:rotate(45deg);border:solid #55647c;border-width:1px 1px 0 0}
.state{padding:5px 0;background:none;border:none;font-size:11px;color:var(--muted);gap:6px;letter-spacing:.01em}
.state:before{content:'';width:7px;height:7px;flex:none;border:1px solid;border-radius:50%}
.branches{justify-content:center;gap:8%;margin-top:6px}
.branches .state{font-size:10px;letter-spacing:.04em}
.branches .state:before{border-radius:1px;transform:rotate(45deg);width:6px;height:6px}
.state.hit{color:var(--tone)}
.state.hit:before{background:currentColor;box-shadow:0 0 8px currentColor}
.state[aria-pressed=true]{color:var(--tone);text-decoration:underline;text-underline-offset:4px}
.metrics{display:grid;grid-template-columns:1.17fr 1fr .9fr 1.12fr;border-top:1px solid var(--line);border-radius:0 0 12px 12px;background:#0e141f}
.metric{padding:16px 10px 15px;text-align:center}
.metric+.metric{border-left:1px solid var(--line)}
.metric span,.metric small{display:block;color:var(--muted);font:500 12px 'IBM Plex Sans',Arial,sans-serif;margin-bottom:6px}
.metric strong{display:block;font-size:clamp(13px,1.08vw,16px);letter-spacing:-.02em;line-height:1.4}
.metric small{font:11px var(--mono);margin:4px 0 0}
section{border-top:1px solid var(--line);padding:40px 0 52px}
.section-title{margin-bottom:24px;gap:16px}
.section-title h2{display:flex;align-items:center;gap:15px}
.num{color:var(--gold);font-size:15px;letter-spacing:0;font-weight:500;display:flex;align-items:center;gap:13px;flex:none}
.num:after{content:'//';letter-spacing:-2px;color:#88662a;font-size:21px}
.hint{font:12px var(--mono);color:var(--muted)}
.cards,.split{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
.scenario{position:relative;display:flex;flex-direction:column;padding:24px;gap:11px;background:linear-gradient(120deg,color-mix(in srgb,var(--tone) 5%,transparent),transparent 52%),var(--panel);transition:border-color .2s}
.scenario:hover,.scenario.busy{border-color:color-mix(in srgb,var(--tone) 48%,transparent)}
.scenario:before{content:'';background:var(--tone);width:42px;height:2px;position:absolute;top:-1px;left:24px}
.glyph{color:var(--tone);display:grid;place-items:center;border:1px solid color-mix(in srgb,currentColor 25%,transparent);background:color-mix(in srgb,currentColor 8%,transparent);width:44px;height:44px;border-radius:9px;flex:none}
.glyph .icon{width:24px;height:24px}
.scenario .micro{color:var(--tone);margin-left:3px}
.scenario .tag{margin-left:auto;font-size:10px}
.scenario h3{font-size:clamp(22px,1.75vw,26px);margin:8px 0 0;max-width:355px}
.scenario p{margin-bottom:auto;padding-bottom:13px}
.block,.stream{margin-top:20px}
.stream{overflow:hidden}
#feed{max-height:465px;overflow:auto;background:var(--well)}
.event{display:grid;grid-template-columns:36px 1fr auto;align-items:center;gap:14px;padding:16px 20px;border-bottom:1px solid var(--line)}
.event:last-child{border:0}
.step{font:12px var(--mono);border:1px solid var(--line);color:var(--muted);text-align:center;padding:6px 0;border-radius:5px;background:var(--panel)}
.event .row,.hash{flex-wrap:wrap;gap:8px}
.event p{font:12px/1.6 var(--mono);margin-top:5px}
.event details{margin-top:7px}
.hash{display:flex;align-items:center;font-size:12px;color:#c8d4e5}
.mini,.tabs button,.tiny{background:var(--panel);color:#b2bfd0;font-size:13px;padding:8px 12px}
.mini{padding:6px 9px;font-size:11px}
.mini .icon{width:14px;height:14px}
.tabs{gap:7px;margin-bottom:18px}
.tabs button[aria-pressed=true]{border-color:var(--warm);background:#241e12;color:var(--gold)}
.table{overflow-x:auto}
table{width:100%;border-collapse:collapse;white-space:nowrap;text-align:left}
th,td{padding:15px 17px;border-bottom:1px solid var(--line)}
th{background:var(--console);font-size:10px}
td{font-size:14px}
td code,td small{display:block;font-size:11px;color:var(--muted);margin-top:3px}
td:nth-child(3),td:nth-child(4){font:13px var(--mono)}
tr:last-child td{border:0}
tbody tr:hover{background:#ffffff03}
.external{color:var(--blue);font-size:13px;white-space:nowrap}
.external:hover{text-decoration:underline}
.box{padding:23px}
.stack{display:flex;flex-direction:column;gap:15px}
.stack h3{margin-bottom:4px}
.stack h3 span{font:14px var(--mono);margin-right:8px;color:var(--gold)}
label{font-size:14px;display:block}
input:not([type=checkbox],[type=range]),textarea,select,pre{background:var(--well);border:1px solid var(--line);border-radius:7px;color:#d3deeb;padding:12px;font:13px/1.65 var(--mono);width:100%;display:block;margin-top:6px}
select{font-family:inherit}
textarea{resize:vertical}
textarea,pre{white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word}
pre{max-height:390px;overflow:auto;color:#bcd3e4}
input[type=range]{width:100%}
input{accent-color:var(--gold)}
input[type=checkbox]{width:17px;height:17px;flex:none}
.two{display:grid;grid-template-columns:1fr 1.45fr;gap:10px}
.inset{background:var(--console);border:1px solid var(--line);border-radius:8px;padding:14px;font-size:14px}
.inset+.inset,.inset .hash,.inset p{margin-top:7px}
details,summary{font-size:13px;color:var(--muted)}
summary{cursor:pointer;color:var(--blue)}
.notice{margin:12px 0;font-size:14px}
.split{grid-template-columns:1fr 1fr}
.split .panel{background:var(--well)}
.result{background:var(--well);border-radius:7px;padding:15px;border:1px solid var(--line)}
.result pre,.split pre{border:0;padding:0}
#mcpPresets button{font:12px var(--mono)}
#rpcRequest,#rpcResponse{height:350px}
#configText{max-height:260px}
footer{border-top:1px solid var(--line);padding:32px 0 50px;color:var(--muted);font-size:14px}
footer strong{color:var(--ink)}
footer p{margin-top:8px;font:12px/1.8 var(--mono)}
#toast{position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:20;background:#172234;border:1px solid #435064;border-radius:8px;padding:12px 18px;max-width:90vw;width:max-content;box-shadow:0 10px 65px #000a}
@media(max-width:1220px){
 .brand-tag{display:none}.wrap{width:93%}.hero{gap:3%}.actions .btn{font-size:14px;padding:12px}
 .box,.scenario{padding:18px}.cards{gap:12px}.scenario .tag{display:none}.state{font-size:10px}.metric{padding:15px 4px}
 .chip{font-size:11px;padding:6px 8px}.chip .icon{width:13px}.chips{max-width:410px}
}
@media(max-width:1040px){
 #menu{display:flex;padding:9px;margin-left:2px}#network{margin-left:auto}
 nav{display:none;position:absolute;top:100%;left:0;right:0;background:var(--panel);border-bottom:1px solid var(--line);padding:16px 5%}
 nav.open{display:grid;gap:0}nav a{padding:10px}
 .work{grid-template-columns:1fr}.hero{grid-template-columns:1fr 1.08fr}
 .actions .btn{padding:10px;font-size:13px;gap:5px}.actions{gap:8px}
 .metric strong{font-size:12px}.metric small{font-size:10px}.states{padding-inline:3%}
 .scenario h3{font-size:20px}.eyebrow{font-size:10px}.scenario button{padding-inline:8px}
}
@media(max-width:920px){
 .hero{grid-template-columns:1fr;gap:35px;padding:42px 0}.wrap{width:min(91%,730px)}
 .intro p{max-width:650px}h1{font-size:clamp(42px,8vw,62px)}
 .actions .btn{font-size:15px;padding:12px 18px}.chips{max-width:480px}.chip{font-size:12px}
 .cards,.split{grid-template-columns:1fr}.scenario .tag{display:inline-flex}.scenario h3{max-width:none;font-size:23px}
 .metric strong{font-size:15px}.state{font-size:12px}.states{padding-inline:5%}
 .event{grid-template-columns:30px 1fr;gap:10px}.event>.hash{grid-column:2}
 .bar{padding:14px}.section-title{margin-bottom:20px}
}
@media(max-width:560px){
 header .wrap{height:62px;gap:6px}.brand{font-size:18px;gap:5px}.brand svg{width:29px}
 #network{font-size:10px;gap:5px;padding:7px 8px}#network .icon,#netLedger{display:none}
 #menu{padding:6px}.hero{padding:32px 0;gap:28px}
 h1{font-size:clamp(34px,10.55vw,54px);line-height:1.075}.eyebrow{letter-spacing:.05em;margin-bottom:15px;font-size:clamp(9px,2.55vw,11px);gap:7px}.eyebrow:before{width:16px}
 .intro p{margin:16px 0;font-size:15px}.chip{font-size:10px;padding:6px 7px;gap:5px}.chips{display:grid;grid-template-columns:1fr 1fr;gap:6px}.chip{font-size:clamp(9px,2.7vw,12px);padding:7px 8px}
 .actions{margin-top:20px}.actions .btn{width:100%;min-height:44px;font-size:14px}
 .dash-title{font-size:15px;gap:6px}.dash-title .icon{width:17px}
 .bar{padding:12px;gap:8px}.status{font-size:10px;padding:5px 7px}
 .orbit text{font-size:16px;letter-spacing:0}.states{padding:12px 8px}.state,.branches .state{font-size:clamp(8px,2.15vw,10px);gap:3px}
 .track{gap:4px}.state:before{width:5px;height:5px}.track i:after{width:4px;height:4px;top:-2px}
 .metrics{grid-template-columns:1fr 1fr}.metric:nth-child(odd){border-left:none}.metric:nth-child(n+3){border-top:1px solid var(--line)}
 .metric{padding:12px 5px}.metric strong{font-size:14px}
 section{padding:30px 0 36px}.section-title h2{gap:10px}.num{gap:8px;font-size:13px}
 .scenario .tag{font-size:9px}.scenario .micro{font-size:10px}.scenario,.box{padding:16px}.glyph{width:36px;height:36px}
 .scenario h3{font-size:21px}.event{padding:13px 12px;gap:7px}.event .row{font-size:14px}.event p{font-size:11px}
 .tabs button{font-size:12px;padding:8px 9px}#mcpPresets button{font-size:11px}
 #rpcRequest,#rpcResponse{height:295px}.two{grid-template-columns:1fr}
 .table{background:none;border:none}table,tbody,tr,td{display:block;white-space:normal}thead{display:none}
 tr{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;background:var(--panel);padding:16px;margin-bottom:12px;border:1px solid var(--line);border-radius:9px}
 tr:last-child td,td{padding:0;border:0}td:nth-child(2),td:nth-child(5){width:100%}
 td:nth-child(2){font-size:17px}td:nth-child(4){color:var(--muted)}td:last-child{margin-left:auto}
}
@media(prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>
</head>
<body id="top">
<header><div class="wrap spread">
  <a class="brand" href="#top">${emblem} OrbitEscrow <span class="tag brand-tag">STELLAR L1 · FULL ORBIT</span></a>
  <nav id="nav"><a href="#scenarios">Scenarios</a><a href="#proofs">Proof Ledger</a><a href="#walkthrough">Workbench</a><a href="#inspector">Inspector</a><a href="#mcp-tester">MCP Console</a></nav>
  <button id="network" class="status" title="Refresh Horizon ledger"><span class="dot"></span><span id="netLabel">Connecting</span><span id="netLedger"></span>${icon('refresh')}</button>
  <button id="menu" aria-label="Navigation" aria-controls="nav" aria-expanded="false">${icon('menu')}</button>
</div></header>
<main class="wrap">
<div class="hero">
  <div class="intro">
    <div class="eyebrow">STELLAR HACKS: FULL ORBIT · WEBIN STUDIO</div>
    <h1><span>Zero-Custodian</span> <span>AI Agent Escrow</span> <span>on <b>Stellar Layer 1</b></span></h1>
    <p>Lock XLM in Claimable Balances for atomic multi-milestone payouts, arbiter splits and clawbacks. Gate access with x402 HTTP 402 and verify settlement with six Streamable HTTP MCP tools.</p>
    <div class="chips">${[['lock','Claimable Balances'],['layers','Multi-Milestone'],['scales','Arbitration'],['gate','x402 Gate'],['hash','SHA-256 Receipts'],['nodes','6 MCP Tools']].map(([name,label])=>`<span class="chip">${icon(name)}${label}</span>`).join('')}</div>
    <div class="actions"><a class="btn primary" href="#scenarios">${icon('play')} Run Live Testnet Scenario</a><a class="btn" href="#proofs">${icon('proof')} Audit On-Chain Proofs</a></div>
  </div>
  <div class="panel machine">
    <div class="bar spread"><h2 class="dash-title">${icon('pulse')} Orbital State Machine</h2><span id="state" class="status" aria-live="polite">Created</span></div>
    ${orbitalMap()}
    <div class="states" aria-label="Preview escrow states">
      <div class="track">${['CREATED','FUNDED','MILESTONE_VERIFIED','RELEASED'].map((s,i)=>`<button class="state ${i===3?'good':''}" data-state="${s}" title="Preview ${s}">${s}</button>`).join('<i></i>')}</div>
      <div class="row branches">
        <button class="state tone2" data-state="ARBITRATED" title="Preview arbitration">DISPUTED → ARBITRATED</button>
        <button class="state tone1" data-state="REFUNDED" title="Preview refund">EXPIRED → REFUNDED</button>
      </div>
    </div>
    <div class="metrics">
      <div class="metric"><span>Live Testnet Ledger</span><strong id="ledger" class="cyan">Connecting</strong><small id="closed">Horizon</small></div>
      <div class="metric"><span>Base L1 Fee</span><strong id="fee">0.00001 XLM</strong><small id="stroops">100 stroops</small></div>
      <div class="metric"><span>SCP Finality</span><strong>~5.0 sec</strong><small>Per ledger</small></div>
      <div class="metric"><span>MCP &amp; Custody</span><strong>6 Tools</strong><small>0 Custodian</small></div>
    </div>
  </div>
</div>
<section id="scenarios">
  <div class="section-title"><h2><span class="num">01</span>Live Testnet Scenarios</h2><span class="row hint">${icon('bolt')} Stellar Testnet · No wallet required</span></div>
  <div class="cards">${scenarioCards()}</div>
  <div class="panel stream">
    <div class="bar spread"><h3 class="dash-title">${icon('terminal')} Live Execution Telemetry</h3><span class="status cyan" id="runStatus" role="status">Verified proof highlights</span></div>
    <div id="feed" role="log" aria-label="Execution trace"></div>
  </div>
</section>
<section id="proofs">
  <div class="section-title"><h2><span class="num">02</span>Verified Testnet Proof Ledger</h2>
    <button id="verifyAll" class="primary">${icon('proof')} Verify All Live on Horizon</button></div>
  <div class="tabs" id="filters"></div>
  <div class="notice" id="verifyStatus" role="status"></div>
  <div class="panel table"><table aria-label="Stellar Testnet proofs"><thead><tr><th>Track</th><th>Flow action</th><th>Amount</th><th>Ledger</th><th>Transaction hash</th><th>Explorer</th><th>Horizon</th></tr></thead><tbody id="proofRows"></tbody></table></div>
</section>
<section id="walkthrough">
  <div class="section-title"><h2><span class="num">03</span>Manual Stellar Workbench</h2><button id="reset">${icon('refresh')} Reset Session</button></div>
  <div class="cards work">
    <article class="panel box stack">
      <h3><span>01</span>Provision agents</h3>
      <p>Friendbot funds fresh Testnet accounts. Signing keys stay in page memory and travel to the Worker for signing. Resetting or reloading discards them.</p>
      <label class="row"><input id="arb" type="checkbox">Include Arbiter Agent (for Dispute Split/Clawback)</label>
      <button class="primary" id="provision">1. Provision Client &amp; Worker Agents (Friendbot)</button>
      <div id="accounts"></div>
    </article>
    <article class="panel box stack">
      <h3><span>02</span>Lock escrow</h3>
      <label>Escrow mode<select id="mode"><option value="single">Single Claimable Balance</option><option value="multi">Atomic 2-Milestone Tranches</option></select></label>
      <div class="two"><label>Amount XLM<input id="amount" inputmode="decimal" value="25"></label>
      <label>Deadline<select id="ttl"><option value="20">20s Test Refund</option><option value="600">10m</option><option value="3600" selected>1h</option></select></label></div>
      <small id="allocation" hidden></small>
      <label>Task Spec JSON<textarea id="task" rows="5">{
  "task": "Code audit",
  "scope": "Dependencies"
}</textarea></label>
      <button id="lock" class="primary" disabled>${icon('lock')} 2. Lock Escrow</button>
      <div id="locked"></div>
    </article>
    <article class="panel box stack">
      <h3><span>03</span>Settle on-chain</h3>
      <label id="trancheLabel" hidden>Active tranche<select id="tranche"></select></label>
      <label>Deliverable JSON<textarea id="delivery" rows="5">{
  "status": "Complete",
  "packagesAudited": 42
}</textarea></label>
      <button id="claim" class="primary" disabled>3. Deliver Result &amp; Claim On-Chain</button>
      <button id="reclaim" disabled>${icon('clock')} Reclaim Expired Escrow (Client)</button>
      <div id="dispute" class="inset stack" hidden>
        <label>Worker Share % <output class="bad" id="pct">40%</output><input type="range" id="share" min="0" max="100" value="40"></label>
        <small id="splitValue"></small>
        <button id="arbitrate" class="bad" disabled>${icon('scales')} Execute On-Chain Arbitration</button>
      </div>
      <div id="settled"></div>
    </article>
  </div>
  <div class="notice" role="status" id="manualStatus"></div>
</section>
<section id="inspector">
  <div class="section-title"><h2><span class="num">04</span>Horizon Inspector &amp; Lifecycle Auditor</h2><span class="tag cyan">GET /api/inspect · /api/audit</span></div>
  <div class="tabs" id="inspectPresets"></div>
  <div class="panel box stack">
    <div class="tabs" id="inspectModes"></div>
    <label><span id="keyLabel">Transaction Hash</span><input id="key" spellcheck="false"></label>
    <label id="settlementLabel" hidden>Settlement transaction hash<input id="settlement" spellcheck="false"></label>
    <div class="stack" id="checks">
      <label>Optional deliverable text or canonical JSON<textarea rows="3" id="payload" spellcheck="false"></textarea></label>
      <label>Optional expected task SHA-256<input id="expected" spellcheck="false" placeholder="64 hex characters"></label>
    </div>
    <div class="spread"><button id="inspect" class="primary">${icon('search')} Inspect Live</button><span id="inspectStatus" class="status" role="status">Checking Horizon</span></div>
    <div class="result"><div id="inspectSummary"></div><pre id="inspectOutput"></pre></div>
  </div>
</section>
<section id="mcp-tester">
  <div class="section-title"><h2><span class="num">05</span>Streamable HTTP MCP Console</h2><span class="tag cyan">JSON-RPC 2.0 · POST /mcp</span></div>
  <div class="tabs" id="mcpPresets"></div>
  <div class="split">
    <div class="panel stack box"><label for="rpcRequest" class="micro">Request</label><textarea spellcheck="false" id="rpcRequest"></textarea>
    <button class="primary" id="send">${icon('terminal')} Send JSON-RPC Request</button></div>
    <div class="panel stack box"><div class="spread"><span class="micro">Live Response</span><span id="rpcStatus" class="status" role="status">Connecting</span></div><pre id="rpcResponse"></pre></div>
  </div>
  <div class="panel box block stack">
    <div class="spread"><h3 class="dash-title">${icon('nodes')} MCP Configuration</h3>
      <button id="copyConfig">${icon('copy')} Copy Config</button></div>
    <div class="tabs" id="configTabs"></div><pre id="configText"></pre>
  </div>
</section>
</main>
<footer><div class="wrap"><div class="spread"><div><strong>OrbitEscrow</strong> by <strong>Webin Studio</strong> · webinstudio-plugins · <a class="cyan" href="mailto:support@webinstudio.co.kr">support@webinstudio.co.kr</a></div>Stellar Testnet Only · Zero Custodian · Zero Server Key Persistence</div>
  <p>Powered by @stellar/stellar-sdk, Horizon &amp; Streamable HTTP MCP</p></div></footer>
<div id="toast" role="status" hidden></div>
<script>
const BOOTSTRAP = ${bootstrap};
${clientScript}
</script>
</body></html>`;
}

const clientScript = String.raw`
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const esc = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
  const short = s => s ? s.slice(0,9)+'…'+s.slice(-7) : '';
  const pretty = value => JSON.stringify(value,null,2);
  const ledger = n => n ? '#'+Number(n).toLocaleString('en-US') : '—';
  const xlm = amount => Number(amount)+' XLM';
  const copyBtn = (value,label='') => '<button type="button" class="mini" title="Copy '+esc(label||'hash')+'" aria-label="Copy '+esc(label||'hash')+'" data-copy="'+esc(value)+'">${icon('copy')}'+esc(label)+'</button>';
  const hash = value => '<span class="hash"><span title="'+esc(value)+'">'+esc(short(value))+'</span>'+copyBtn(value)+'</span>';
  const expert = tx => '<a class="external" target="_blank" rel="noopener noreferrer" href="'+esc(BOOTSTRAP.explorerBaseUrl+'/tx/'+encodeURIComponent(tx))+'">Stellar Expert ↗</a>';
  const detail = (label,body) => '<details><summary>'+esc(label)+'</summary><pre>'+esc(body)+'</pre></details>';
  const flags = (id,text,kind='') => {
    $(id).textContent=text;
    $(id).className='status '+kind;
  };
  const tabs = (id,labels,handler) => {
    $(id).replaceChildren(...labels.map((label,i)=>{
      const button=document.createElement('button');
      button.textContent=label;
      button.onclick=()=>handler(i);
      return button;
    }));
  };
  function selectTab(id,index){
    Array.from($(id).children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
  }
  let toastTimer;
  function toast(text){
    $('toast').textContent=text;
    $('toast').hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>$('toast').hidden=true,2500);
  }
  async function copy(value,button){
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const tmp=document.createElement('textarea');
      tmp.value=value;
      tmp.style.position='fixed';
      tmp.style.top='0';
      document.body.append(tmp);
      tmp.select();
      try { if(!document.execCommand('copy')) throw new Error(); }
      catch { toast('Clipboard unavailable. Select the text to copy.'); return; }
      finally { tmp.remove(); }
    }
    toast('Copied');
    if(button.id==='copyConfig'){
      button.textContent='Copied';
      clearTimeout(button.feedback);
      button.feedback=setTimeout(()=>button.innerHTML='${icon('copy')} Copy Config',1600);
    }
  }
  document.addEventListener('click',e=>{
    const btn=e.target.closest('[data-copy]');
    if(btn) copy(btn.dataset.copy,btn);
    if(!e.target.closest('#menu')) toggleMenu(false);
  });
  function toggleMenu(open){
    $('nav').classList.toggle('open',open);
    $('menu').setAttribute('aria-expanded',String(open));
  }
  $('menu').onclick=()=>toggleMenu(!$('nav').classList.contains('open'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape') toggleMenu(false);});
  const navLinks=all('nav a');
  function highlight(){
    const link=navLinks.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<150).pop();
    navLinks.forEach(a=>a.classList.toggle('current',a===link));
  }
  window.addEventListener('scroll',highlight,{passive:true});
  const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
  function animate(){
    if (window.gsap){
      if(!motion()) return;
      window.gsap.from('.intro > *, .machine',{y:10,opacity:.74,duration:.58,stagger:.055,ease:'power3.out',clearProps:'transform,opacity'});
      window.gsap.to('#sweep',{rotation:360,transformOrigin:'50% 50%',duration:18,repeat:-1,ease:'none'});
      window.gsap.to('#packets',{strokeDashoffset:-148,duration:2.5,repeat:-1,ease:'none'});
    }
  }
  if (window.gsap) animate();
  else document.querySelector('script[src*="gsap"]').addEventListener('load',animate,{once:true});

  const mainPath=['CREATED','FUNDED','MILESTONE_VERIFIED','RELEASED'];
  const stateButtons=all('[data-state]');
  function showState(state,preview=false){
    const branch=['DISPUTED','ARBITRATED'].includes(state)?'ARBITRATED':['EXPIRED','REFUNDED'].includes(state)?'REFUNDED':null;
    const path=branch?['CREATED','FUNDED',branch]:mainPath.slice(0,mainPath.indexOf(state)+1);
    stateButtons.forEach(btn=>{
      btn.classList.toggle('hit',path.includes(btn.dataset.state));
      btn.setAttribute('aria-pressed',String(btn.dataset.state===(branch||state)));
    });
    flags('state',(preview?'Preview · ':'')+state.replaceAll('_',' '),branch==='ARBITRATED'?'bad':branch?'cyan':state==='RELEASED'?'good':'');
    if (window.gsap){
      if(motion()) window.gsap.fromTo('#state',{y:3,opacity:.6},{y:0,opacity:1,duration:.27,overwrite:true});
    }
  }
  stateButtons.forEach(btn=>btn.onclick=()=>showState(btn.dataset.state,true));
  showState('CREATED');

  // Leave the exact HTTP status available to the telemetry and RPC panes.
  async function request(path,body,headers={},raw=false){
    const start=performance.now();
    const response=await fetch(path,body===undefined?{cache:'no-store'}:{
      method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream',...headers},body:JSON.stringify(body)
    });
    const text=await response.text();
    let data;
    try { data=text?JSON.parse(text):null; }
    catch { data={error:'Unexpected response from '+path.split('?')[0]}; }
    const result={data,status:response.status,headers:response.headers,ms:Math.round(performance.now()-start)};
    if(!raw && (!response.ok||!data||data.ok===false||data.error)){
      throw Object.assign(new Error(data?.error?.message||data?.error||'No data returned'),{status:response.status});
    }
    return result;
  }
  const errorText=e=>(e.status?'HTTP '+e.status+' · ':'')+e.message;
  const query=(path,params)=>path+'?'+new URLSearchParams(Object.entries(params).filter(([,v])=>v!==''&&v!=null));
  async function network(){
    $('network').disabled=true;
    try{
      const {data}=await request('/api/network');
      $('netLabel').textContent='Testnet Live';
      $('netLedger').textContent='· Ledger '+ledger(data.sequence);
      $('network').className='status good';
      $('ledger').textContent=ledger(data.sequence);
      $('closed').textContent=new Date(data.closedAt).toISOString().slice(11,19)+' UTC';
      $('fee').textContent=xlm(data.baseFeeStroops/1e7);
      $('stroops').textContent=data.baseFeeStroops+' stroops';
      $('network').title='Refresh Horizon · '+data.closedAt;
    }catch(e){
      $('network').className='status';
      $('netLabel').textContent='Testnet · Retry';
      $('netLedger').textContent='';
      $('ledger').textContent='Unavailable';
      $('closed').textContent='Refresh above';
      $('network').title=errorText(e);
    }finally{$('network').disabled=false;}
  }
  $('network').onclick=network;

  const proof=BOOTSTRAP.liveProof||{};
  const happy=proof.happyPath||{}, multi=proof.milestonePath||{}, arb=proof.arbitrationPath||{}, refund=proof.expiryRefundPath||{}, sig=proof.multisigGovernancePath||{};
  const tracks=['All Proofs','Happy + x402','Multi-Milestone','Arbiter Dispute','Expiry Refund','Multi-Sig'];
  const rows=[];
  function addProof(track,action,item,field,amount,state,digest,key){
    const tx=item[field?field+'TxHash':'txHash'];
    if(tx) rows.push({track,action,tx,ledger:item[field?field+'Ledger':'ledger'],amount,state,digest,key});
  }
  addProof(1,'Happy Path Lock',happy,'create',xlm(happy.amountXlm),'FUNDED',happy.taskHashSha256);
  addProof(1,'Atomic Claim + Receipt',happy,'claim',xlm(happy.amountXlm),'RELEASED',happy.deliverableSha256,happy.receiptDataKey);
  addProof(2,'Atomic 2-Milestone Lock',multi,'create',(multi.tranches||[]).map(t=>Number(t.amountXlm)).join(' + ')+' XLM','FUNDED');
  (multi.tranches||[]).forEach((t,i)=>addProof(2,'M'+(i+1)+' Claim',t,'claim',xlm(t.amountXlm),i?'RELEASED':'MILESTONE_VERIFIED',t.deliverableSha256,t.receiptDataKey));
  addProof(3,'Arbiter-Guarded Lock',arb,'create',xlm(arb.amountXlm),'FUNDED');
  addProof(3,'Atomic 40/60 Split Verdict',arb,'arbitration',Number(arb.workerPayoutXlm)+' / '+xlm(arb.clientRefundXlm),'ARBITRATED',arb.verdictSha256,arb.verdictDataKey);
  addProof(4,'Short-TTL Expiry Lock',refund,'create',xlm(refund.amountXlm),'FUNDED');
  addProof(4,'Trustless Client Reclaim',refund,'reclaim',xlm(refund.amountXlm),'REFUNDED');
  addProof(5,'Native 2-of-2 L1 setOptions',sig,'','—','MULTI-SIG');
  let filter=0;
  function showRows(index=filter){
    filter=index;
    selectTab('filters',index);
    $('proofRows').innerHTML=rows.map((r,i)=>{
      if(index && index!==r.track)return '';
      return '<tr><td><button class="tag '+(['','','cyan','bad','cyan',''][r.track])+'" data-preview="'+i+'" title="Preview proof">'+tracks[r.track]+'</button></td>'+
        '<td>'+esc(r.action)+(r.key?'<code>'+esc(r.key)+'</code>':'')+
        (r.checked?'<small class="good">HORIZON 200 · LEDGER '+ledger(r.checked)+'</small>':r.error?'<small class="bad">Unavailable · Retry</small>':'')+'</td>'+
        '<td>'+esc(r.amount)+'</td><td>'+ledger(r.ledger)+'</td><td>'+hash(r.tx)+'</td><td>'+expert(r.tx)+'</td>'+
        '<td><div class="row"><button class="mini" data-verify="'+i+'" '+(r.pending?'disabled':'')+'>'+(r.pending?'Checking…':r.checked?'Recheck':'Verify Live')+'</button><button class="mini" aria-label="Inspect '+esc(r.action)+'" title="Inspect" data-inspect="'+i+'">${icon('search')}</button></div></td></tr>';
    }).join('');
  }
  tabs('filters',tracks,i=>{
    showRows(i);
    if(i && i!==5) showState(rows.filter(r=>r.track===i).at(-1)?.state||'CREATED',true);
  });
  showRows();
  function verifyRow(r){
    if(r.pending)return r.pending;
    r.checked=null; r.error='';
    r.pending=(async()=>{
      try{
        const {data,status}=await request(query('/api/inspect',{tx:r.tx}));
        if(status!==200||!data.successful||data.txHash!==r.tx||data.ledger!==r.ledger)throw new Error('Transaction or ledger mismatch');
        r.checked=data.ledger;
      }catch(e){r.error=errorText(e);}
      finally{r.pending=null;showRows();}
    })();
    showRows();
    return r.pending;
  }
  $('verifyAll').onclick=async()=>{
    $('verifyAll').disabled=true;
    let done=0;
    for(let i=0;i<rows.length;i+=2){
      $('verifyStatus').textContent='Checking all tracks on Horizon · '+done+' / '+rows.length;
      await Promise.all(rows.slice(i,i+2).map(verifyRow));
      done+=rows.slice(i,i+2).length;
    }
    const total=rows.filter(r=>r.checked).length;
    $('verifyStatus').textContent=total+' / '+rows.length+' transactions confirmed'+(total<rows.length?' · '+rows.find(r=>r.error)?.error:'');
    $('verifyAll').disabled=false;
  };
  $('proofRows').onclick=async e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const {preview,verify,inspect}=b.dataset;
    if(preview!=null){
      const r=rows[preview];
      if(r.track!==5) showState(r.state,true);
      toast('Proof preview · '+r.action+' · '+ledger(r.ledger));
    }
    if(verify!=null){
      const r=rows[verify];
      await verifyRow(r);
      toast(r.error||'Confirmed on Horizon · '+ledger(r.checked));
    }
    if(inspect!=null){
      const r=rows[inspect];
      inspectPreset(0,r.tx,'',r.tx===happy.claimTxHash?happy.canonicalDeliverable:'',r.tx===happy.createTxHash?happy.taskHashSha256:'');
      $('inspector').scrollIntoView();
    }
  };

  let eventCount=0;
  function log(title,{status,tx,number,note='',extra='',bad=false}={}){
    const line=document.createElement('div');
    line.className='event';
    line.innerHTML='<span class="step">'+String(++eventCount).padStart(2,'0')+'</span><div><div class="row"><strong>'+esc(title)+'</strong>'+
      (status?'<span class="tag '+(bad?'bad':status===402?'':'good')+'">HTTP '+status+'</span>':'')+
      (number?'<span class="hash cyan">'+ledger(number)+'</span>':'')+'</div><p class="'+(bad?'bad':'')+'">'+esc(note)+'</p>'+extra+'</div>'+
      (tx?'<div class="hash">'+hash(tx)+expert(tx)+'</div>':'');
    $('feed').append(line);
    $('feed').scrollTop=$('feed').scrollHeight;
  }
  function trace(r){
    log(r.action+' · '+r.amount,{tx:r.tx,number:r.ledger,note:[r.state,r.key,r.digest?'SHA-256 '+short(r.digest):''].filter(Boolean).join(' · '),extra:r.digest?detail('SHA-256 digest',r.digest):''});
  }
  rows.filter(r=>[happy.claimTxHash,multi.createTxHash,arb.arbitrationTxHash].includes(r.tx)).forEach(trace);
  if(!eventCount)log('Ready for live execution');
  $('feed').scrollTop=0;
  const rpc=(name,args)=>name==='tools/list'?{jsonrpc:'2.0',id:1,method:name}:
    {jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}};
  const verifyTool='stellar_verify_receipt_tx',auditTool='stellar_audit_escrow_lifecycle';
  async function callTool(name,args){
    const {data}=await request('/mcp',rpc(name,args));
    if(data.result?.isError||!data.result?.structuredContent) throw new Error(data.result?.content?.[0]?.text||'No MCP result');
    return data.result.structuredContent;
  }
  const auditUrl=(createTx,settlementTx,deliverable,expectedTaskHash)=>query('/api/audit',{createTx,settlementTx,deliverable,expectedTaskHash});
  function auditEntry(report,state,tx,digest){
    const checks=report.cryptographicChecks;
    if(!checks?.createTxConfirmed||!checks.settlementTxConfirmed||checks.deliverableVerified===false||
       report.stateMachinePath?.at(-1)!==state||(digest && checks.settlementMemoHash!==digest)){
      throw new Error('Lifecycle verification did not match the selected proof.');
    }
    log('Lifecycle audit',{status:200,number:report.timing.settlementLedger,tx,note:report.stateMachinePath.join(' → '),extra:detail('Audit report',pretty(report))});
    showState(state);
  }
  async function replay(i){
    const track=[2,1,3][i],entries=rows.filter(r=>r.track===track);
    if(!entries.length)throw new Error('No recorded proofs available');
    entries.forEach(trace);
    if(i===1)log('Recorded x402 attestation',{note:happy.x402AttestationSha256});
    showState(entries.at(-1).state,true);
    for(const r of entries.slice(1)){
      const {data}=await request(auditUrl(entries[0].tx,r.tx,i===1?happy.canonicalDeliverable:null,i===1?happy.taskHashSha256:null));
      auditEntry(data,i===2?'ARBITRATED':'RELEASED',r.tx,r.digest);
    }
  }

  // Only the explicitly selected public fields below are sent to the UI.
  async function provisionAgents(withArbiter,progress){
    const agents={};
    for(const role of withArbiter?['client','worker','arbiter']:['client','worker']){
      progress('Funding '+role+' via Friendbot…');
      const {data,status}=await request('/api/testnet/faucet',{role});
      agents[role]=data;
      log('Friendbot · '+role,{status,number:data.ledger,tx:data.fundingTxHash,note:xlm(data.balanceXlm)+' · '+short(data.publicKey)});
    }
    return agents;
  }
  function amounts(value){
    if(!/^\d+(\.\d{1,7})?$/.test(value))throw new Error('Enter XLM with up to seven decimal places.');
    const n=Math.round(Number(value)*1e7);
    if(!Number.isSafeInteger(n)||n<2)throw new Error('Enter at least two stroops for a split.');
    const first=Math.round(n*.4);
    return [(first/1e7).toFixed(7),((n-first)/1e7).toFixed(7)];
  }
  async function lockFunds(agents,amount,ttl,taskSpec,milestones){
    const params={clientSecret:agents.client.secretKey,workerPublicKey:agents.worker.publicKey,
      arbiterPublicKey:agents.arbiter?.publicKey,taskSpec};
    if(milestones){
      params.milestones=amounts(amount).map((amountXlm,i)=>({
        label:i?'M2: Final verification':'M1: Initial audit',amountXlm,deadlineSeconds:ttl*(i+1)
      }));
    }else{params.amountXlm=amount;params.deadlineSeconds=ttl;}
    const {data,status}=await request('/api/escrow/'+(milestones?'milestones':'create'),params);
    showState('FUNDED');
    log(milestones?'Atomic lock · '+params.milestones.map(t=>Number(t.amountXlm)).join(' + ')+' XLM':'Escrow lock · '+xlm(data.amountXlm),
      {status,number:data.ledger,tx:data.txHash,note:'CREATED → FUNDED · SHA-256 '+short(data.taskHashSha256),extra:detail('Task SHA-256',data.taskHashSha256)});
    return data;
  }
  async function settle(kind,agents,lock,part,payload,share,last=true){
    const params={claimableBalanceId:part.claimableBalanceId};
    if(kind==='claim'){
      Object.assign(params,{workerSecret:agents.worker.secretKey,deliverablePayload:payload,expectedTaskHash:lock.taskHashSha256});
    }else if(kind==='arbitrate'){
      Object.assign(params,{arbiterSecret:agents.arbiter.secretKey,workerSharePct:share,verdictReason:'Partial delivery · '+share+'% accepted',
        workerPublicKey:agents.worker.publicKey,clientPublicKey:agents.client.publicKey});
      showState('DISPUTED');
    }else{params.clientSecret=agents.client.secretKey;}
    const {data,status}=await request('/api/escrow/'+kind,params);
    const tx=data.claimTxHash||data.arbitrationTxHash||data.reclaimTxHash;
    const digest=data.deliverableSha256||data.verdictSha256;
    const state=kind==='claim'?(last?'RELEASED':'MILESTONE_VERIFIED'):kind==='arbitrate'?'ARBITRATED':'REFUNDED';
    const title=kind==='claim'?'Claim · '+xlm(data.claimedAmountXlm):kind==='arbitrate'?
      'Worker '+xlm(data.workerPayoutXlm)+' · Client '+xlm(data.clientRefundXlm):'Client reclaim · '+xlm(data.reclaimedAmountXlm);
    log((part.label?part.label+' · ':'')+title,{status,tx,number:data.ledger,note:[state,data.receiptDataKey||data.verdictDataKey,digest?'SHA-256 '+short(digest):''].filter(Boolean).join(' · '),extra:digest?detail('SHA-256 digest',digest):''});
    showState(state);
    return {tx,data,title,state,digest};
  }
  // A 402 is the successful first leg of x402. Handle this protocol exchange
  // independently, returning the quote and payment header to the trace.
  function quoteWorker(){
    self.onmessage=async event=>{
      try{
        const response=await fetch(event.data.url,{
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(event.data.body)
        });
        self.postMessage({status:response.status,header:response.headers.get('X-PAYMENT-REQUIRED'),data:await response.json()});
      }catch(error){self.postMessage({error:error.message});}
    };
  }
  async function fetchQuote(body){
    const path='/api/x402/settle';
    let worker,source;
    try{
      source=URL.createObjectURL(new Blob(['('+quoteWorker.toString()+')()'],{type:'text/javascript'}));
      worker=new Worker(source);
    }catch{
      if(source)URL.revokeObjectURL(source);
      const {status,headers,data}=await request(path,body,{},true);
      return {status,data,header:headers.get('X-PAYMENT-REQUIRED')};
    }
    try{
      return await new Promise((resolve,reject)=>{
        worker.onmessage=({data})=>data.error?reject(new Error(data.error)):resolve(data);
        worker.onerror=event=>reject(new Error(event.message||'Could not read the x402 challenge'));
        worker.postMessage({url:new URL(path,location.href).href,body});
      });
    }finally{worker.terminate();URL.revokeObjectURL(source);}
  }
  async function challenge(taskSpec,destination){
    const {data,status,header}=await fetchQuote({destination,amountXlm:'25',taskSpec});
    if(status!==402||!data?.x402||!header)throw new Error('Expected an HTTP 402 payment challenge with X-PAYMENT-REQUIRED.');
    const uri=data.x402.sep7PayUri;
    log('HTTP 402 Payment Required',{status,note:(destination?'Session worker':'Default worker')+' · SEP-0007 · '+short(data.x402.taskHashSha256),
      extra:detail('X-PAYMENT-REQUIRED',header)+detail('SEP-0007 URI',uri)+copyBtn(uri,'Copy URI')});
    return data.x402;
  }
  function progress(text){flags('runStatus',text,'cyan');}
  async function runScenario(i){
    const taskSpec=[{task:'Autonomous code audit',milestones:['Dependencies','Final verification']},
      'OrbitEscrow x402 Research Dataset: Autonomous DeFi Risk & Liquidity Telemetry',{task:'Review partially delivered research'}][i];
    if(i===1)await challenge(taskSpec);
    const agents=await provisionAgents(i===2,progress);
    // Friendbot generates a new key. Bind the actual quote to it before locking.
    const quote=i===1?await challenge(taskSpec,agents.worker.publicKey):null;
    progress('Locking XLM on Stellar…');
    const lock=await lockFunds(agents,i===2?'12':'25',3600,taskSpec,i===0);
    if(i===0){
      const claims=[];
      for(const [index,part] of lock.milestones.entries()){
        progress('Claiming M'+(index+1)+'…');
        const deliverableText=JSON.stringify({milestone:part.label,status:'Complete'});
        const result=await settle('claim',agents,lock,part,deliverableText,null,index===1);
        claims.push({...result,deliverableText});
      }
      progress('Auditing both receipts via MCP…');
      for(const c of claims){
        const report=await callTool(auditTool,{createTxHash:lock.txHash,settlementTxHash:c.tx,deliverableText:c.deliverableText,expectedTaskHash:lock.taskHashSha256});
        auditEntry(report,'RELEASED',c.tx,c.digest);
      }
    }else if(i===1){
      progress('Submitting X-STELLAR-ESCROW-TX…');
      const {data,status}=await request('/api/x402/settle',{minAmountXlm:'25',expectedTaskHash:quote.taskHashSha256,expectedDestination:agents.worker.publicKey},{'X-STELLAR-ESCROW-TX':lock.txHash});
      log('HTTP 200 OK · Attestation Unlocked',{status,tx:data.txHash,number:data.ledger,note:'Attestation SHA-256 '+short(data.attestationSha256),extra:detail('Attestation',pretty(data))});
      progress('Claiming research escrow…');
      await settle('claim',agents,lock,lock,{dataset:'Liquidity telemetry',attestation:data.attestationSha256});
    }else{
      progress('Disputed · Executing split…');
      const verdict=await settle('arbitrate',agents,lock,lock,null,40);
      progress('Auditing verdict…');
      const {data}=await request(auditUrl(lock.txHash,verdict.tx));
      auditEntry(data,'ARBITRATED',verdict.tx,verdict.digest);
    }
  }
  let running=false;
  const scenarioButtons=all('[data-run],[data-replay]');
  scenarioButtons.forEach(btn=>btn.onclick=async()=>{
    if(running||manualBusy)return;
    running=true;
    syncManual();
    scenarioButtons.forEach(b=>b.disabled=true);
    btn.closest('article').classList.add('busy');
    const live=btn.dataset.run!=null;
    const i=Number(btn.dataset.run??btn.dataset.replay);
    $('feed').replaceChildren(); eventCount=0;
    progress(live?'Starting scenario 0'+(i+1)+'…':'Auditing recorded proof…');
    showState('CREATED');
    $('runStatus').scrollIntoView({block:'center'});
    try{
      if(live)await runScenario(i);else await replay(i);
      flags('runStatus',live?'Scenario complete':'Replay confirmed on Horizon','good');
      network();
    }catch(e){
      log('Execution stopped',{status:e.status,note:e.message,bad:true});
      flags('runStatus','Check trace · Retry available','bad');
    }finally{
      running=false;
      scenarioButtons.forEach(b=>b.disabled=false);
      btn.closest('article').classList.remove('busy');
      syncManual();
    }
  });

  // Workbench sessions are independent of the automated scenarios.
  let manualBusy=false, agents=null, lock=null, openParts=[];
  function manualMessage(message,kind='cyan'){
    $('manualStatus').className='notice '+kind;
    $('manualStatus').textContent=message;
  }
  function allocation(){
    $('allocation').hidden=$('mode').value!=='multi';
    if($('allocation').hidden)return;
    try{
      const [one,two]=amounts($('amount').value);
      $('allocation').textContent='M1 · '+xlm(one)+' at the selected deadline. M2 · '+xlm(two)+' at twice that interval.';
    }catch(e){$('allocation').textContent=e.message;}
  }
  function splitValue(){
    const pct=Number($('share').value);
    $('pct').textContent=pct+'%';
    const part=openParts[Number($('tranche').value)];
    if(!part){$('splitValue').textContent='Client share '+(100-pct)+'%';return;}
    const total=Math.round(Number(part.amountXlm)*1e7),worker=Math.round(total*pct/100);
    $('splitValue').textContent='Worker '+xlm(worker/1e7)+' · Client '+xlm((total-worker)/1e7);
  }
  function syncManual(){
    const busy=manualBusy||running;
    $('reset').disabled=busy;
    $('provision').disabled=$('arb').disabled=busy||!!agents;
    ['mode','amount','ttl','task'].forEach(id=>$(id).disabled=busy||!!lock);
    $('lock').disabled=busy||!agents||!!lock;
    ['claim','reclaim','arbitrate','tranche','share','delivery'].forEach(id=>$(id).disabled=busy||!openParts.length);
    $('dispute').hidden=!$('arb').checked;
    $('trancheLabel').hidden=!lock?.milestones||!openParts.length;
    all('[data-receipt]').forEach(btn=>btn.disabled=busy);
    scenarioButtons.forEach(b=>b.disabled=busy);
    splitValue();
  }
  function refreshParts(){
    $('tranche').replaceChildren(...openParts.map((p,i)=>new Option((p.label||'Escrow')+' · '+xlm(p.amountXlm),i)));
    splitValue();
  }
  function jsonText(id){
    const text=$(id).value.trim();
    try{JSON.parse(text);}catch{throw new Error('Enter valid JSON for '+(id==='task'?'the task specification':'the deliverable')+'.');}
    return text;
  }
  function renderAccounts(){
    $('accounts').innerHTML=Object.entries(agents).map(([role,a])=>
      '<div class="inset"><div class="spread"><span class="micro">'+role+'</span><strong>'+esc(xlm(a.balanceXlm))+'</strong></div>'+
      hash(a.publicKey)+'<p>Funding · '+expert(a.fundingTxHash)+'</p></div>').join('');
  }
  function renderLock(){
    $('locked').innerHTML='<div class="inset"><div class="spread">Task SHA-256 '+expert(lock.txHash)+'</div>'+hash(lock.taskHashSha256)+
      detail('Full task digest',lock.taskHashSha256)+detail('SEP-0007 payment URI',lock.sep7PayUri)+copyBtn(lock.sep7PayUri,'Copy URI')+'</div>'+
      openParts.map(p=>'<div class="inset"><strong>'+esc(p.label||'Claimable Balance')+' · '+esc(xlm(p.amountXlm))+'</strong>'+
        detail('Claimable Balance ID',p.claimableBalanceId)+hash(p.claimableBalanceId)+
        Object.values(p.predicates).map(text=>'<p>'+esc(text)+'</p>').join('')+'</div>').join('');
  }
  async function manual(action){
    if(manualBusy||running)return;
    manualBusy=true;
    syncManual();
    const target=$(action);
    const old=target.innerHTML;
    target.textContent='Waiting for Testnet…';
    try{
      if(action==='provision'){
        showState('CREATED');
        agents=await provisionAgents($('arb').checked,manualMessage);
        renderAccounts();
        manualMessage('Agents funded. Choose a mode and lock the task.','good');
      }else if(action==='lock'){
        manualMessage('Submitting escrow…');
        lock=await lockFunds(agents,$('amount').value.trim(),Number($('ttl').value),jsonText('task'),$('mode').value==='multi');
        agents.client.balanceXlm=lock.clientRemainingBalanceXlm??agents.client.balanceXlm;
        openParts=lock.milestones?[...lock.milestones]:[lock];
        refreshParts();renderLock();renderAccounts();
        manualMessage('Locked at ledger '+ledger(lock.ledger)+' · first deadline '+openParts[0].deadlineIso,'good');
      }else{
        const index=Number($('tranche').value),part=openParts[index];
        const payload=action==='claim'?jsonText('delivery'):null;
        manualMessage('Submitting settlement…');
        const result=await settle(action,agents,lock,part,payload,Number($('share').value),openParts.length===1);
        openParts.splice(index,1);
        refreshParts();
        const {tx,data,title,state,digest}=result;
        agents.client.balanceXlm=data.clientNewBalanceXlm??data.sponsorCurrentBalanceXlm??agents.client.balanceXlm;
        agents.worker.balanceXlm=data.workerNewBalanceXlm??agents.worker.balanceXlm;
        renderAccounts();
        const card=document.createElement('div');
        card.className='inset';
        card.innerHTML='<div class="micro good">'+state+' · '+ledger(data.ledger)+'</div><strong>'+esc(title)+'</strong>'+hash(tx)+expert(tx)+
          (digest?detail(data.receiptDataKey||data.verdictDataKey,digest):'');
        if(data.claimTxHash){
          const button=document.createElement('button');
          button.dataset.receipt=tx;
          button.textContent='Verify via MCP';
          button.onclick=async()=>{
            button.disabled=true;
            button.textContent='Verifying…';
            try{
              const report=await callTool(verifyTool,{txHash:tx,deliverableText:payload});
              if(!report.verification?.verified)throw new Error('Receipt mismatch');
              button.textContent='MCP verified ✓';
              manualMessage('Deliverable verified on-chain · '+short(digest),'good');
            }catch(e){button.textContent='Verify via MCP';manualMessage(errorText(e),'bad');}
            finally{button.disabled=false;}
          };
          card.append(document.createElement('br'),button);
        }
        $('settled').append(card);
        manualMessage(title+(openParts.length?' · Next balance available.':' · Session settled.'),'good');
      }
    }catch(e){manualMessage(errorText(e),'bad');toast(errorText(e));}
    finally{target.innerHTML=old;manualBusy=false;syncManual();}
  }
  ['provision','lock','claim','reclaim','arbitrate'].forEach(id=>$(id).onclick=()=>manual(id));
  $('mode').onchange=$('amount').oninput=allocation;
  $('share').oninput=$('tranche').onchange=splitValue;
  $('arb').onchange=syncManual;
  $('reset').onclick=()=>{
    if(openParts.length&&!confirm('Discard signing keys? You will lose access to unsettled Testnet balances.'))return;
    agents=lock=null;openParts=[];
    ['accounts','locked','settled','manualStatus'].forEach(id=>$(id).replaceChildren());
    ['amount','task','delivery','share'].forEach(id=>$(id).value=$(id).defaultValue);
    $('mode').value='single';$('ttl').value='3600';$('arb').checked=false;
    refreshParts();allocation();syncManual();showState('CREATED');
  };
  syncManual();

  const modes=['Transaction Hash','Account (G...)','Claimable Balance ID','Lifecycle Audit (Create + Settle)'];
  const presets=[
    ['Verified Claim Tx',0,happy.claimTxHash,'',happy.canonicalDeliverable],
    ['Atomic 2-Milestone Lock',0,multi.createTxHash],
    ['Arbiter Verdict Tx',0,arb.arbitrationTxHash],
    ['Expiry Refund Tx',0,refund.reclaimTxHash],
    ['Worker Account',1,happy.workerPublicKey],
    ['Full Happy Lifecycle Audit',3,happy.createTxHash,happy.claimTxHash,happy.canonicalDeliverable,happy.taskHashSha256]
  ];
  let mode=0,inspection=0;
  function inspectMode(index){
    mode=index; inspection++;
    selectTab('inspectModes',mode);
    selectTab('inspectPresets',-1);
    $('keyLabel').textContent=mode===3?'Creation transaction hash':modes[mode];
    $('settlementLabel').hidden=mode!==3;
    $('checks').hidden=mode===1||mode===2;
    ['key','settlement','payload','expected'].forEach(id=>$(id).value='');
    $('inspectSummary').replaceChildren();
    $('inspectOutput').textContent='';
    flags('inspectStatus','Ready');
  }
  function inspectPreset(index,key,settlement='',payload='',expected=''){
    inspectMode(index);
    $('key').value=key||'';
    $('settlement').value=settlement;
    $('payload').value=payload;
    $('expected').value=expected;
    inspectLive();
  }
  function loadPreset(i){
    const [, ...args]=presets[i];
    inspectPreset(...args);
    selectTab('inspectPresets',i);
  }
  tabs('inspectModes',modes,i=>{
    inspectMode(i);
    $('key').value=[happy.claimTxHash,happy.workerPublicKey,happy.claimableBalanceId,happy.createTxHash][i]||'';
    if(i===3)$('settlement').value=happy.claimTxHash||'';
  });
  tabs('inspectPresets',presets.map(p=>p[0]),loadPreset);
  async function inspectLive(){
    const version=++inspection;
    const key=$('key').value.trim(),deliverable=$('payload').value,expectedTaskHash=$('expected').value.trim();
    const url=mode===3?auditUrl(key,$('settlement').value.trim(),deliverable,expectedTaskHash):
      query('/api/inspect',mode===0?{tx:key,deliverable,expectedTaskHash}:mode===1?{account:key}:{balanceId:key});
    $('inspectSummary').replaceChildren();
    $('inspectOutput').textContent='Reading Horizon…';
    flags('inspectStatus','Inspecting…','cyan');
    try{
      if(!key)throw new Error('Enter '+$('keyLabel').textContent+'.');
      const {data,status,ms}=await request(url);
      if(inspection!==version)return;
      const c=data.cryptographicChecks;
      const match=data.verification?.verified??c?.deliverableVerified;
      const mismatch=match===false||data.successful===false||c?.createTxConfirmed===false||c?.settlementTxConfirmed===false||
        (c && expectedTaskHash && c.taskCommitmentHash!==expectedTaskHash.toLowerCase());
      flags('inspectStatus',mismatch?'VERIFICATION FAILED':match===true?'VERIFIED MATCH ON-CHAIN':'HTTP '+status+' · '+ms+' ms',mismatch?'bad':match===true?'good':'cyan');
      const v=data.verification;
      const summary=c?cSummary(data):data.txHash?ledger(data.ledger)+' · '+(data.successful?'Confirmed':'Failed')+
        (v?.mode==='deliverable_receipt'?' · Memo.hash '+(v.matchedMemoHash?'✓':'✗')+' · ManageData '+(v.matchedManageDataReceipt?'✓':'✗'):''):data.status||ledger(data.inspectedAtLedger);
      $('inspectSummary').innerHTML='<div class="spread"><span class="hash">'+esc(summary)+'</span>'+(data.txHash?expert(data.txHash):'')+'</div>';
      $('inspectOutput').textContent=pretty(data);
    }catch(e){
      if(inspection!==version)return;
      flags('inspectStatus','Inspection unavailable','bad');
      $('inspectOutput').textContent=errorText(e);
    }
  }
  function cSummary(data){return data.stateMachinePath.join(' → ');}
  $('inspect').onclick=inspectLive;
  ['key','settlement','payload','expected'].forEach(id=>$(id).oninput=()=>{
    inspection++;selectTab('inspectPresets',-1);flags('inspectStatus','Ready');
    $('inspectSummary').replaceChildren();$('inspectOutput').textContent='';
  });

  const offers={destination:happy.workerPublicKey,amountXlm:'25'};
  const requests=[
    rpc('tools/list'),
    rpc(verifyTool,{txHash:happy.claimTxHash,deliverableText:happy.canonicalDeliverable}),
    rpc(auditTool,{createTxHash:happy.createTxHash,settlementTxHash:happy.claimTxHash,deliverableText:happy.canonicalDeliverable,expectedTaskHash:happy.taskHashSha256}),
    rpc('stellar_x402_challenge',{...offers,taskSpecText:'Research dataset'}),
    rpc('stellar_inspect_account',{account:happy.workerPublicKey}),
    rpc('stellar_inspect_escrow_balance',{balanceId:happy.claimableBalanceId}),
    rpc('stellar_build_sep7_escrow_uri',{...offers,taskHashSha256:happy.taskHashSha256})
  ];
  let rpcVersion=0;
  function loadRpc(i){
    rpcVersion++;
    selectTab('mcpPresets',i);
    $('rpcRequest').value=pretty(requests[i]);
    $('rpcResponse').textContent='Ready to send.';
    flags('rpcStatus','Ready');
  }
  tabs('mcpPresets',requests.map(r=>r.params?.name||r.method),loadRpc);
  $('rpcRequest').oninput=()=>{rpcVersion++;selectTab('mcpPresets',-1);flags('rpcStatus','Edited');$('rpcResponse').textContent='';};
  async function sendRpc(){
    const version=++rpcVersion;
    flags('rpcStatus','Sending…','cyan');
    $('rpcResponse').textContent='Waiting for /mcp…';
    try{
      const {data,status,ms}=await request('/mcp',JSON.parse($('rpcRequest').value),{},true);
      if(version!==rpcVersion)return;
      const failed=status>=400||data?.error||data?.result?.isError;
      flags('rpcStatus','HTTP '+status+' · '+ms+' ms'+(failed?' · Error':''),failed?'bad':'good');
      $('rpcResponse').textContent=data?pretty(data):'Accepted · No response body';
    }catch(e){
      if(version!==rpcVersion)return;
      flags('rpcStatus','Request failed','bad');
      $('rpcResponse').textContent=errorText(e);
    }
  }
  $('send').onclick=sendRpc;
  const endpoint=BOOTSTRAP.baseUrl+'/mcp';
  const configText=[
    pretty({mcpServers:{'orbit-escrow-stellar':{command:'npx',args:['-y','mcp-remote',endpoint,...(endpoint.startsWith('http:')?['--allow-http']:[])]}}}),
    pretty({mcpServers:{'orbit-escrow-stellar':{url:endpoint}}}),
    "curl -X POST '"+endpoint+"' -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' --data '"+JSON.stringify(requests[0])+"'"
  ];
  function configure(i){
    selectTab('configTabs',i);
    $('configText').textContent=configText[i];
  }
  tabs('configTabs',['Claude Desktop','Cursor','cURL'],configure);
  $('copyConfig').onclick=()=>copy($('configText').textContent,$('copyConfig'));
  configure(0);
  network();
  loadPreset(0);
  loadRpc(1);
  sendRpc();
})();
`;
