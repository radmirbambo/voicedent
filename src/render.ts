import manifest from "../voiceos.integration.json";
import { buildPlan, JAWS, STATUS_LABELS } from "./domain";
import type { ChartState, ToothNumber, ToothStatus, TreatmentPlan } from "./domain";

export interface RenderOptions {
  highlight?: readonly number[];
  includePlan?: boolean;
  plan?: TreatmentPlan;
  tool?: "mark_teeth" | "treatment_plan";
}

export const CHART_HEIGHT = 280;
export const PLAN_HEIGHT = 420;

const rubles = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

export const formatRubles = (amount: number) => rubles.format(amount);

const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const plural = new Intl.PluralRules("ru-RU");
const findingLabels: Record<Intl.LDMLPluralRule, string> = {
  zero: "находок", one: "находка", two: "находки",
  few: "находки", many: "находок", other: "находок",
};

function escapeHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function toothHtml(tooth: ToothNumber, status: ToothStatus, changed: boolean): string {
  const label = `${tooth}, ${STATUS_LABELS[status]}${changed ? ", новое" : ""}`;
  return `<li data-tooth="${tooth}"${changed ? ' data-new="true"' : ""} data-status="${status}" aria-label="${label}" title="${label}">
    <span class="vdf-tooth-shape" aria-hidden="true"></span>
    <span class="vdf-number">${tooth}</span>
  </li>`;
}

function jawHtml(label: string, teeth: readonly ToothNumber[], state: ChartState, highlight: ReadonlySet<number>): string {
  const toothItems = teeth.map((tooth) => toothHtml(tooth, state.teeth[tooth] ?? "healthy", highlight.has(tooth)));
  return `<div class="vdf-jaw">
    <h3>${label}</h3>
    <div class="vdf-quadrants">
      <ol aria-label="Правая сторона">${toothItems.slice(0, 8).join("")}</ol>
      <ol aria-label="Левая сторона">${toothItems.slice(8).join("")}</ol>
    </div>
  </div>`;
}

const css = `
:root { color-scheme:light; }
body { margin:0; background:#fff; }
.vdf-card {
  --vdf-bg:#fff; --vdf-text:#1d1d1f; --vdf-muted:#6e6e73; --vdf-line:#e8e8ed;
  box-sizing:border-box; width:100%; min-width:0; padding:12px 16px; max-height:300px; overflow:auto;
  border:1px solid var(--vdf-line); border-radius:14px; background:var(--vdf-bg);
  color:var(--vdf-text); font:13px/1.3 -apple-system,"SF Pro Text",system-ui,sans-serif;
  text-align:left; font-variant-numeric:tabular-nums; overflow-wrap:anywhere;
}
.vdf-card *,.vdf-card *::before,.vdf-card *::after { box-sizing:border-box; }
.vdf-card :where(h2,h3,p) { margin:0; }
.vdf-card h2 { font-size:17px; line-height:1.2; font-weight:600; }
.vdf-card h3 { font-size:13px; font-weight:600; }
.vdf-header { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:4px 12px; }
.vdf-meta { min-width:0; display:flex; align-items:baseline; gap:8px; color:var(--vdf-muted); }
.vdf-meta strong { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-weight:600; color:var(--vdf-text); }
.vdf-date,.vdf-count { white-space:nowrap; }
.vdf-count { grid-area:1 / 2 / span 2; align-self:center; color:var(--vdf-muted); }
.vdf-count strong { font-size:28px; line-height:1; font-weight:400; color:var(--vdf-text); }
.vdf-tool { grid-column:1 / -1; color:var(--vdf-muted); font:11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace; }
.vdf-chart { margin-top:12px; padding-top:8px; border-top:1px solid var(--vdf-line); }
.vdf-jaw h3 { margin-bottom:4px; font-size:12px; font-weight:500; color:var(--vdf-muted); }
.vdf-jaw + .vdf-jaw { margin-top:4px; }
.vdf-quadrants { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
.vdf-quadrants ol { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(8,minmax(0,1fr)); }
.vdf-quadrants ol + ol { position:relative; }
.vdf-quadrants ol + ol::before { content:""; position:absolute; inset:0 auto 4px -4px; border-left:1px solid var(--vdf-line); }
[data-tooth] {
  display:grid; min-width:0; grid-template-rows:16px 12px 4px;
  justify-items:center; align-items:center; row-gap:2px;
}
.vdf-tooth-shape,.vdf-legend li::before {
  background:var(--vdf-status-fill, transparent);
  border:1px solid var(--vdf-status-border, var(--vdf-line));
}
.vdf-tooth-shape { width:min(14px, 85%); height:16px; border-radius:4px; }
.vdf-number { color:var(--vdf-muted); font-size:12px; line-height:1; white-space:nowrap; }
[data-new="true"] .vdf-number { color:var(--vdf-text); font-weight:600; }
[data-new="true"]::after { content:""; width:4px; height:4px; border-radius:50%; background:var(--vdf-text); }
[data-status="caries"] { --vdf-status-fill:#eac48b; --vdf-status-border:#cc9f61; }
[data-status="filling"] { --vdf-status-fill:#afc5d8; --vdf-status-border:#8aa6be; }
[data-status="crown"] { --vdf-status-fill:#cec4d8; --vdf-status-border:#aa9ab8; }
[data-status="root_canal"] { --vdf-status-fill:#d9a1a1; --vdf-status-border:#bc8386; }
[data-status="missing"] { --vdf-status-border:#a4a4ab; }
[data-status="implant"] { --vdf-status-fill:#a9c6b7; --vdf-status-border:#87aa9b; }
[data-status="extraction_needed"] { --vdf-status-border:#903d42; }
[data-status="missing"] .vdf-tooth-shape,.vdf-legend [data-status="missing"]::before { border-style:dashed; }
.vdf-legend { list-style:none; display:flex; flex-wrap:wrap; gap:4px 10px; padding:0; margin:8px 0 0; color:var(--vdf-muted); font-size:12px; }
.vdf-legend li { display:flex; align-items:center; gap:4px; white-space:nowrap; }
.vdf-legend li::before { content:""; width:8px; height:8px; border-radius:2px; }
.vdf-card[data-plan] { max-height:420px; display:flex; flex-direction:column; }
.vdf-card > :not(.vdf-plan) { flex-shrink:0; }
.vdf-plan { display:flex; flex-direction:column; min-height:84px; margin-top:8px; padding-top:8px; border-top:1px solid var(--vdf-line); }
.vdf-plan-heading,.vdf-total { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:baseline; gap:0 8px; }
.vdf-plan-heading h3 { font-size:14px; }
.vdf-note { font-size:11px; color:var(--vdf-muted); }
.vdf-plan-rows { overflow:auto; min-height:38px; margin-top:4px; }
.vdf-plan-rows:focus-visible { outline:1px solid var(--vdf-muted); outline-offset:-1px; }
.vdf-card table { width:100%; border-collapse:separate; border-spacing:0; text-align:left; font:inherit; }
.vdf-card th,.vdf-card td { padding:2px 4px; border-bottom:1px solid var(--vdf-line); }
.vdf-card thead th { position:sticky; top:0; background:var(--vdf-bg); color:var(--vdf-muted); font-size:12px; font-weight:500; }
.vdf-card th:first-child,.vdf-card td:first-child { padding-left:0; }
.vdf-card tr > :last-child { padding-right:0; }
.vdf-amount { white-space:nowrap; text-align:right; }
.vdf-total { padding-top:4px; color:var(--vdf-muted); }
.vdf-total strong { color:var(--vdf-text); font-size:17px; font-weight:600; }
`;

