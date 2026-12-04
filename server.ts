import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import type { z } from "zod";
import manifest from "./voiceos.integration.json";
import { chartPayload, planPayload } from "./src/card";
import type { ChartPayload } from "./src/card";
import { inputs } from "./src/inputs";
import { ChartError, getChart, markTooth, startPatient, undoLast } from "./src/state";

const server = new McpServer({ name: manifest.id, version: manifest.version });

function register<Name extends keyof typeof inputs>(
  name: Name,
  handler: (args: z.infer<(typeof inputs)[Name]>) => ChartPayload,
) {
  const { title, description } = manifest.tools.find((tool) => tool.name === name)!;
  server.registerTool(name, { title, description, inputSchema: inputs[name] }, (args) => {
    try {
      return { content: [{ type: "text", text: JSON.stringify(handler(args as never)) }] };
    } catch (error) {
      if (!(error instanceof ChartError)) throw error;
      return { isError: true, content: [{ type: "text", text: JSON.stringify({ error: error.message }) }] };
    }
  });
}

register("start_patient", ({ name }) => chartPayload(startPatient(name), "Новый пациент"));
register("mark_tooth", ({ teeth }) => chartPayload(markTooth(teeth), "Записано"));
register("get_chart", () => chartPayload(getChart(), "Зубная формула"));
register("undo_last", () => chartPayload(undoLast(), "Отменено"));
register("finish_visit", () => planPayload(getChart()));

await server.connect(new StdioServerTransport());
