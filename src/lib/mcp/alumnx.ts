import "server-only";

const endpoint = process.env.ALUMNX_JOBS_MCP_URL;
const token = process.env.ALUMNX_JOBS_MCP_TOKEN;

type McpTool = { name: string; description?: string; inputSchema?: { type?: string; properties?: Record<string, unknown>; required?: string[] } };

async function rpc(method: string, params: Record<string, unknown> = {}) {
  if (!endpoint || !token) throw new Error("Alumnx Jobs MCP is not configured.");
  const requestBody = JSON.stringify({ jsonrpc: "2.0", id: crypto.randomUUID(), method, params });
  let response: Response | undefined;
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          authorization: `Bearer ${token}`,
        },
        body: requestBody,
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
      if (response.ok || response.status < 500 || attempt === 1) break;
    } catch (error) {
      lastError = error;
      if (attempt === 1) throw new Error("Alumnx MCP request timed out or could not connect.");
    }
  }
  if (!response) throw new Error(lastError instanceof Error ? lastError.message : "Alumnx MCP request failed.");
  if (!response.ok) throw new Error(`Alumnx MCP returned HTTP ${response.status}.`);
  const text = await response.text();
  const payload = text.split("\n").filter(line => line.startsWith("data:")).map(line => line.slice(5).trim()).pop() ?? text;
  const result = JSON.parse(payload) as { result?: unknown; error?: { message?: string } };
  if (result.error) throw new Error(result.error.message ?? "Alumnx MCP request failed.");
  return result.result as Record<string, unknown>;
}

export async function listAlumnxTools(): Promise<McpTool[]> {
  const result = await rpc("tools/list");
  return Array.isArray(result.tools) ? result.tools as McpTool[] : [];
}

export async function searchAlumnxJobsByKeyword(keyword: string) {
  const tools = await listAlumnxTools();
  const tool = tools.find(item => item.name === "search_jobs_by_keyword");
  if (!tool) throw new Error("Approved MCP tool search_jobs_by_keyword is not available.");
  const properties = tool.inputSchema?.properties ?? {};
  const required = tool.inputSchema?.required ?? [];
  const candidates = ["keyword", "query", "search_term", "searchTerm", "job_title"];
  const key = candidates.find(candidate => candidate in properties) ?? required.find(candidate => candidate in properties);
  if (!key) throw new Error("The MCP keyword-search input schema needs manual mapping before it can be called.");
  const result = await rpc("tools/call", { name: tool.name, arguments: { [key]: keyword } });
  return result;
}
