import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import manifest from "./voiceos.integration.json";

const [addNote, showBoard] = manifest.tools;
const noteField = addNote.inputSchema.properties!.text!;
const notes: string[] = [];
const boardHtml = await Bun.file(new URL("./board.html", import.meta.url)).text();

function cardResult(data: Record<string, unknown>, blocks: Record<string, unknown>[]) {
  return {
    content: [{
      type: "text" as const,
      text: JSON.stringify({ ...data, _voiceos_glance: { blocks } }),
    }],
  };
}

const server = new McpServer({ name: manifest.id, version: manifest.version });

server.registerTool(
  addNote.name,
  {
    title: addNote.title,
    description: addNote.description,
    inputSchema: z.strictObject({
      text: z.string().trim().min(noteField.minLength).max(noteField.maxLength)
        .describe(noteField.description),
    }),
  },
  ({ text }) => {
    notes.push(text);
    return cardResult({ added: text, total: notes.length }, [
      { type: "header", title: "Заметка добавлена" },
      { type: "keyValue", pairs: [["Заметка", text], ["Всего", String(notes.length)]] },
    ]);
  },
);

server.registerTool(
  showBoard.name,
  { title: showBoard.title, description: showBoard.description, inputSchema: z.strictObject({}) },
  () => {
    const data = { total: notes.length, notes: notes.slice(-6).reverse() };
    return cardResult(data, [
      { type: "widget", html: boardHtml, height: 180, data, label: "Доска заметок" },
    ]);
  },
);

await server.connect(new StdioServerTransport());
