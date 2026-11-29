import { Application, Controller } from '@hotwired/stimulus';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { withSignal } from '../src/signal-controller';
import { TypedController } from '../src/typed-controller';
import { WatchedController } from '../src/watched-controller';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

let application: Application;
let errors: string[];

beforeEach(() => {
    errors = [];
    application = Application.start();
    application.handleError = (_, message) => {
        errors.push(message);
    };
});

afterEach(() => {
    application.stop();
    document.body.innerHTML = '';
});

const render = async (html: string): Promise<HTMLElement> => {
    document.body.innerHTML = html;
    await tick();
    return document.querySelector<HTMLElement>('[data-controller]')!;
};

const reconnect = async (element: HTMLElement): Promise<void> => {
    element.remove();
    await tick();
    document.body.append(element);
    await tick();
};

// jsdom still adds a listener given an aborted signal (browsers do not, per the DOM spec), so these tests check
// the signal itself rather than the listeners attached with it.
describe('this.signal', () => {
    it('is active while connected and aborted at disconnect, without any super call', async () => {
        const signals: AbortSignal[] = [];
        application.register(
            'x',
            class extends withSignal(Controller) {
                connect(): void {
                    signals.push(this.signal);
                }
                disconnect(): void {}
            },
        );
        await render('<div data-controller="x"></div>');
        const whileConnected = signals[0]!.aborted;

        document.body.innerHTML = '';
        await tick();

        expect([whileConnected, signals[0]!.aborted]).toEqual([false, true]);
    });

    it('runs abort listeners at disconnect', async () => {
        const aborted = vi.fn();
        application.register(
            'x',
            class extends withSignal(Controller) {
                connect(): void {
                    this.signal.addEventListener('abort', aborted);
                }
            },
        );
        await render('<div data-controller="x"></div>');

        document.body.innerHTML = '';
        await tick();

        expect(aborted).toHaveBeenCalledTimes(1);
    });

    it('stays aborted after disconnect, so a task resuming later gets an aborted signal', async () => {
        let resumed: AbortSignal | undefined;
        let resume!: () => void;
        application.register(
            'x',
            class extends withSignal(Controller) {
                async connect(): Promise<void> {
                    await new Promise<void>((resolve) => (resume = resolve));
                    resumed = this.signal;
                }
            },
        );
        await render('<div data-controller="x"></div>');

        document.body.innerHTML = '';
        await tick();
        resume();
        await tick();

        expect(resumed!.aborted).toBe(true);
    });

    it('is renewed at the next connect', async () => {
        const signals: AbortSignal[] = [];
        application.register(
            'x',
            class extends withSignal(Controller) {
                connect(): void {
                    signals.push(this.signal);
                }
            },
        );
        const element = await render('<div data-controller="x"></div>');

        await reconnect(element);

        expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
        expect(signals[0]).not.toBe(signals[1]);
    });

    it('is usable in initialize() and aborted at the first disconnect', async () => {
        let early: AbortSignal | undefined;
        application.register(
            'x',
            class extends withSignal(Controller) {
                initialize(): void {
                    early = this.signal;
                }
            },
        );
        await render('<div data-controller="x"></div>');
        const whileConnected = early!.aborted;

        document.body.innerHTML = '';
        await tick();

        expect([whileConnected, early!.aborted]).toEqual([false, true]);
    });

    it('is aborted when disconnect is an arrow function property', async () => {
        let signal: AbortSignal | undefined;
        application.register(
            'x',
            class extends withSignal(Controller) {
                connect(): void {
                    signal = this.signal;
                }
                disconnect = (): void => {};
            },
        );
        await render('<div data-controller="x"></div>');

        document.body.innerHTML = '';
        await tick();

        expect(signal!.aborted).toBe(true);
    });

    it('is aborted when disconnect() throws, and the error still reaches handleError', async () => {
        let signal: AbortSignal | undefined;
        application.register(
            'x',
            class extends withSignal(Controller) {
                connect(): void {
                    signal = this.signal;
                }
                disconnect(): void {
                    throw new Error('boom');
                }
            },
        );
        await render('<div data-controller="x"></div>');

        document.body.innerHTML = '';
        await tick();

        expect(signal!.aborted).toBe(true);
        expect(errors).toEqual(['Error disconnecting controller']);
    });

    it('is aborted when a targetDisconnected() callback throws during disconnect', async () => {
        // Stimulus catches errors from disconnect(), but not from the callbacks its observers run afterwards.
        let signal: AbortSignal | undefined;
        application.register(
            'x',
            class extends withSignal(Controller) {
                static targets = ['item'];
                connect(): void {
                    signal = this.signal;
                }
                itemTargetDisconnected(): void {
                    throw new Error('boom');
                }
            },
        );
        await render('<div data-controller="x"><b data-x-target="item"></b></div>');
        const uncaught: string[] = [];
        const onError = (event: ErrorEvent) => {
            event.preventDefault();
            uncaught.push(event.error.message);
        };
        window.addEventListener('error', onError);

        document.body.innerHTML = '';
        await tick();
        window.removeEventListener('error', onError);

        expect(uncaught).toEqual(['boom']);
        expect(signal!.aborted).toBe(true);
    });

    it('is one signal per instance', async () => {
        const signals: AbortSignal[] = [];
        application.register(
            'x',
            class extends withSignal(Controller) {
                connect(): void {
                    signals.push(this.signal);
                }
            },
        );
        await render('<div id="a" data-controller="x"></div><div id="b" data-controller="x"></div>');

        document.querySelector('#a')!.remove();
        await tick();

        expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
    });
});

describe('withSignal() on other controller classes', () => {
    it('keeps the members of a TypedController() class', async () => {
        let seen: [number, boolean] | undefined;
        application.register(
            'x',
            class extends withSignal(TypedController({ values: { max: Number } })) {
                connect(): void {
                    seen = [this.maxValue, this.signal.aborted];
                }
            },
        );
        await render('<div data-controller="x" data-x-max-value="5"></div>');

        expect(seen).toEqual([5, false]);
    });

    it('keeps the watchers of a WatchedController() class, and cleans both up after a throwing disconnect()', async () => {
        const calls = vi.fn();
        const signals: AbortSignal[] = [];
        application.register(
            'x',
            class extends withSignal(WatchedController({ values: { n: Number } })) {
                connect(): void {
                    signals.push(this.signal);
                    this.watchValue('n', calls);
                }
                disconnect(): void {
                    throw new Error('boom');
                }
            },
        );
        const element = await render('<div data-controller="x"></div>');

        await reconnect(element);
        element.setAttribute('data-x-n-value', '1');
        await tick();

        expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
        expect(calls).toHaveBeenCalledTimes(1);
    });

    it('keeps static declarations and subclassing', async () => {
        class Base extends withSignal(Controller) {
            static targets = ['item'];
            declare readonly itemTargets: HTMLElement[];
        }

        let seen: [number, boolean] | undefined;

        class Child extends Base {
            connect(): void {
                seen = [this.itemTargets.length, this.signal.aborted];
            }
        }

        application.register('x', Child);
        await render('<div data-controller="x"><b data-x-target="item"></b><b data-x-target="item"></b></div>');

        expect(seen).toEqual([2, false]);
        expect(application.getControllerForElementAndIdentifier(document.querySelector('div')!, 'x')).toBeInstanceOf(
            Controller,
        );
    });
});
