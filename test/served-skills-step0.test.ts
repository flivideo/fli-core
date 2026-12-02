import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GAP_TOOL_NAME, type GapRecord } from '../src/gap.js';
import {
  MCP_PROTOCOL_VERSION,
  MCP_STOP_PERSON_ONLY,
  createMcpServer,
  type McpServer,
  type McpServerOptions,
} from '../src/mcp-server.js';
import { toMcpTools } from '../src/mcp-tools.js';
import { runSkillCli } from '../src/skill-cli.js';
import { checkSkill, loadSkillProject, problemText } from '../src/skill-source.js';
import { assertMcpDrives, assertOneSource } from '../src/testing.js';
import { makeDoor, makeProject, manifest, type Door, type Project } from './helpers/mcp-fixture.js';

let p: Project;
let door: Door;
beforeEach(async () => {
  p = makeProject();
  door = await makeDoor(p.root);
});
afterEach(async () => {
  await door.close();
  rmSync(p.root, { recursive: true, force: true });
});

const options = (extra: Partial<McpServerOptions> = {}): McpServerOptions => ({
  app: 'demo',
  title: 'Demo',
  version: '1.0.0',
  manifestFile: path.join(p.root, 'api', 'openrpc.json'),
  toolsFile: path.join(p.root, 'api', 'mcp-tools.json'),
  skillDir: p.options.dir,
  controlFile: door.controlFile,
  notRunning: 'Demo is not running',
  env: {},
  ...extra,
});

const META = {
  'io.modelcontextprotocol/protocolVersion': MCP_PROTOCOL_VERSION,
  'io.modelcontextprotocol/clientCapabilities': {},
};
type Reply = { result?: Record<string, unknown>; error?: { code: number; message: string } };
const ask = async (server: McpServer, method: string, params: object = {}) =>
  (await server.handle({
    jsonrpc: '2.0',
    id: method,
    method,
    params: { ...params, _meta: META },
  })) as Reply;
type Content = {
  content: { text: string }[];
  isError?: boolean;
  structuredContent?: { stop?: boolean; gap?: { filed: boolean; trace: string } };
};
const callTool = async (server: McpServer, name: string, args: object = {}) =>
  (await ask(server, 'tools/call', { name, arguments: args })).result as unknown as Content;
const toolNames = async (server: McpServer) =>
  ((await ask(server, 'tools/list')).result?.['tools'] as { name: string }[]).map((t) => t.name);

const GOOD = {
  what: 'list takes by project',
  why: 'there is no tool for it',
  fix: 'add a take.list verb',
};

