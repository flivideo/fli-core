#!/usr/bin/env node
/**
 * Live check: does every running Fli app really publish an event, with the right caller and trace id?
 *
 * For each `{ app, url }` it makes ONE harmless read on the app's door (`rpc.discover` by default, or the app's own
 * status read) as `agent:consistency-check`, with a trace id of its own (`x-fli-trace`). It then reads FliTools' event
 * service (`GET /events?after=<head before>&limit=`) and shows, per app, the event it produced: the verb, the caller,
 * and whether the trace id came through. Nothing is written to any app; the only changes are the events themselves.
 *
 * NOT RUN by the builder: it needs live apps. Run it where they are running (the M4: flivideo-orch does it).
 *
 * Usage:
 *   node scripts/consistency-live-check.mjs --events http://127.0.0.1:<eventsPort> --apps apps.json
 *   apps.json: [{ "app": "flicut", "url": "http://127.0.0.1:<port>/api/rpc",
 *                 "tokenFile": "<path to that app's control.json>",       // optional: `{ port, token }`, read here,
 *                 "token": "<bearer>",                                     // or given directly; never printed
 *                 "method": "rpc.discover", "params": {} }]                // optional: the app's own harmless read
 *   --events       the event service's base address (FliTools' `eventsPort` on THIS Mac). Required.
 *   --apps         the list above (a file), or inline JSON.
 *   --wait-ms      how long to wait for the events to land (default 75000). Core rolls repeated reads up and sends
 *                  them about 60 s later, so a harmless read's event arrives at roughly +60 s, not at once. It stops
 *                  early once every app's event has shown.
 *
 * Token doors: an app that needs a token (FliStudio, FliCut) answers 401 to a call without one, and records the
 * refusal as `agent:anonymous` with the trace id. That is the design, and is reported as "refused, recorded with
 * trace", not as a failure. It does NOT prove the caller: give that app a `token` or `tokenFile` to see
 * `agent:consistency-check` recorded.
 *   --json         machine-readable output.
 *
 * Exit code 0 when every app showed an event with the trace id (the right caller, or a recorded refusal), 1 otherwise.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const value = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const asJson = args.includes('--json');
const CALLER = 'agent:consistency-check';
const waitMs = Number(value('--wait-ms') ?? 75000);

const eventsBase = value('--events')?.replace(/\/events\/?$/, '').replace(/\/$/, '');
const appsArg = value('--apps');
if (!eventsBase || !appsArg) {
  console.error('usage: consistency-live-check.mjs --events <base url> --apps <file | json> [--wait-ms N] [--json]');
  process.exit(2);
}
const list = JSON.parse(existsSync(appsArg) ? readFileSync(resolve(appsArg), 'utf8') : appsArg);
if (!Array.isArray(list) || list.length === 0 || list.some((e) => !e?.app || !e?.url)) {
  console.error('--apps must be a non-empty list of { app, url }');
  process.exit(2);
}

const tokenOf = (entry) => {
  if (entry.token) return entry.token;
  if (entry.tokenFile) return JSON.parse(readFileSync(resolve(entry.tokenFile), 'utf8')).token;
  return undefined;
};
const getJson = async (path) => {
  const res = await fetch(`${eventsBase}${path}`, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 1. where the event history stands now
const before = (await getJson('/head')).head;

// 2. one harmless read per app, each with its own trace id
const stamp = Date.now().toString(36);
const calls = [];
for (const entry of list) {
  const trace = `consistency-${stamp}-${entry.app}`.slice(0, 200);
  const token = tokenOf(entry);
  const row = { app: entry.app, trace, method: entry.method ?? 'rpc.discover', http: null, error: null };
  try {
    const res = await fetch(entry.url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-fli-principal': CALLER,
        'x-fli-trace': trace,
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: row.method, params: entry.params ?? {} }),
      signal: AbortSignal.timeout(10_000),
    });
    row.http = res.status;
    await res.arrayBuffer();
  } catch (e) {
    row.error = String(e.message ?? e).split('\n')[0];
  }
  calls.push(row);
}

// 3. read the event service until every trace has shown, or the wait is up
const found = new Map();
const deadline = Date.now() + waitMs;
let page = { events: [], head: before };
do {
  await sleep(1000);
  page = await getJson(`/events?after=${before}&limit=1000`);
  for (const event of page.events) {
    const trace = event?.ids?.trace;
    if (typeof trace === 'string' && calls.some((c) => c.trace === trace)) found.set(trace, event);
  }
} while (Date.now() < deadline && found.size < calls.filter((c) => !c.error).length);

// 4. the table
const rows = calls.map((c) => {
  const event = found.get(c.trace);
  const callerOk = event?.principal === CALLER;
  const noToken = !tokenOf(list.find((e) => e.app === c.app));
  // A token door refuses a call with no token (401) and records it as nobody, with the trace: by design.
  const refused = Boolean(event) && c.http === 401 && noToken && event.principal === 'agent:anonymous';
  return {
    app: c.app,
    called: c.error ? `FAILED: ${c.error}` : `${c.method} → HTTP ${c.http}`,
    event: event ? `${event.owner} / ${event.tool} (seq ${event.seq})` : 'NO EVENT',
    caller: event ? (event.principal ?? '(none)') : '-',
    trace: event ? 'came through' : 'missing',
    refused,
    ok: refused || (Boolean(event) && callerOk),
  };
});

if (asJson) {
  console.log(JSON.stringify({ before, head: page.head, rows }, null, 2));
} else {
  console.log(`Event history before the calls: ${before}; after: ${page.head}. Asked as ${CALLER}.\n`);
  for (const r of rows) {
    const tag = r.refused ? 'REF' : r.ok ? 'OK ' : 'BAD';
    const note = r.refused ? '   (refused, recorded with trace; a token is needed to prove the caller)' : r.ok ? '' : `   (wanted ${CALLER})`;
    console.log(`${tag} ${r.app.padEnd(10)} ${r.called}\n      event:  ${r.event}\n      caller: ${r.caller}${note}\n      trace:  ${r.trace}`);
  }
  const proved = rows.filter((r) => r.ok && !r.refused).length;
  const refusedN = rows.filter((r) => r.refused).length;
  console.log(`\n${proved} of ${rows.length} apps published an event with the right caller and trace id; ${refusedN} refused without a token and recorded the refusal with the trace (caller not proven: give them a token).`);
}
process.exit(rows.every((r) => r.ok) ? 0 : 1);
