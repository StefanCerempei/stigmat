// Rulează după `npm install`: instalează și construiește site-ul React (frontend-client/dist).
// Așa, pe Hostinger site-ul e gata chiar dacă nu e setat un „Build command”.
// Dacă build-ul eșuează aici, serverul îl reîncearcă singur la pornire (backend-api/src/frontendBuild.js).

import { execSync } from 'node:child_process';

if (process.env.SKIP_FRONTEND_BUILD) process.exit(0);

const run = (cmd, env = {}) => execSync(cmd, { stdio: 'inherit', env: { ...process.env, ...env } });

try {
    run('npm --prefix frontend-client install --include=dev --no-audit --no-fund');
    run('npm --prefix frontend-client run build', { NODE_ENV: 'production' });
} catch (err) {
    console.warn('[stigmat] Build-ul frontend-ului nu a mers la instalare; serverul îl va face la pornire.', err.message);
}
