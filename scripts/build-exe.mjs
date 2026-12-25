import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = process.cwd();
const distDir = resolve(root, 'dist');
const desktopDir = resolve(root, 'desktop');
const desktopDist = resolve(desktopDir, 'dist');
const releaseDir = resolve(root, 'release');
const outExe = resolve(releaseDir, 'DoubleDragon2_FC_Win11.exe');

console.log('[1/3] Building TypeScript + Vite bundle...');
execSync('npm run build', { cwd: root, stdio: 'inherit' });

console.log('[2/3] Syncing dist/ into desktop/dist/...');
rmSync(desktopDist, { recursive: true, force: true });
cpSync(distDir, desktopDist, { recursive: true });
mkdirSync(releaseDir, { recursive: true });

console.log('[3/3] Compiling Windows 11 x64 native WebView2 .exe...');
execSync(
  `go build -trimpath -ldflags="-s -w -H=windowsgui" -o "${outExe}" .`,
  {
    cwd: desktopDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      CGO_ENABLED: '0',
      GOOS: 'windows',
      GOARCH: 'amd64'
    }
  }
);

console.log(`Done! Output: ${outExe}`);