describe('gap_record: an agent files a gap for a missing capability', () => {
  it('is served only when the app has a gap sink, and files the same record the adapter does', async () => {
    expect(await toolNames(createMcpServer(options()))).not.toContain(GAP_TOOL_NAME);
    const filed: GapRecord[] = [];
    const server = createMcpServer(options({ gaps: (r) => void filed.push(r) }));
    const tools = (await ask(server, 'tools/list')).result?.['tools'] as {
      name: string;
      inputSchema: { properties: Record<string, unknown>; additionalProperties?: boolean };
    }[];
    const tool = tools.find((t) => t.name === GAP_TOOL_NAME);
    expect(Object.keys(tool?.inputSchema.properties ?? {}).sort()).toEqual([
      'fix',
      'ids',
      'kind',
      'missing',
      'verb',
      'what',
      'why',
    ]);
    expect(tool?.inputSchema.additionalProperties).toBe(false);

    const answer = await callTool(server, GAP_TOOL_NAME, { ...GOOD, missing: 'list takes' });
    expect(answer.isError).toBeUndefined();
    expect(answer.content[0]?.text).toContain('a gap record was filed');
    expect(answer.content[0]?.text).toContain('stop this job');
    expect(answer.structuredContent).toMatchObject({ stop: true, gap: { filed: true } });
    expect(filed).toHaveLength(1);
    expect(filed[0]).toMatchObject({
      schema: 'gap-record/1',
      app: 'demo',
      kind: 'no-tool',
      principal: 'agent:mcp',
      what: GOOD.what,
      trace: answer.structuredContent?.gap?.trace,
    });
    // It never reaches the app.
    expect(door.seen).toEqual([]);
  });

  it('refuses what a record would refuse, files nothing, and still says to stop', async () => {
    const filed: GapRecord[] = [];
    const server = createMcpServer(options({ gaps: (r) => void filed.push(r) }));
    for (const bad of [
      { ...GOOD, extra: 'x' },
      { ...GOOD, why: '' },
      { ...GOOD, ids: { project: '/Users/x/secret' } },
      { ...GOOD, kind: 'refused' },
      { what: GOOD.what },
    ]) {
      const answer = await callTool(server, GAP_TOOL_NAME, bad);
      expect(answer.isError).toBe(true);
      expect(answer.content[0]?.text).toContain('no gap record could be filed');
      expect(answer.content[0]?.text).not.toContain('/Users/x/secret');
    }
    expect(filed).toEqual([]);
  });

  it('answers that none was filed when the sink fails, and without a sink the tool does not exist', async () => {
    const broken = createMcpServer(
      options({
        gaps: () => {
          throw new Error('disk full');
        },
      }),
    );
    const answer = await callTool(broken, GAP_TOOL_NAME, GOOD);
    expect(answer.isError).toBe(true);
    expect(answer.structuredContent).toMatchObject({ stop: true, gap: { filed: false } });
    const none = await ask(createMcpServer(options()), 'tools/call', { name: GAP_TOOL_NAME });
    expect(none.error?.code).toBe(-32602);
  });

  it('is a name no verb may take', () => {
    expect(() => toMcpTools(manifest(), { app: 'demo' })).not.toThrow();
    const doc = manifest();
    const first = doc.methods[0] as (typeof doc.methods)[number];
    expect(() =>
      toMcpTools({ ...doc, methods: [{ ...first, name: 'gap.record' }] }, { app: 'demo' }),
    ).toThrow(/gap tool/);
  });
});

describe('assertMcpDrives asserts the stop and the gap line', () => {
  const drive = (server: McpServer, extra: object = {}) =>
    assertMcpDrives({
      server,
      readVerb: 'settings.get',
      humanOnlyCall: { tool: 'export_start', input: { edit: 'x', overwrite: true } },
      recorder: { events: door.events, publish: (e) => void door.events.push(e) },
      ...extra,
    });

  it('passes with a sink (and drives gap_record), and with none', async () => {
    const filed: GapRecord[] = [];
    await expect(
      drive(createMcpServer(options({ gaps: (r) => void filed.push(r) })), { gapFiled: true }),
    ).resolves.toBeUndefined();
    // The refusal and the agent's own gap.
    expect(filed.map((r) => r.kind).sort()).toEqual(['no-tool', 'refused']);
    await expect(drive(createMcpServer(options()), { gapFiled: false })).resolves.toBeUndefined();
  });

  it('says which part did not hold', async () => {
    await expect(drive(createMcpServer(options()), { gapFiled: true })).rejects.toThrow(
      /expected a gap record filed/,
    );
    const filed = createMcpServer(options({ gaps: () => {} }));
    await expect(drive(filed, { gapFiled: false })).rejects.toThrow(
      /expected a gap record not filed/,
    );
    const rewrite = (change: (text: string) => string): McpServer => {
      const real = createMcpServer(options({ gaps: () => {} }));
      return {
        handle: async (frame) =>
          JSON.parse(change(JSON.stringify(await real.handle(frame)))) as unknown,
      };
    };
    await expect(
      drive(rewrite((t) => t.replaceAll('a gap record was filed', 'ok'))),
    ).rejects.toThrow(/no gap line/);
    await expect(
      drive(rewrite((t) => t.replaceAll('"stop":true', '"stop":false'))),
    ).rejects.toThrow(/structuredContent.stop/);
    await expect(
      drive(rewrite((t) => t.replaceAll(MCP_STOP_PERSON_ONLY, 'try again'))),
    ).rejects.toThrow(/does not tell the agent to stop/);
  });
});

