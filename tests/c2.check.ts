import { Controller } from '@hotwired/stimulus';
import { withSignal } from '../src/signal-controller';
import { TypedController } from '../src/typed-controller';
import { WatchedController } from '../src/watched-controller';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
const assertType = <_ extends true>() => undefined;

export class Plain extends withSignal(Controller) {
    static targets = ['input'];
    declare readonly inputTarget: HTMLInputElement;

    connect(): void {
        assertType<Equal<typeof this.signal, AbortSignal>>();
        assertType<Equal<typeof this.element, Element>>();
        window.addEventListener('resize', () => this.inputTarget.focus(), { signal: this.signal });
        this.dispatch('ready');
    }

    misuse(): void {
        // @ts-expect-error the signal is read-only
        this.signal = new AbortController().signal;
        // @ts-expect-error no watchers without WatchedController()
        this.watchValue('max', () => undefined);
    }
}

export class PlainForm extends withSignal(Controller<HTMLFormElement>) {
    connect(): void {
        assertType<Equal<typeof this.element, HTMLFormElement>>();
        assertType<Equal<typeof this.signal, AbortSignal>>();
    }
}

export class Typed extends withSignal(
    TypedController({ element: HTMLFormElement, targets: { input: HTMLTextAreaElement }, values: { max: Number } }),
) {
    connect(): void {
        assertType<Equal<typeof this.element, HTMLFormElement>>();
        assertType<Equal<typeof this.inputTarget, HTMLTextAreaElement>>();
        assertType<Equal<typeof this.maxValue, number>>();
        assertType<Equal<typeof this.signal, AbortSignal>>();
        // @ts-expect-error unknown target
        this.nopeTarget;
    }
}

export class Watched extends withSignal(WatchedController({ values: { max: Number } })) {
    connect(): void {
        assertType<Equal<typeof this.signal, AbortSignal>>();
        this.watchValue('max', (value) => assertType<Equal<typeof value, number>>());
        // @ts-expect-error unknown value
        this.watchValue('mx', () => undefined);
    }
}

// Only controller classes are accepted.
// @ts-expect-error not a controller class
withSignal(HTMLElement);
// @ts-expect-error not a class
withSignal({});

// The result is still a Stimulus controller.
const asController: Controller = null as unknown as Plain;
const asFormController: Controller<HTMLFormElement> = null as unknown as Typed;
void asController, asFormController;
