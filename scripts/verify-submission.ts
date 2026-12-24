/**
 * Project check (`npm run check`).
 *
 * Confirms the game's identity, warns about leaked keys or `.env.local`, then
 * runs lint, validate, typecheck, test and build in order.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function readText(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

const TITLE = 'PREDATOR: ECHOES OF GOTHAM';
const PACKAGE_NAME = 'predator-echoes-of-gotham';

/** The same name must appear everywhere the public sees one. */
function checkIdentity(): string[] {
  const errors: string[] = [];
  const expectSame = (where: string, found: string | undefined, wanted: string) => {
    if (found !== wanted) errors.push(`${where} is "${found ?? 'missing'}", expected "${wanted}".`);
  };

  const pkg = JSON.parse(readText('package.json')) as { name?: string };
  const lock = JSON.parse(readText('package-lock.json')) as {
    name?: string;
    packages?: Record<string, { name?: string }>;
  };
  expectSame('package.json "name"', pkg.name, PACKAGE_NAME);
  expectSame('package-lock.json "name"', lock.name, PACKAGE_NAME);
  expectSame('package-lock.json root package', lock.packages?.['']?.name, PACKAGE_NAME);
  expectSame(
    'index.html <title>',
    /<title>(.*?)<\/title>/is.exec(readText('index.html'))?.[1],
    TITLE,
  );
  expectSame('README.md heading', /^# (.*)$/m.exec(readText('README.md'))?.[1].trim(), TITLE);

  const game = readText('src/config/game.ts');
  const part = (name: string) => new RegExp(`\\b${name}: '([^']*)'`).exec(game)?.[1];
  expectSame('The title screen', `${part('TITLE')}: ${part('SUBTITLE')}`, TITLE);
  return errors;
}

function scanForSecrets(dir: string): string[] {
  const hits: string[] = [];
  const keyPattern = /\b(?:sk-[A-Za-z0-9_-]{16,}|gsk_[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,})\b/;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      hits.push(...scanForSecrets(full));
    } else if (/\.(ts|tsx|js|json)$/i.test(entry.name)) {
      const text = fs.readFileSync(full, 'utf8');
      if (keyPattern.test(text)) {
        hits.push(path.relative(ROOT, full));
      }
    }
  }
  return hits;
}

function runNpmScript(script: string): void {
  console.log(`\n==> Running: npm run ${script}`);
  const result =
    process.platform === 'win32'
      ? spawnSync('cmd.exe', ['/d', '/s', '/c', 'npm.cmd', 'run', script], {
          cwd: ROOT,
          stdio: 'inherit',
        })
      : spawnSync('npm', ['run', script], {
          cwd: ROOT,
          stdio: 'inherit',
        });
  if (result.status !== 0) {
    console.error(`\n[FAIL] npm run ${script} exited with code ${result.status ?? 1}`);
    process.exit(result.status ?? 1);
  }
}

const identityErrors = checkIdentity();
if (identityErrors.length > 0) {
  console.error('[FAIL] Project identity check failed:');
  for (const err of identityErrors) console.error(`  - ${err}`);
  process.exit(1);
}
console.log(`[PASS] Identity check passed (${TITLE}).`);

if (fs.existsSync(path.join(ROOT, '.env.local'))) {
  console.warn('[WARN] .env.local exists locally. Never commit or share it.');
}

const secretHits = scanForSecrets(path.join(ROOT, 'src'));
if (secretHits.length > 0) {
  console.error(`[FAIL] Possible hardcoded API key found in: ${secretHits.join(', ')}`);
  process.exit(1);
}
console.log('[PASS] No hardcoded API keys detected in src/.');

for (const script of ['lint', 'validate', 'typecheck', 'test', 'build']) {
  runNpmScript(script);
}

console.log('\n[PASS] All project checks passed.');
