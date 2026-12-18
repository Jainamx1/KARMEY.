import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const wasmDir = path.resolve(process.cwd(), 'node_modules', '@next', 'swc-wasm-nodejs');
const env = { ...process.env };

if (process.platform === 'win32' && fs.existsSync(wasmDir) && !env.NEXT_TEST_WASM_DIR) {
  env.NEXT_TEST_WASM_DIR = wasmDir;
}

const nextBin = path.resolve(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');
const finalArgs = [...args];
if (process.platform === 'win32' && (args[0] === 'dev' || args[0] === 'build') && !args.includes('--webpack') && !args.includes('--turbo')) {
  finalArgs.push('--webpack');
}

const child = spawn(process.execPath, [nextBin, ...finalArgs], {
  stdio: 'inherit',
  env,
});

child.on('exit', (code) => {
  process.exit(code ?? 1);
});
