import manifest from "../voiceos.integration.json";
import { buildPlan, JAWS, STATUS_LABELS } from "./domain";
import type { ChartState, ToothNumber, ToothStatus, TreatmentPlan } from "./domain";

export interface RenderOptions {
  highlight?: readonly number[];
  includePlan?: boolean;
  plan?: TreatmentPlan;
}

export const CHART_HEIGHT = 258;
export const PLAN_HEIGHT = 396;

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
    <svg viewBox="0 0 22 28" aria-hidden="true">
      <path class="vdf-enamel" d="M11 4C8.5 4 7.6 2 4.7 3.2 1.5 4.3 1.8 9.5 3.6 13.9c1.9 4.4 1.5 10 4 10.1 2.4 0 1.4-7.5 3.4-7.5s1 7.5 3.4 7.5c2.5-.1 2.1-5.7 4-10.1 1.8-4.4 2.1-9.6-1.1-10.7C14.4 2 13.5 4 11 4Z"/>${status === "missing" ? '<path class="vdf-cross" d="m3 22 16-17"/>' : ""}
    </svg>
    <span class="vdf-number">${tooth}</span>${changed ? '<span class="vdf-new">новое</span>' : ""}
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

const dark = `
  color-scheme: dark;
  --vdf-bg:#14242a; --vdf-panel:#1c3037; --vdf-text:#edf5f5;
  --vdf-muted:#afc4c7; --vdf-line:#3b535a; --vdf-accent:#7ee0d1; --vdf-accent-bg:#20443f;
  --vdf-healthy:#a3b9bd; --vdf-caries:#f4bd6f; --vdf-filling:#85c1fa; --vdf-crown:#c3a9f6;
  --vdf-root:#f3a5bb; --vdf-missing:#a7b3b7; --vdf-implant:#75d6ba; --vdf-extraction:#ff9e90;
`;

