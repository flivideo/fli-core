import { describe, expect, it } from 'vitest';
import { BusyAnswer, SystemStatus, readBusy } from '../src/contracts.js';
import { assertLifecycle } from '../src/testing.js';

const status = (busy: unknown[], extra: Record<string, unknown> = {}) => ({
  app: 'fixture',
  version: '1.0.0',
  pid: 42,
  startedAt: '2026-12-07T05:00:00.000Z',
  context: null,
  busy,
  ...extra,
});

describe('the shared busy answer (C04)', () => {
  it('a full SystemStatus reply is a BusyAnswer, and the app’s own keys ride along', () => {
    const reply = status([{ what: 'recording a01', since: '2026-12-07T05:01:00.000Z' }], {
      stage: 'live',
    });
    expect(SystemStatus.safeParse(reply).success).toBe(true);
    expect(BusyAnswer.parse(reply)).toMatchObject({
      stage: 'live',
      busy: [{ what: 'recording a01' }],
    });
  });

  it('readBusy: an empty list is idle, a list is busy', () => {
    expect(readBusy(status([]))).toEqual({ state: 'idle' });
    expect(readBusy({ busy: [{ what: 'export' }] })).toEqual({
      state: 'busy',
      busy: [{ what: 'export' }],
    });
  });

  it('readBusy: anything that is not the answer is unknown, never idle (mixed versions)', () => {
    for (const reply of [
      undefined,
      null,
      'ok',
      [],
      { app: 'old', version: '0.1.0' }, // an older app: no busy list
      { busy: 'no' },
      { busy: [{ since: '2026-12-07T05:00:00.000Z' }] }, // no `what`
      { busy: [{ what: 'x', since: 'yesterday' }] }, // since not ISO
    ]) {
      expect(readBusy(reply).state).toBe('unknown');
    }
  });
});

describe('assertLifecycle(door)', () => {
  it('passes a door that answers the shared shape, and returns what it says', async () => {
    expect(await assertLifecycle(async () => status([]))).toEqual({ state: 'idle' });
    expect(
      await assertLifecycle(async () => status([{ what: 'upload' }]), { expect: 'busy' }),
    ).toEqual({ state: 'busy', busy: [{ what: 'upload' }] });
  });

  it('fails a door with no busy list, a malformed one, an empty `what`, or a failed call', async () => {
    await expect(assertLifecycle(async () => ({ app: 'old' }))).rejects.toThrow(/no busy list/);
    await expect(assertLifecycle(async () => ({ busy: [{ when: 1 }] }))).rejects.toThrow(
      /busy\.0\.what/,
    );
    await expect(assertLifecycle(async () => ({ busy: [{ what: ' ' }] }))).rejects.toThrow(/empty/);
    await expect(
      assertLifecycle(async () => {
        throw new Error('ECONNREFUSED');
      }),
    ).rejects.toThrow(/system\.status failed: ECONNREFUSED/);
  });

  it('fails when the answer is not the state the app was put in', async () => {
    await expect(assertLifecycle(async () => status([]), { expect: 'busy' })).rejects.toThrow(
      /expected busy, the app says idle/,
    );
  });

  it('asks system.status with no params, as a hub does', async () => {
    const asked: unknown[] = [];
    await assertLifecycle(async (method, params) => {
      asked.push([method, params]);
      return status([]);
    });
    expect(asked).toEqual([['system.status', {}]]);
  });
});
