import { BusyAnswer, readBusy, type BusyReading } from './busy-shape.js';

/**
 * `assertLifecycle(door)` (C04): the test-kit check an app runs against its OWN door. It asks `system.status` the way
 * a hub does and fails unless the reply carries the shared busy answer (`busy: [{ what, since? }]`).
 *
 * `door` is one JSON-RPC call returning the `result` (throw on an error reply). Pass `expect` to also check what the
 * answer says: put the app into that state first (start a fake recording, say), then assert.
 */
export type LifecycleDoor = (
  method: 'system.status',
  params: Record<string, never>,
) => Promise<unknown>;

export interface LifecycleOptions {
  /** `idle`: the list must be empty. `busy`: it must name at least one piece of work. */
  expect?: 'idle' | 'busy';
}

export async function assertLifecycle(
  door: LifecycleDoor,
  options: LifecycleOptions = {},
): Promise<Exclude<BusyReading, { state: 'unknown' }>> {
  let reply: unknown;
  try {
    reply = await door('system.status', {});
  } catch (error) {
    throw new Error(
      `assertLifecycle: system.status failed: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  const reading = readBusy(reply);
  if (reading.state === 'unknown') {
    const issue = BusyAnswer.safeParse(reply);
    throw new Error(
      `assertLifecycle: system.status does not give the shared busy answer: ${reading.why}` +
        (issue.success
          ? ''
          : ` (${issue.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')})`),
    );
  }
  for (const w of reading.state === 'busy' ? reading.busy : []) {
    if (!w.what.trim()) throw new Error('assertLifecycle: a busy item has an empty `what`');
  }
  if (options.expect && reading.state !== options.expect)
    throw new Error(`assertLifecycle: expected ${options.expect}, the app says ${reading.state}`);
  return reading;
}
