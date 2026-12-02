import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { join, resolve } from 'node:path';

export const root = resolve(import.meta.dirname, '../../..');

export async function packSegmentedScroll(label) {
  const tempRoot = join(root, '.temp/segmented-package');
  await mkdir(tempRoot, { recursive: true });
  const temp = await mkdtemp(join(tempRoot, `${label}-`));
  const packed = execFileSync('npm', [
    'pack', './site/shared/segmented-scroll', '--json', '--pack-destination', temp, '--cache', join(tempRoot, 'npm-cache')
  ], { cwd: root, encoding: 'utf8' });
  const [manifest] = JSON.parse(packed);
  execFileSync('tar', ['-xzf', join(temp, manifest.filename), '-C', temp]);
  return { temp, manifest };
}
