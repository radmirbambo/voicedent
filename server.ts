import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import type { z } from "zod";
import manifest from "./voiceos.integration.json";
import { changedTeeth, chartPayload } from "./src/card";
import type { ChartPayload } from "./src/card";
import { inputs } from "./src/inputs";
import { ChartError, currentChart, markTeeth, startPatient, undoLast } from "./src/state";

const server = new McpServer({ name: manifest.id, version: manifest.version });

function register<Name extends keyof typeof inputs>(
  name: Name,
  handler: (args: z.infer<(typeof inputs)[Name]>) => ChartPayload,
) {
  const { title, description } = manifest.tools.find((tool) => tool.name === name)!;
  server.registerTool(name, { title, description, inputSchema: inputs[name] }, (args) => {
    try {
      return { content: [{ type: "text", text: JSON.stringify(handler(args)) }] };
    } catch (error) {
      if (!(error instanceof ChartError)) throw error;
      return { isError: true, content: [{ type: "text", text: JSON.stringify({ error: error.message }) }] };
    }
  });
}

register("start_patient", ({ patient_name }) =>
  chartPayload(startPatient(patient_name), "Новый пациент", { detail: ["Осмотр", "Формула очищена"] }));

register("mark_teeth", ({ findings }) => {
  const state = markTeeth(findings);
  return chartPayload(state, "Находки записаны", {
    detail: ["Изменены зубы", changedTeeth(state.highlight)], tool: "mark_teeth",
  });
});

register("show_chart", () => chartPayload(currentChart(), "Зубная формула"));

register("treatment_plan", () =>
  chartPayload(currentChart(), "План лечения", { includePlan: true, tool: "treatment_plan" }));

register("undo_last", () =>
  chartPayload(undoLast(), "Изменение отменено", { detail: ["Формула", "Восстановлена предыдущая запись"] }));

await server.connect(new StdioServerTransport());