describe('several skills from one server', () => {
  const SECOND = `---
name: second
description: >
  The second part.
---

# Second

<!-- verbs:begin -->
<!-- verbs:end -->

Read the settings with \`settings.get\`.
`;

  const withSecond = (): void => {
    mkdirSync(path.join(p.root, 'skills', 'second'), { recursive: true });
    writeFileSync(path.join(p.root, 'skills', 'second', 'SKILL.md'), SECOND);
    const config = path.join(p.root, 'skill', 'skill.config.json');
    const now = JSON.parse(readFileSync(config, 'utf8')) as object;
    writeFileSync(
      config,
      JSON.stringify({
        ...now,
        gaps: true,
        skills: [{ name: 'second', dir: 'skills/second', families: ['settings'] }],
      }),
    );
  };
  const cli = (command: string, ...args: string[]) => {
    const lines: string[] = [];
    const code = runSkillCli([command, ...args], { root: p.root, out: (l) => lines.push(l) });
    return { code, text: lines.join('\n') };
  };

  it('builds each skill with its own families, the same stop rule, and one tool list', () => {
    withSecond();
    expect(cli('build').code).toBe(0);
    const second = path.join(p.root, 'skills', 'second');
    const built = readFileSync(path.join(second, 'SKILL.md'), 'utf8');
    expect(built).toContain('1 verbs.');
    expect(built).toContain('## First rule: a refusal ends the job');
    expect(built).toContain('call `gap_record`');
    expect(readFileSync(path.join(second, 'reference', 'settings.md'), 'utf8')).toContain(
      '## settings.get',
    );
    expect(() => readFileSync(path.join(second, 'reference', 'cut.md'), 'utf8')).toThrow();
    // The first skill still covers every family, and holds no second tool list.
    expect(readFileSync(path.join(p.root, 'skill', 'SKILL.md'), 'utf8')).toContain('| cut |');
  });

  it('checks every skill: drift in the second one fails, and stamping covers both', async () => {
    withSecond();
    cli('build');
    const stale = cli('check');
    const verbs = /stamp --verbs (\S+)/.exec(stale.text)?.[1];
    expect(verbs).toBeDefined();
    expect(cli('stamp', '--verbs', verbs as string).code).toBe(0);
    expect(cli('check')).toMatchObject({ code: 0, text: 'skill is current.' });
    await expect(assertOneSource({ root: p.root })).resolves.toBeUndefined();
    const file = path.join(p.root, 'skills', 'second', 'SKILL.md');
    writeFileSync(file, readFileSync(file, 'utf8').replace('`settings.get`', '`settings.gone`'));
    const found = cli('check');
    expect(found.code).toBe(1);
    expect(found.text).toContain('second/SKILL.md');
    expect(found.text).toContain('unknown-verb');
    writeFileSync(file, readFileSync(file, 'utf8').replace('name: second', 'name: other'));
    expect(cli('check').text).toContain('"name" must be "second"');
  });

  it('refuses a skill folder inside the first, and a name used twice', () => {
    withSecond();
    const config = path.join(p.root, 'skill', 'skill.config.json');
    const now = JSON.parse(readFileSync(config, 'utf8')) as Record<string, unknown>;
    writeFileSync(
      config,
      JSON.stringify({ ...now, skills: [{ name: 'second', dir: 'skill/second' }] }),
    );
    expect(cli('check').text).toMatch(/must not be inside/);
    expect(() =>
      createMcpServer(options({ extraSkills: [{ name: 'demo', dir: p.root }] })),
    ).toThrow(/same name/);
    expect(() =>
      createMcpServer(options({ extraSkills: [{ name: 'Bad Name', dir: p.root }] })),
    ).toThrow(/Invalid skill name/);
  });

  it('serves them all: list, get, read and the resource list', async () => {
    withSecond();
    cli('build');
    const server = createMcpServer(
      options({ extraSkills: [{ name: 'second', dir: path.join(p.root, 'skills', 'second') }] }),
    );
    const listed = (await ask(server, 'skills/list')).result?.['skills'] as {
      uri: string;
      frontmatter: { name: string };
    }[];
    expect(listed.map((s) => [s.uri, s.frontmatter.name])).toEqual([
      ['skill://demo/SKILL.md', 'demo'],
      ['skill://second/SKILL.md', 'second'],
    ]);
    const got = await ask(server, 'skills/get', { uri: 'skill://second/SKILL.md' });
    expect(got.result?.['skill']).toMatchObject({
      resources: expect.arrayContaining([
        expect.objectContaining({ uri: 'skill://second/reference/settings.md' }),
      ]),
    });
    const read = await ask(server, 'resources/read', { uri: 'skill://second/SKILL.md' });
    expect(JSON.stringify(read.result)).toContain('The second part');
    const names = (
      (await ask(server, 'resources/list')).result?.['resources'] as { name: string }[]
    ).map((r) => r.name);
    expect(names).toContain('second/SKILL.md');
    expect(names).toContain('demo/SKILL.md');
    expect((await ask(server, 'skills/get', { uri: 'skill://third/SKILL.md' })).error?.code).toBe(
      -32602,
    );
  });
});

