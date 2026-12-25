import { execSync } from 'node:child_process';

const run = (cmd) => {
  try {
    return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || null;
  } catch {
    return null;
  }
};

export function describe() {
  const sha = run('git rev-parse --short HEAD');
  if (!sha) return { sha: 'nogit', branch: 'nogit', dirty: false };
  return {
    sha,
    branch: run('git rev-parse --abbrev-ref HEAD') || 'detached',
    dirty: !!run('git status --porcelain')
  };
}

export const tag = (c) => (c ? `${c.sha}${c.dirty ? '*' : ''}` : 'nogit');
