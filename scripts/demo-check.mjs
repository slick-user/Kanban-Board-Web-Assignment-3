/**
 * Pre-demo check: runs every auth and authorisation path the video shows, against a running app.
 *
 *   bun run dev                                   (in one terminal)
 *   bun scripts/demo-check.mjs                    (in another; defaults to http://localhost:3000)
 *   bun scripts/demo-check.mjs https://kanban-board-web-assignment-3.vercel.app
 *
 * Needs the seeded test accounts (bun run db:seed). It creates ONE throwaway account
 * (demo-check-<time>@example.com); a later reseed removes it.
 */

const BASE = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
const ACCOUNTS = {
  admin: { email: "admin@test.com", password: "Admin@123" },
  user: { email: "user@test.com", password: "User@123" },
};

let passed = 0;
let failed = 0;
function check(name, ok, detail = "") {
  if (ok) passed++;
  else failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  →  ${detail}`}`);
}

/** A tiny client that keeps its own cookies, like one browser. */
function client() {
  const jar = new Map();
  return async function request(path, { method = "GET", body, redirect = "manual" } = {}) {
    const headers = { origin: BASE };
    if (body !== undefined) headers["content-type"] = "application/json";
    if (jar.size) headers.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
    const res = await fetch(BASE + path, { method, headers, redirect, body: body === undefined ? undefined : JSON.stringify(body) });
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [pair] = c.split(";");
      const i = pair.indexOf("=");
      const value = pair.slice(i + 1);
      if (value) jar.set(pair.slice(0, i), value);
      else jar.delete(pair.slice(0, i));
    }
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {}
    return { status: res.status, location: res.headers.get("location") || "", json, text };
  };
}

async function login(who) {
  const c = client();
  const r = await c("/api/auth/sign-in/email", { method: "POST", body: ACCOUNTS[who] });
  if (r.status !== 200) throw new Error(`Could not log in as ${ACCOUNTS[who].email} (status ${r.status}). Did you run bun run db:seed?`);
  return c;
}

