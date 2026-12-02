// Where a terminal command belongs in the world. Shared by the dashboard (server.js) and the orchestrator.
//   'server'  → server room: git commit/push/pull, deploy, docker, ssh, starting servers, stopping processes
//               (tests, builds and installs are workspace work, e.g. QA testing)
//   'reading' → library: commands that only look at files (cat, ls, grep, git status/log/diff, …)
//   'coding'  → workspace: everything else, including writing files from the shell

const SERVER_CLI = new Set([
  'docker', 'docker-compose', 'podman', 'kubectl', 'helm', 'terraform', 'pulumi', 'ansible', 'ansible-playbook',
  'ssh', 'scp', 'sftp', 'rsync', 'vercel', 'netlify', 'fly', 'flyctl', 'firebase', 'heroku', 'railway', 'wrangler',
  'gcloud', 'aws', 'az', 'eas', 'supabase', 'serverless', 'sls', 'pm2', 'systemctl', 'launchctl', 'service',
  'curl', 'wget', 'kill', 'pkill', 'killall', 'uvicorn', 'gunicorn', 'deploy', 'nginx', 'caddy', 'gh',
]);
const PKG = new Set(['npm', 'pnpm', 'yarn', 'bun']);
// Only starting or shipping the app counts as server work; `npm run <script>` is judged by the script name.
const PKG_SERVER = /^(start|dev|serve|preview|publish|deploy)$/;
const GIT_SERVER = /^(commit|push|pull|fetch|merge|rebase|tag|clone|cherry-pick|revert|am|remote)$/;
const GIT_READ = /^(status|log|diff|show|blame|ls-files|rev-parse|grep|shortlog|describe|reflog|config)$/;
const READERS = new Set([
  'cat', 'head', 'tail', 'less', 'more', 'ls', 'tree', 'find', 'grep', 'egrep', 'rg', 'ag', 'wc', 'stat', 'file',
  'du', 'df', 'pwd', 'echo', 'printf', 'which', 'type', 'diff', 'cmp', 'jq', 'sort', 'uniq', 'cut', 'column', 'nl',
  'awk', 'sed', 'date', 'whoami', 'env', 'test', 'true', 'basename', 'dirname', 'realpath', 'readlink', 'md5', 'shasum',
]);

// Split on ; && || | and newlines, ignoring separators inside quotes.
function segments(cmd) {
  const out = [];
  let cur = '';
  let q = null;
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (q) {
      if (c === q) q = null;
      cur += c;
    } else if (c === '"' || c === "'") {
      q = c;
      cur += c;
    } else if (c === ';' || c === '\n' || c === '|' || (c === '&' && cmd[i + 1] === '&')) {
      out.push(cur);
      cur = '';
      if (cmd[i + 1] === c) i++;
    } else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim()).filter(Boolean);
}

function words(seg) {
  const w = seg.match(/"[^"]*"|'[^']*'|\S+/g) || [];
  // Skip env assignments and wrappers such as sudo, time, nohup.
  while (w.length && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(w[0]) || /^(sudo|time|nohup|exec|command|env)$/.test(w[0]))) w.shift();
  return w;
}

// A redirect into a file (not 2>&1 or /dev/null) means the command writes.
const writesFile = (seg) => /(^|[^0-9&])>>?\s*(?!&|\/dev\/null)\S/.test(seg.replace(/"[^"]*"|'[^']*'/g, ''));

function kindOf(seg) {
  const w = words(seg);
  if (!w.length) return 'reading';
  const bin = w[0].split('/').pop();
  const sub = w.find((x, i) => i > 0 && !x.startsWith('-')) || '';
  if (bin === 'cd') return 'reading';
  if (/\bdeploy\b/i.test(seg)) return 'server';
  if (bin === 'git') return GIT_SERVER.test(sub) ? 'server' : GIT_READ.test(sub) || (sub === 'branch' && !/\s-[dDmM]\b/.test(seg)) ? 'reading' : 'coding';
  if (SERVER_CLI.has(bin)) return 'server';
  if (PKG.has(bin)) {
    const script = sub === 'run' ? w.filter((x) => !x.startsWith('-'))[2] || '' : sub;
    return PKG_SERVER.test(script) ? 'server' : 'coding';
  }
  if (bin === 'brew' && sub === 'services') return 'server';
  if (/^(cargo|go|flutter|dotnet|swift|deno)$/.test(bin)) return /^(run|serve|publish|deploy)$/.test(sub) ? 'server' : 'coding';
  if (/^python[0-9.]*$/.test(bin) && w[1] === '-m' && /^(http\.server|uvicorn|flask|django)$/.test(w[2] || '')) return 'server';
  if (/^python[0-9.]*$/.test(bin) && /\b(manage\.py\s+runserver|app\.py|server\.py)\b/.test(seg)) return 'server';
  if (writesFile(seg) || (bin === 'sed' && /\s-i\b/.test(seg))) return 'coding';
  if (READERS.has(bin)) return 'reading';
  return 'coding';
}

export function shellKind(cmd) {
  const kinds = segments(String(cmd || '')).map(kindOf);
  if (kinds.includes('server')) return 'server';
  if (kinds.includes('coding')) return 'coding';
  return 'reading';
}

// Tool names that run a terminal command, across Claude Code, Cursor, opencode and Gemini CLI.
export const isShellTool = (name) => /^(bash|shell|terminal|run_terminal_cmd|run_shell_command|exec_command|execute_command|command|local_shell|powershell)$/i.test(String(name).split('__').pop());

// Dashboard state for a shell command.
export const shellState = (cmd) => ({ server: 'running', reading: 'reading', coding: 'coding' })[shellKind(cmd)];
