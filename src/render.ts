import { JAWS, STATUS_INFO } from "./domain";
import type { ChartSnapshot, PlanGroup, ToothStatus } from "./domain";

export const CHART_HEIGHT = 236;

export function planHeight(plan: PlanGroup[]): number {
  const rows = plan.reduce((sum, group) => sum + group.items.length, 0);
  return Math.min(420, Math.max(180, 132 + plan.length * 30 + rows * 34));
}

function esc(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500&display=swap">`;

const BASE_CSS = `
@property --va { syntax:"<angle>"; inherits:false; initial-value:0deg; }
:root { color-scheme:dark; }
* { box-sizing:border-box; margin:0; }
html,body { background:#000; }
body { padding:0; color:#f5f5f7; font:13px/1.35 Geist,-apple-system,"SF Pro Text",system-ui,sans-serif; font-variant-numeric:tabular-nums; -webkit-font-smoothing:antialiased; }
.card {
  padding:14px 16px 14px; border-radius:22px;
  background:linear-gradient(180deg,#111113,#0b0b0c);
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.08), inset 0 1px 0 rgba(255,255,255,.05);
}
.mono { font-family:"Geist Mono",ui-monospace,"SF Mono",Menlo,monospace; font-size:10px; font-weight:500; letter-spacing:.04em; text-transform:uppercase; color:rgba(245,245,247,.36); }
.title {
  font-size:20px; line-height:1.15; font-weight:600; letter-spacing:-.04em;
  background:linear-gradient(0deg,#fff 8%,#555558 94%); -webkit-background-clip:text; background-clip:text; color:transparent;
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}
.head { display:flex; align-items:flex-end; justify-content:space-between; gap:12px; }
.head > div { min-width:0; }
.in { opacity:0; filter:blur(14px); transform:translateY(10px); animation:in .8s cubic-bezier(.2,.75,.2,1) forwards; }
@keyframes in { to { opacity:1; filter:blur(0); transform:none; } }
@keyframes spin { to { --va:360deg; } }
.dot { width:8px; height:8px; border-radius:50%; flex:none; background:var(--c); box-shadow:0 0 10px var(--c); }
[data-s="extraction"] { --c:#ff453a; }
[data-s="pulpitis"] { --c:#ff6482; }
[data-s="caries"] { --c:#ff9f0a; }
[data-s="filling"] { --c:#0a84ff; }
[data-s="crown"] { --c:#bf5af2; }
[data-s="missing"] { --c:#3a3a3c; }
[data-s="healthy"] { --c:rgba(255,255,255,.12); }
[data-s="missing"],[data-s="healthy"] { --glow:none; }
@media (prefers-reduced-motion:reduce) { .in { animation-duration:.01s; } .ring { animation:none !important; } }
`;

const RESIZE = `<script>
const post = () => parent.postMessage({ type: "voiceos:resize", height: Math.ceil(document.documentElement.scrollHeight) }, "*");
addEventListener("load", post); setTimeout(post, 900);
</script>`;

function page(title: string, css: string, body: string): string {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>${FONTS}<style>${BASE_CSS}${css}</style></head><body>${body}${RESIZE}</body></html>`;
}

const CHART_CSS = `
.jaws { margin-top:14px; display:grid; gap:10px; }
.row { display:grid; grid-template-columns:repeat(8,1fr) 1px repeat(8,1fr); gap:3px; align-items:end; }
.mid { align-self:stretch; background:rgba(255,255,255,.08); }
.t { display:grid; justify-items:center; gap:4px; min-width:0; }
.row.lower .t { grid-auto-flow:row; }
.shape { position:relative; width:100%; max-width:18px; height:22px; border-radius:6px; background:var(--c); box-shadow:0 0 10px var(--c); }
[data-s="healthy"] .shape { box-shadow:inset 0 0 0 1px rgba(255,255,255,.06); }
[data-s="missing"] .shape { background:transparent; box-shadow:inset 0 0 0 1px rgba(255,255,255,.14); }
.n { font-family:"Geist Mono",ui-monospace,"SF Mono",Menlo,monospace; font-size:10px; letter-spacing:.04em; color:rgba(245,245,247,.36); }
.t:not([data-s="healthy"]) .n { color:rgba(245,245,247,.6); }
.changed .n { color:#f5f5f7; font-weight:500; }
.ring {
  position:absolute; inset:-3px; border-radius:8px;
  background:conic-gradient(from var(--va), #fff, #8a8a90 18%, #2a2a2e 32%, #ffb84d 44%, #f4f4f6 56%, #6b6b70 72%, #1c1c1f 86%, #fff);
  animation:spin 6s linear infinite;
}
.shape.last { background:transparent; box-shadow:0 0 14px rgba(255,184,77,.35); }
.core { position:absolute; inset:0; border-radius:6px; background:var(--c); box-shadow:0 0 0 1.5px #0b0b0c; }
[data-s="healthy"] .core { background:#2a2a2e; }
.last-chip { display:flex; align-items:center; gap:7px; flex:none; padding:5px 10px; border-radius:999px; box-shadow:inset 0 0 0 1px rgba(255,255,255,.1); font-size:12px; font-weight:500; white-space:nowrap; }
.last-chip b { font-family:"Geist Mono",ui-monospace,"SF Mono",Menlo,monospace; font-weight:500; }
.legend { margin-top:12px; display:flex; flex-wrap:wrap; gap:6px 12px; }
.legend span { display:flex; align-items:center; gap:6px; }
.legend .dot { width:6px; height:6px; box-shadow:none; }
.empty { margin-top:12px; color:rgba(245,245,247,.6); font-size:12px; }
`;

function toothHtml(tooth: string, chart: ChartSnapshot, last: string | undefined): string {
  const status: ToothStatus = chart.teeth[tooth] ?? "healthy";
  const changed = chart.last_changed.includes(tooth);
  const isLast = tooth === last;
  const label = `${tooth}, ${STATUS_INFO[status].label}`;
  const shape = `<span class="shape${isLast ? " last" : ""}">${isLast ? '<span class="ring"></span><span class="core"></span>' : ""}</span>`;
  const number = `<span class="n">${tooth}</span>`;
  return `<div class="t${changed ? " changed" : ""}" data-tooth="${tooth}" data-s="${status}" title="${esc(label)}" aria-label="${esc(label)}">${shape}${number}</div>`;
}

function rowHtml(teeth: readonly number[], chart: ChartSnapshot, last: string | undefined, cls: string): string {
  const cells = teeth.map((tooth) => toothHtml(String(tooth), chart, last));
  return `<div class="row ${cls}">${cells.slice(0, 8).join("")}<span class="mid"></span>${cells.slice(8).join("")}</div>`;
}

export function renderChartHtml(chart: ChartSnapshot): string {
  const last = chart.last_changed.at(-1);
  const lastStatus: ToothStatus | undefined = last ? chart.teeth[last] ?? "healthy" : undefined;
  const chip = last && lastStatus
    ? `<div class="last-chip in" data-s="${lastStatus}"><span class="dot"></span><b>${last}</b>${esc(STATUS_INFO[lastStatus].label)}</div>`
    : "";
  const present = [...new Set(Object.values(chart.teeth))];
  const legend = present.length
    ? `<div class="legend mono in" style="animation-delay:.3s">${present.map((status) =>
      `<span data-s="${status}"><i class="dot"></i>${esc(STATUS_INFO[status].label)}</span>`).join("")}</div>`
    : `<p class="empty in" style="animation-delay:.3s">Продиктуйте находки: «тридцать шестой, кариес»</p>`;

  return page("VoiceDent · схема зубов", CHART_CSS, `<main class="card">
  <div class="head in"><div><p class="mono">Пациент</p><h1 class="title">${esc(chart.patient || "Приём не начат")}</h1></div>${chip}</div>
  <div class="jaws in" style="animation-delay:.15s">${rowHtml(JAWS.upper, chart, last, "upper")}${rowHtml(JAWS.lower, chart, last, "lower")}</div>
  ${legend}
</main>`);
}

const PLAN_CSS = `
.group { margin-top:14px; }
.group h2 { margin-bottom:6px; }
.group[data-u="urgent"] h2 { color:#ff453a; }
.group[data-u="planned"] h2 { color:#ff9f0a; }
.group[data-u="watch"] h2 { color:rgba(245,245,247,.36); }
.item { display:flex; align-items:center; gap:10px; padding:7px 0; border-top:1px solid rgba(255,255,255,.06); }
.item:first-of-type { border-top:0; }
.tooth { font-family:"Geist Mono",ui-monospace,"SF Mono",Menlo,monospace; font-size:13px; font-weight:500; width:22px; }
.what { min-width:0; flex:1; display:flex; align-items:baseline; gap:8px; }
.what b { font-weight:500; white-space:nowrap; }
.what span { color:rgba(245,245,247,.6); font-size:12px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.saved { margin-top:14px; display:inline-flex; align-items:center; gap:6px; padding:5px 11px; border-radius:999px; background:rgba(50,215,75,.12); color:#32d74b; font-size:12px; font-weight:500; }
.none { margin-top:14px; color:rgba(245,245,247,.6); }
`;

export function renderPlanHtml(chart: ChartSnapshot, plan: PlanGroup[]): string {
  let index = 0;
  const delay = () => `style="animation-delay:${(0.15 * ++index).toFixed(2)}s"`;
  const groups = plan.map((group) => `<section class="group" data-u="${group.urgency}">
    <h2 class="mono in" ${delay()}>${esc(group.label)}</h2>
    ${group.items.map((item) => `<div class="item in" ${delay()} data-s="${item.status}"><span class="dot"></span><span class="tooth">${item.tooth}</span><div class="what"><b>${esc(item.label)}</b><span>${esc(item.note ? `${item.procedure} · ${item.note}` : item.procedure)}</span></div></div>`).join("")}
  </section>`).join("");
  const body = plan.length ? groups : `<p class="none in" ${delay()}>Находок нет, лечение не требуется</p>`;

  return page("VoiceDent · план лечения", PLAN_CSS, `<main class="card">
  <div class="head in"><div><p class="mono">План лечения</p><h1 class="title">${esc(chart.patient || "Без имени")}</h1></div></div>
  ${body}
  <div class="saved in" ${delay()}>✓ Сохранено в карту</div>
</main>`);
}
