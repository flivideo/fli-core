#!/usr/bin/env node
import { runSkillCli } from '../skill-cli.js';

process.exitCode = runSkillCli(process.argv.slice(2));
