import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

it('the demo page markup works with the demo entry point', async () => {
    const html = readFileSync(resolve('demo/index.html'), 'utf8');
    document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)![1]!;

    await import('../demo/main');
    await tick();
    await tick();

    expect(document.querySelector('output')!.textContent).toBe('0 / 20');

    const panels = [...document.querySelectorAll<HTMLElement>('.panel')];
    expect(panels.map((panel) => panel.hidden)).toEqual([false, true]);

    document.querySelectorAll<HTMLButtonElement>('[data-tabs-index-param]')[1]!.click();
    await tick();
    expect(panels.map((panel) => panel.hidden)).toEqual([true, false]);

    const textarea = document.querySelector('textarea')!;
    textarea.value = 'x'.repeat(25);
    textarea.dispatchEvent(new Event('input'));

    expect(document.querySelector('[data-controller="counter"]')!.classList.contains('over')).toBe(true);
    expect(document.querySelector('#log')!.textContent).toContain('counter:over');
});
