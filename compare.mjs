// Compares two versions of report.mjs on the same database.
//   node compare.mjs --candidate candidate/report.mjs
//   node compare.mjs --base /tmp/base.mjs --candidate report.mjs
// Exit 0: faster, or no clear difference. Exit 1: different output, slower, over the memory limit, or an error.
import { execSync, spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const here = import.meta.dirname;
const { values } = parseArgs({
  options: {
    base: { type: 'string', default: join(here, 'report.mjs') },
    candidate: { type: 'string', default: join(here, 'candidate/report.mjs') },
  },
});
const base = readFileSync(resolve(values.base), 'utf8');
const candidate = readFileSync(resolve(values.candidate), 'utf8');

// The globally installed CLI, or the path in FAST_ANYTHING_CLI.
const cli =
  process.env.FAST_ANYTHING_CLI ??
  join(execSync('npm root -g', { encoding: 'utf8' }).trim(), '@el4cteo/fast-anything/dist/cli.js');

function say(text, ok) {
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
  process.exitCode = ok ? 0 : 1;
}

if (base === candidate) say('The report did not change. Nothing to compare.', true);
else {
  // Work in a throwaway copy, with its own sessions, so the checkout stays as it was.
  const root = mkdtempSync(join(tmpdir(), 'neon-report-'));
  const project = join(root, 'project');
  const env = { ...process.env, FAST_ANYTHING_HOME: join(root, 'sessions') };
  const fast = (...args) => {
    const run = spawnSync(process.execPath, [cli, ...args, '--json', '--cwd', project], {
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
      maxBuffer: 64 * 1024 * 1024,
    });
    // Exit 3 means "measured, but not a win". The JSON says why.
    if (run.status !== 0 && run.status !== 3) throw new Error(`fast-anything ${args[0]} failed: ${run.stdout}`);
    return JSON.parse(run.stdout);
  };
  try {
    cpSync(here, project, { recursive: true, filter: (path) => basename(path) !== '.git' });
    writeFileSync(join(project, 'report.mjs'), base);
    fast('scan', '--workload', 'report', '--whole', '--focus', 'report.mjs');
    const { workspace } = fast('prepare', '--native', '--focus', 'report.mjs');
    writeFileSync(join(workspace, 'report.mjs'), candidate);
    const { attempt } = fast('verify');
    const { status, reason, timing } = attempt.result;

    const lines = ['### Report comparison', ''];
    if (timing) {
      const ms = (seconds) => `${(seconds * 1000).toFixed(0)} ms`;
      lines.push(
        '| | Before | After | Speedup | 95% interval |',
        '|---|---:|---:|---:|---:|',
        `| \`report.mjs\` | ${ms(timing.before)} | ${ms(timing.after)} | ${timing.speedup.toFixed(2)}× | ${timing.low.toFixed(2)}× to ${timing.high.toFixed(2)}× |`,
        '',
      );
    }
    // Timing starts only after both outputs matched.
    if (status === 'keep') lines.push('**Faster, with the same output.**');
    else if (status === 'rejected') lines.push(`**Rejected:** ${reason.split('\n')[0].trim()}`);
    else lines.push(`**No clear difference:** ${reason.split('\n')[0].trim()}`);
    say(lines.join('\n'), status !== 'rejected');
  } finally {
    rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
