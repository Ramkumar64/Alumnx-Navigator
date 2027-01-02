const baseUrl = (process.env.BASE_URL ?? "https://alumnx-navigator.vercel.app").replace(/\/$/, "");
const checks = [
  { name: "health", path: "/api/health", expected: 200 },
  { name: "login page", path: "/login", expected: 200 },
  { name: "assistant rejects anonymous access", path: "/api/assistant", method: "POST", body: { message: "smoke test" }, expected: 401 },
  { name: "resume upload rejects anonymous access", path: "/api/resumes", method: "POST", expected: 401 },
  { name: "job search rejects anonymous access", path: "/api/jobs/search", method: "POST", body: { keyword: "software engineer" }, expected: 401 },
  { name: "conversation history rejects anonymous access", path: "/api/conversations", expected: 401 },
];

let failed = 0;
for (const check of checks) {
  const headers = check.body ? { "content-type": "application/json" } : undefined;
  let response;
  try {
    response = await fetch(new URL(check.path, baseUrl), {
      method: check.method ?? "GET",
      headers,
      body: check.body ? JSON.stringify(check.body) : undefined,
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    failed++;
    console.error(`FAIL ${check.name}: ${error instanceof Error ? error.message : "request failed"}`);
    continue;
  }
  const passed = response.status === check.expected;
  console.log(`${passed ? "PASS" : "FAIL"} ${check.name}: HTTP ${response.status} (expected ${check.expected})`);
  if (!passed) failed++;
}
if (failed) {
  console.error(`Production smoke checks failed: ${failed}/${checks.length}`);
  process.exitCode = 1;
} else {
  console.log(`Production smoke checks passed: ${checks.length}/${checks.length}`);
}
