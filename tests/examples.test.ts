import { Application } from '@hotwired/stimulus';
import { afterEach, describe, expect, it } from 'vitest';
import { CounterController } from '../examples/counter';
import { PanelController, TabsController } from '../examples/tabs';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

let application: Application;

const boot = async (html: string): Promise<void> => {
    document.body.innerHTML = html;
    application = Application.start();
    application.register('counter', CounterController);
    application.register('panel', PanelController);
    application.register('tabs', TabsController);
    await tick();
};

afterEach(() => {
    application.stop();
});

describe('counter example', () => {
    const markup = `
        <div data-controller="counter" data-counter-max-value="5" data-counter-over-class="over">
            <textarea data-counter-target="input"></textarea>
            <output data-counter-target="count"></output>
            <button data-action="counter#setMax" data-counter-max-param="10"></button>
        </div>`;

    const type = (text: string): void => {
        const textarea = document.querySelector('textarea')!;
        textarea.value = text;
        textarea.dispatchEvent(new Event('input'));
    };

    it('renders the initial count from the value', async () => {
        await boot(markup);

        expect(document.querySelector('output')!.textContent).toBe('0 / 5');
    });

    it('toggles the class and dispatches an event past the limit', async () => {
        await boot(markup);
        const events: unknown[] = [];
        document.addEventListener('counter:over', (event) => events.push((event as CustomEvent).detail));

        type('abcdefg');

        expect(document.querySelector('[data-controller]')!.classList.contains('over')).toBe(true);
        expect(events).toEqual([{ length: 7, max: 5 }]);
    });

    it('uses the action param to change the limit', async () => {
        await boot(markup);
        type('abcdefg');

        document.querySelector('button')!.click();
        await tick();

        expect(document.querySelector('output')!.textContent).toBe('7 / 10');
        expect(document.querySelector('[data-controller]')!.classList.contains('over')).toBe(false);
    });

    it('falls back to the declared default when the attribute is absent', async () => {
        await boot(`<div data-controller="counter"><textarea data-counter-target="input"></textarea><output data-counter-target="count"></output></div>`);

        expect(document.querySelector('output')!.textContent).toBe('0 / 140');
    });
});

describe('tabs example', () => {
    const markup = `
        <div data-controller="tabs" data-tabs-panel-outlet=".panel">
            <button id="first" data-action="tabs#select" data-tabs-index-param="0"></button>
            <button id="second" data-action="tabs#select" data-tabs-index-param="1"></button>
        </div>
        <section class="panel" data-controller="panel">one</section>
        <section class="panel" data-controller="panel">two</section>`;

    const hiddenStates = (): boolean[] => [...document.querySelectorAll<HTMLElement>('.panel')].map((p) => p.hidden);

    it('opens only the active panel', async () => {
        await boot(markup);

        expect(hiddenStates()).toEqual([false, true]);
    });

    it('switches panels through the action param', async () => {
        await boot(markup);

        document.querySelector<HTMLButtonElement>('#second')!.click();
        await tick();

        expect(hiddenStates()).toEqual([true, false]);
    });

    it('re-renders when a new panel outlet connects', async () => {
        await boot(markup);

        const added = document.createElement('section');
        added.className = 'panel';
        added.setAttribute('data-controller', 'panel');
        document.body.append(added);
        await tick();
        await tick();

        expect(hiddenStates()).toEqual([false, true, true]);

        document.querySelector<HTMLButtonElement>('#first')!.click();
        document.querySelector<HTMLButtonElement>('#second')!.click();
        await tick();

        expect(hiddenStates()).toEqual([true, false, true]);
    });
});

describe('PanelController', () => {
    it('is hidden by default through the declared value default', async () => {
        await boot(`<section class="panel" data-controller="panel">x</section>`);

        expect(document.querySelector<HTMLElement>('.panel')!.hidden).toBe(true);
    });
});
