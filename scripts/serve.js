import { spawn } from 'node:child_process';

const port = String(process.env.PORT || 4173);
const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const child = spawn(command, ['vite', 'preview', '--host', '0.0.0.0', '--port', port], { stdio: 'inherit', shell: process.platform === 'win32' });
child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
