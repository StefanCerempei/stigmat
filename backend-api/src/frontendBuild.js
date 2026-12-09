// Construiește site-ul React (frontend-client/dist) direct pe server, dacă lipsește.
//
// Pe Hostinger, presetul „Express” sau încărcarea manuală a unei arhive pot porni aplicația
// fără să ruleze `npm run build`. În loc să afișăm o pagină goală, serverul face build-ul singur
// la pornire (durează ~1 minut), iar până atunci vizitatorii văd o pagină „revino imediat”.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

let state = 'idle'; // idle | building | done | failed
let lastError = '';

export const frontendBuildState = () => ({ state, lastError });

function run(command, args, cwd, extraEnv = {}) {
    // Sub LiteSpeed (Hostinger) PATH-ul poate să nu conțină node/npm: folosim folderul binarului Node curent.
    const nodeDir = path.dirname(process.execPath);
    const npmCli = path.join(nodeDir, process.platform === 'win32' ? 'npm.cmd' : 'npm');
    const bin = command === 'npm' && fs.existsSync(npmCli) ? npmCli : command;
    return new Promise((resolve, reject) => {
        const child = spawn(bin, args, {
            cwd,
            env: { ...process.env, PATH: `${nodeDir}${path.delimiter}${process.env.PATH || ''}`, ...extraEnv },
            stdio: ['ignore', 'pipe', 'pipe'],
            shell: process.platform === 'win32'
        });
        let output = '';
        child.stdout.on('data', (d) => (output += d));
        child.stderr.on('data', (d) => (output += d));
        child.on('error', reject);
        child.on('close', (code) => (code === 0 ? resolve(output) : reject(new Error(`${command} ${args.join(' ')} a eșuat (cod ${code}):\n${output.slice(-2000)}`))));
    });
}

/** Pornește build-ul în fundal, o singură dată. */
export function ensureFrontendBuilt(frontendDir, distDir) {
    if (fs.existsSync(path.join(distDir, 'index.html'))) {
        state = 'done';
        return;
    }
    if (state === 'building') return;
    state = 'building';
    console.log('[stigmat] frontend-client/dist lipsește: construiesc site-ul React pe server...');
    (async () => {
        if (!fs.existsSync(path.join(frontendDir, 'node_modules', 'vite'))) {
            // --include=dev: Vite e devDependency și trebuie instalat chiar dacă NODE_ENV=production
            await run('npm', ['install', '--include=dev', '--no-audit', '--no-fund'], frontendDir);
        }
        await run('npm', ['run', 'build'], frontendDir, { NODE_ENV: 'production' });
    })()
        .then(() => {
            state = 'done';
            console.log('[stigmat] Site-ul React a fost construit.');
        })
        .catch((err) => {
            state = 'failed';
            lastError = err.message;
            console.error('[stigmat] Build-ul site-ului a eșuat:', err.message);
        });
}
