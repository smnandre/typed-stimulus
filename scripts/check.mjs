import { spawnSync } from 'node:child_process';

const run = (command, args) =>
    spawnSync('npx', ['--no-install', command, ...args], { encoding: 'utf8' });

const steps = [
    {
        name: 'unit tests (vitest)',
        run: () => run('vitest', ['run']),
        passes: (result) => result.status === 0,
    },
    {
        name: 'type checks (tsc)',
        run: () => run('tsc', ['--noEmit', '-p', 'tsconfig.json']),
        passes: (result) => result.status === 0,
    },
    {
        name: 'plain JS errors are reported (tsc, 3 expected)',
        run: () => run('tsc', ['--noEmit', '-p', 'tsconfig.js-error.json']),
        passes: (result) =>
            result.status !== 0 && ['TS2345', 'TS2339', 'TS2322'].every((code) => result.stdout.includes(code)),
    },
    {
        name: 'demo bundle (esbuild)',
        run: () => run('esbuild', ['demo/main.ts', '--bundle', '--outdir=demo/dist', '--log-level=warning']),
        passes: (result) => result.status === 0,
    },
];

let failed = 0;

for (const step of steps) {
    const result = step.run();
    const ok = step.passes(result);
    console.log(`${ok ? 'ok  ' : 'FAIL'}  ${step.name}`);
    if (!ok) {
        failed += 1;
        console.log(`${result.stdout}${result.stderr}`);
    }
}

console.log(failed === 0 ? '\nAll checks passed.' : `\n${failed} check(s) failed.`);
process.exit(failed === 0 ? 0 : 1);