// A redirect can come back as a 3xx Location header or, on streamed pages, inside the HTML
const loc = (r) => decodeURIComponent(r.location + " " + (r.status === 200 ? r.text.match(/\/login\?callbackUrl=[^"'& ]+|\/403|\/dashboard/g)?.join(" ") ?? "" : ""));
const isNotFoundPage = (r) => r.status === 404 || (r.status === 200 && /NEXT_HTTP_ERROR_FALLBACK;404|not[ -]found/i.test(r.text));

async function main() {
  console.log(`Checking ${BASE}\n`);

  // ---------------------------------------------------------------- registration
  console.log("== Registration");
  const anon = client();
  const email = `demo-check-${Date.now()}@example.com`;
  let r = await anon("/api/auth/sign-up/email", { method: "POST", body: { name: "Demo Check", email, password: "Check@1234" } });
  check("new account can register", r.status === 200, `${r.status} ${r.text.slice(0, 120)}`);

  r = await anon("/api/auth/sign-up/email", { method: "POST", body: { name: "Demo Check", email, password: "Check@1234" } });
  check("same email again → clear duplicate error (422)", r.status === 422 && r.json?.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL", `${r.status} ${r.text.slice(0, 120)}`);

  r = await anon("/api/auth/sign-up/email", { method: "POST", body: { name: "Demo Check", email: email.toUpperCase(), password: "Check@1234" } });
  check("same email in UPPER CASE → duplicate error", r.status === 422, `${r.status} ${r.text.slice(0, 120)}`);

  r = await anon("/api/auth/sign-up/email", { method: "POST", body: { name: "Demo Check", email: "existing-" + email, password: "short" } });
  check("password under 8 characters → rejected", r.status >= 400 && r.status < 500, `${r.status} ${r.text.slice(0, 120)}`);

  r = await anon("/api/auth/sign-up/email", { method: "POST", body: { name: "   ", email: "blank-" + email, password: "Check@1234" } });
  check("blank name → rejected", r.status === 400, `${r.status} ${r.text.slice(0, 120)}`);

  r = await anon("/api/auth/sign-up/email", { method: "POST", body: { name: "Demo Check", email: "not-an-email", password: "Check@1234" } });
  check("invalid email → rejected", r.status >= 400 && r.status < 500, `${r.status} ${r.text.slice(0, 120)}`);

  const sneaky = `role-check-${Date.now()}@example.com`;
  await anon("/api/auth/sign-up/email", { method: "POST", body: { name: "Sneaky", email: sneaky, password: "Check@1234", role: "ADMIN" } });
  const sneakyClient = client();
  await sneakyClient("/api/auth/sign-in/email", { method: "POST", body: { email: sneaky, password: "Check@1234" } });
  r = await sneakyClient("/api/auth/get-session");
  check("sign-up with role: ADMIN in the body still creates a USER", !r.json?.user || r.json.user.role !== "ADMIN", `role = ${r.json?.user?.role}`);

  // ---------------------------------------------------------------- login / logout
  console.log("\n== Login and logout");
  r = await client()("/api/auth/sign-in/email", { method: "POST", body: { email: ACCOUNTS.user.email, password: "WrongPass1" } });
  check("wrong password → 401", r.status === 401, `${r.status} ${r.text.slice(0, 120)}`);

  r = await client()("/api/auth/sign-in/email", { method: "POST", body: { email: "nobody-" + email, password: "Whatever1" } });
  check("unknown email → 401 (same as wrong password)", r.status === 401, `${r.status}`);

  const user = await login("user");
  r = await user("/api/auth/get-session");
  check("correct password → logged in as USER", r.json?.user?.email === ACCOUNTS.user.email, r.text.slice(0, 120));

  const upper = client();
  r = await upper("/api/auth/sign-in/email", { method: "POST", body: { email: ACCOUNTS.user.email.toUpperCase(), password: ACCOUNTS.user.password } });
  check("login with the email in UPPER CASE works", r.status === 200, `${r.status}`);

  const temp = await login("user");
  await temp("/api/auth/sign-out", { method: "POST", body: {} });
  r = await temp("/api/auth/get-session");
  check("logout ends the session", !r.json?.user, r.text.slice(0, 120));

  // ---------------------------------------------------------------- protected pages
  console.log("\n== Protected pages");
  r = await client()("/dashboard");
  check("/dashboard logged out → /login?callbackUrl=/dashboard", loc(r).includes("/login") && loc(r).includes("callbackUrl=/dashboard"), `${r.status} → ${r.location}`);

  r = await client()("/boards");
  check("/boards logged out → /login with callbackUrl", loc(r).includes("/login") && loc(r).includes("callbackUrl=/boards"), `${r.status} → ${r.location}`);

  r = await client()("/admin");
  check("/admin logged out → /login", loc(r).includes("/login"), `${r.status} → ${r.location}`);

  r = await user("/admin");
  check("/admin as USER → /403", loc(r).includes("/403"), `${r.status} → ${r.location}`);

  r = await user("/login");
  check("/login while logged in → /dashboard", loc(r).includes("/dashboard"), `${r.status} → ${r.location}`);

  // ---------------------------------------------------------------- API authorisation
  console.log("\n== API authorisation");
  r = await client()("/api/boards");
  check("GET /api/boards without a session → 401 JSON", r.status === 401 && typeof r.json?.error === "string", `${r.status} ${r.text.slice(0, 80)}`);

  r = await user("/api/admin/users");
  check("GET /api/admin/users as USER → 403", r.status === 403, `${r.status}`);

  const admin = await login("admin");
  r = await admin("/api/admin/users");
  check("GET /api/admin/users as ADMIN → 200, no passwords", r.status === 200 && !r.text.toLowerCase().includes("password"), `${r.status}`);

  r = await user("/api/boards?limit=100");
  const myBoards = r.json?.items ?? [];
  check("USER lists only their own boards", r.status === 200 && myBoards.length > 0 && myBoards.every((b) => b.owner?.name === myBoards[0].owner?.name), `${r.status}, ${myBoards.length} boards`);

  r = await admin("/api/boards?limit=100");
  const all = r.json?.items ?? [];
  check("ADMIN lists every board", all.length > myBoards.length, `${all.length} vs ${myBoards.length}`);

  const other = all.find((b) => !myBoards.some((m) => m.id === b.id));
  if (other) {
    r = await user(`/api/boards/${other.id}`);
    check("USER reads another user's board by id → 404", r.status === 404, `${r.status}`);
    r = await user(`/api/boards/${other.id}`, { method: "PATCH", body: { name: "Hacked" } });
    check("USER edits another user's board → 404", r.status === 404, `${r.status}`);
    r = await user(`/api/boards/${other.id}`, { method: "DELETE" });
    check("USER deletes another user's board → 404", r.status === 404, `${r.status}`);
    r = await user(`/boards/${other.id}`);
    check("USER opens another user's board page → 404 page", isNotFoundPage(r), `${r.status}`);
  } else check("found another user's board to test with", false, "admin sees no extra boards (reseed?)");

  r = await user("/api/boards/not-an-id");
  check("malformed id → 400", r.status === 400, `${r.status}`);

  r = await user("/api/boards", { method: "POST", body: { name: "x", description: "", category: "" } });
  check("invalid new board → 400 with field errors", r.status === 400 && r.json?.fields?.name, `${r.status} ${r.text.slice(0, 100)}`);

  r = await user("/api/boards?page=0&limit=500");
  check("bad page/limit → 400", r.status === 400, `${r.status}`);

  // Full create → task → move → delete round trip on a temporary board
  r = await user("/api/boards", { method: "POST", body: { name: "Demo check board", description: "Temporary board made by demo-check", category: "Study" } });
  const boardId = r.json?.id;
  check("create board → 201", r.status === 201 && !!boardId, `${r.status}`);
  if (boardId) {
    const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
    r = await user(`/api/boards/${boardId}/tasks`, { method: "POST", body: { title: "Check task", priority: "HIGH", dueDate: tomorrow } });
    const taskId = r.json?.id;
    check("add task → 201", r.status === 201 && !!taskId, `${r.status} ${r.text.slice(0, 100)}`);
    r = await user(`/api/boards/${boardId}/tasks`, { method: "POST", body: { title: "Old", priority: "LOW", dueDate: "2020-01-01" } });
    check("task with a past due date → 400", r.status === 400, `${r.status}`);
    if (taskId) {
      r = await user(`/api/tasks/${taskId}`, { method: "PATCH", body: { status: "DONE" } });
      check("move task to DONE → 200", r.status === 200 && r.json?.status === "DONE", `${r.status}`);
      r = await user(`/api/tasks/${taskId}`, { method: "PATCH", body: { priority: "URGENT" } });
      check("invalid priority → 400", r.status === 400, `${r.status}`);
    }
    r = await user(`/api/boards/${boardId}`, { method: "DELETE" });
    check("delete the temporary board → 200", r.status === 200, `${r.status}`);
    r = await user(`/api/boards/${boardId}`);
    check("deleted board is gone → 404", r.status === 404, `${r.status}`);
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
}

main().catch((err) => {
  console.error("\nCould not finish:", err.message);
  process.exitCode = 1;
});