describe('the drift check over hand-written skills', () => {
  const hand = (text: string, extra: Record<string, unknown> = {}) => {
    const dir = path.join(p.root, 'plugin', 'skills', 'demo-hand');
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, 'SKILL.md'), text);
    const config = path.join(p.root, 'skill', 'skill.config.json');
    const now = JSON.parse(readFileSync(config, 'utf8')) as object;
    writeFileSync(
      config,
      JSON.stringify({ ...now, handSkills: ['plugin/skills/demo-hand'], ...extra }),
    );
    return checkSkill(loadSkillProject(p.root)).map(problemText);
  };

  it('passes a skill whose verbs exist, and does not hold it to the served rules', () => {
    const problems = hand(
      '---\nname: whatever\n---\n\nStart the app, then `cut.list {edit}`.\n\n```\ncurl localhost/api/cuts\n```\n',
    );
    expect(problems).toEqual([]);
  });

  it('fails a verb the app no longer has, and an old name', () => {
    const problems = hand(
      'Use `cut.gone` and `edit.clean` and `cut.set`.\n\n```call\nedit.clean\n{}\n```\n',
    );
    expect(problems.join('\n')).toMatch(/demo-hand\/SKILL.md:1 unknown-verb cut.gone/);
    expect(problems.join('\n')).toMatch(/demo-hand\/SKILL.md:1 alias-used edit.clean/);
    expect(problems.filter((m) => m.includes('alias-used'))).toHaveLength(2);
    expect(problems.join('\n')).not.toContain('cut.set');
  });

  it('fails a skill it cannot find: not reading it must not look like a pass', () => {
    hand('x');
    rmSync(path.join(p.root, 'plugin'), { recursive: true });
    const problems = checkSkill(loadSkillProject(p.root)).map(problemText);
    expect(problems).toEqual([
      'plugin/skills/demo-hand:1 hand-skill not found here, so it was not checked',
    ]);
    hand('x');
    rmSync(path.join(p.root, 'plugin', 'skills', 'demo-hand', 'SKILL.md'));
    writeFileSync(path.join(p.root, 'plugin', 'skills', 'demo-hand', 'notes.md'), 'x');
    expect(checkSkill(loadSkillProject(p.root)).map(problemText)).toEqual([
      'demo-hand/SKILL.md:1 hand-skill SKILL.md is missing',
    ]);
  });

  it('is the same check from the command line and the test kit', async () => {
    hand('Use `cut.gone`.\n');
    const lines: string[] = [];
    expect(runSkillCli(['check'], { root: p.root, out: (l) => lines.push(l) })).toBe(1);
    expect(lines.join('\n')).toContain('unknown-verb');
    await expect(assertOneSource({ root: p.root })).rejects.toThrow(/unknown-verb/);
  });
});