const css = `
body { margin:0; }
.vdf-card {
  color-scheme: light;
  --vdf-bg:#fff; --vdf-panel:#f2f7f7; --vdf-text:#172e35;
  --vdf-muted:#4f666b; --vdf-line:#cbdcde; --vdf-accent:#006458; --vdf-accent-bg:#ddf0eb;
  --vdf-healthy:#617c81; --vdf-caries:#a65005; --vdf-filling:#235f9f; --vdf-crown:#6f4a9e;
  --vdf-root:#9d365e; --vdf-missing:#646e77; --vdf-implant:#17775b; --vdf-extraction:#a33127;
  box-sizing:border-box; width:100%; min-width:0; margin:0; padding:10px; max-height:300px; overflow:auto;
  border:1px solid var(--vdf-line); border-radius:var(--k-radius, 14px); background:var(--vdf-bg);
  color:var(--vdf-text); font:14px/1.25 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
  text-align:left; font-variant-numeric:tabular-nums; overflow-wrap:anywhere;
}
.vdf-card[data-vdf-theme="dark"] {${dark}}
.vdf-card *, .vdf-card *::before { box-sizing:border-box; }
.vdf-card h2,.vdf-card h3,.vdf-card p { margin:0; color:inherit; }
.vdf-card h2 { font-size:18px; line-height:1.15; font-weight:750; }
.vdf-card h3 { font-size:14px; font-weight:700; }
.vdf-card .vdf-meta { display:flex; align-items:center; justify-content:space-between; gap:6px; margin-top:4px; }
.vdf-card .vdf-meta p { min-width:0; display:flex; align-items:baseline; gap:6px; }
.vdf-card .vdf-meta strong { display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.vdf-card .vdf-date { font-size:11px; color:var(--vdf-muted); white-space:nowrap; }
.vdf-card .vdf-count { padding:2px 6px; border-radius:6px; background:var(--vdf-accent-bg); color:var(--vdf-accent); font-weight:700; white-space:nowrap; }
.vdf-card .vdf-chart { margin-top:7px; padding:4px 5px 3px; border:1px solid var(--vdf-line); border-radius:10px; background:var(--vdf-panel); }
.vdf-card .vdf-jaw h3 { padding-left:4px; font-size:12px; color:var(--vdf-muted); }
.vdf-card .vdf-jaw + .vdf-jaw { margin-top:3px; padding-top:3px; border-top:1px solid var(--vdf-line); }
.vdf-card .vdf-quadrants { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; margin-top:1px; }
.vdf-card .vdf-quadrants ol { list-style:none; margin:0; padding:0; display:grid; grid-template-columns:repeat(8,minmax(0,1fr)); }
.vdf-card .vdf-quadrants ol + ol { position:relative; }
.vdf-card .vdf-quadrants ol + ol::before { content:""; position:absolute; inset:0 auto 0 -3px; border-left:1px solid var(--vdf-line); }
.vdf-card [data-tooth] { min-width:0; display:grid; grid-template-columns:minmax(0,1fr); grid-template-rows:24px 16px 8px; justify-items:center; align-items:center; }
.vdf-card [data-tooth] svg { width:100%; max-width:21px; height:24px; display:block; border:1px solid transparent; border-radius:5px; }
.vdf-card .vdf-enamel { stroke:var(--vdf-status); stroke-width:1.6; fill:var(--vdf-status); stroke-linejoin:round; }
.vdf-card [data-status="healthy"] .vdf-enamel { fill:var(--vdf-bg); }
.vdf-card [data-status="missing"] .vdf-enamel { stroke-dasharray:2 2; }
.vdf-card .vdf-cross { stroke:var(--vdf-bg); stroke-width:2; }
.vdf-card .vdf-number { font-size:11px; font-weight:700; }
.vdf-card [data-new="true"] .vdf-number { font-size:15px; font-weight:800; }
.vdf-card [data-new="true"] svg { border-color:var(--vdf-accent); background:var(--vdf-accent-bg); }
@media (prefers-reduced-motion: no-preference) {
  .vdf-card [data-new="true"] svg { animation:vdf-pulse 900ms ease-in-out 3; }
}
@keyframes vdf-pulse {
  0%,100% { transform:scale(1); box-shadow:0 0 0 0 transparent; }
  50% { transform:scale(1.06); box-shadow:0 0 0 2px var(--vdf-accent-bg); }
}
.vdf-card .vdf-new { font-size:7px; font-weight:750; line-height:1; white-space:nowrap; color:var(--vdf-accent); }
.vdf-card [data-status="healthy"] { --vdf-status:var(--vdf-healthy); }
.vdf-card [data-status="caries"] { --vdf-status:var(--vdf-caries); }
.vdf-card [data-status="filling"] { --vdf-status:var(--vdf-filling); }
.vdf-card [data-status="crown"] { --vdf-status:var(--vdf-crown); }
.vdf-card [data-status="root_canal"] { --vdf-status:var(--vdf-root); }
.vdf-card [data-status="missing"] { --vdf-status:var(--vdf-missing); }
.vdf-card [data-status="implant"] { --vdf-status:var(--vdf-implant); }
.vdf-card [data-status="extraction_needed"] { --vdf-status:var(--vdf-extraction); }
.vdf-card .vdf-legend { list-style:none; display:flex; flex-wrap:wrap; gap:2px 8px; padding:0; margin:6px 0 0; color:var(--vdf-muted); font-size:12px; }
.vdf-card .vdf-legend li { display:flex; align-items:center; gap:5px; }
.vdf-card .vdf-legend li::before { content:""; width:9px; height:9px; border:1px solid var(--vdf-status); background:var(--vdf-status); border-radius:3px; }
.vdf-card .vdf-legend [data-status="healthy"]::before { background:var(--vdf-bg); }
.vdf-card .vdf-legend [data-status="missing"]::before { border-style:dashed; }
.vdf-card[data-plan] { max-height:420px; display:flex; flex-direction:column; }
.vdf-card > :not(.vdf-plan) { flex-shrink:0; }
.vdf-card .vdf-plan {
  display:flex; flex-direction:column; min-height:82px;
  margin-top:7px; padding-top:5px; border-top:1px solid var(--vdf-line);
}
.vdf-card .vdf-plan-heading,.vdf-card .vdf-total {
  display:flex; flex-wrap:wrap; justify-content:space-between; align-items:baseline; gap:0 6px;
}
.vdf-card .vdf-note { font-size:11px; color:var(--vdf-muted); }
.vdf-card .vdf-plan-rows { overflow:auto; min-height:38px; }
.vdf-card table { width:100%; border-collapse:separate; border-spacing:0; text-align:left; font:inherit; font-size:13px; color:inherit; }
.vdf-card th,.vdf-card td { padding:2px 5px; border-bottom:1px solid var(--vdf-line); }
.vdf-card thead th { position:sticky; top:0; background:var(--vdf-bg); color:var(--vdf-muted); font-size:12px; font-weight:600; }
.vdf-card th:first-child,.vdf-card td:first-child { padding-left:0; }
.vdf-card tr > :last-child { padding-right:0; }
.vdf-card .vdf-amount { white-space:nowrap; text-align:right; }
.vdf-card .vdf-total { padding-top:4px; font-weight:750; }
.vdf-card .vdf-total strong { font-size:16px; color:var(--vdf-accent); }
`;

export function renderChartHtml(
  state: ChartState,
  { highlight = [], includePlan = true, plan }: RenderOptions = {},
): string {
  const findings = Object.values(state.teeth).filter((status) => status !== "healthy").length;
  const changed = new Set(highlight);
  const date = new Date(state.date + "T00:00:00Z");
  const formattedDate = Number.isNaN(date.getTime()) ? state.date : dateFormat.format(date);
  const legend = Object.entries({ ...STATUS_LABELS, root_canal: "Эндодонтия", missing: "Нет зуба" })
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
    <header>
      <h2>${title}</h2>
      <div class="vdf-meta">
        <p><strong title="${escapeHtml(state.patient)}">${escapeHtml(state.patient || "Осмотр не начат")}</strong><time class="vdf-date" datetime="${escapeHtml(state.date)}">${escapeHtml(formattedDate)}</time></p>
        <span class="vdf-count">${findings} ${findingLabels[plural.select(findings)]}</span>
      </div>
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
    addEventListener("message", (event) => {
      if (event.source !== parent || event.data?.type !== "voiceos:init") return;
      card.dataset.vdfTheme = event.data.theme?.mode === "light" ? "light" : "dark";
    });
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
      <p class="vdf-note">Демонстрационная смета</p>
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
