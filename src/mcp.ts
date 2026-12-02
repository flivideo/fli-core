// @flivideo/core/mcp — an app's tools and served skill, generated from its manifest, checked for drift, and served over
// MCP. Node only (it reads the disk), so it stays out of the main entry and out of screen bundles.

export * from './mcp-tools.js';
export * from './mcp-server.js';
export * from './skill-source.js';
export * from './hooks-setup.js';
export * from './gap-file.js';
export {
  SKILL_CONFIG_FILE,
  SKILL_LOCK_FILE,
  parseFrontmatter,
  type Frontmatter,
} from './skill-files.js';