export function renderChartHtml(
  state: ChartState,
  { highlight = [], includePlan = true, plan, tool }: RenderOptions = {},
): string {
  const findings = Object.values(state.teeth).filter((status) => status !== "healthy").length;
  const changed = new Set(highlight);
  const toolDetail = tool === "mark_teeth"
    ? ` · ${changed.size} ${findingLabels[plural.select(changed.size)]}`
    : "";
  const date = new Date(state.date + "T00:00:00Z");
  const formattedDate = Number.isNaN(date.getTime()) ? state.date : dateFormat.format(date);
  const legend = Object.entries({ ...STATUS_LABELS, root_canal: "Пульпит / эндо", missing: "Нет зуба" })
    .map(([status, label]) => `<li data-status="${status}">${label}</li>`).join("");

  const title = escapeHtml(manifest.name);
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <style>${css}</style>
</head>
<body>
  <section class="vdf-card"${includePlan ? ' data-plan' : ''} aria-label="${title}">
    <header class="vdf-header">
      <h2>VoiceDent</h2>
      <p class="vdf-meta"><strong title="${escapeHtml(state.patient)}">${escapeHtml(state.patient || "Осмотр не начат")}</strong><time class="vdf-date" datetime="${escapeHtml(state.date)}">${escapeHtml(formattedDate)}</time></p>
      <span class="vdf-count"><strong>${findings}</strong> ${findingLabels[plural.select(findings)]}</span>
      ${tool ? `<p class="vdf-tool">${tool}${toolDetail}</p>` : ""}
    </header>
    <div class="vdf-chart">
      ${jawHtml("Верхняя челюсть", JAWS.upper, state, changed)}
      ${jawHtml("Нижняя челюсть", JAWS.lower, state, changed)}
    </div>
    <ul class="vdf-legend" aria-label="Состояния зубов">${legend}</ul>
    ${includePlan ? planHtml(plan ?? buildPlan(state.teeth)) : ""}
  </section>
  <script>
    const card = document.querySelector(".vdf-card");
    if (parent !== window) new ResizeObserver(() => {
      const height = Math.ceil(card.getBoundingClientRect().height);
      if (height >= 60) parent.postMessage({ type: "voiceos:resize", height }, "*");
    }).observe(card);
  </script>
</body>
</html>`;
}

function planHtml({ items, total }: TreatmentPlan): string {
  const rows = items.map(({ tooth, label, price }) => `<tr>
    <td>${tooth}</td><td>${label}</td><td class="vdf-amount">${formatRubles(price)}</td>
  </tr>`).join("");

  return `<section class="vdf-plan" aria-label="План лечения">
    <div class="vdf-plan-heading">
      <h3>План лечения</h3>
      <p class="vdf-note">Демо-цены</p>
    </div>
    <div class="vdf-plan-rows" tabindex="0" role="region" aria-label="Процедуры и стоимость">
      <table>
        <thead><tr><th scope="col">Зуб</th><th scope="col">Процедура</th><th scope="col" class="vdf-amount">Стоимость</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="3">Процедуры не добавлены</td></tr>'}</tbody>
      </table>
    </div>
    <p class="vdf-total">Итого <strong>${formatRubles(total)}</strong></p>
  </section>`;
}
