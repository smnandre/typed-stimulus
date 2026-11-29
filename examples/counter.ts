import { withSignal } from '../src/signal-controller';
import type { ActionEvent } from '../src/typed-controller';
import { WatchedController } from '../src/watched-controller';

/**
 * Character counter: targets, a value with a default, a CSS class, an action
 * with params, a watcher, an abort signal and a dispatched event.
 *
 * <div data-controller="counter" data-counter-max-value="20" data-counter-over-class="over">
 *     <textarea data-counter-target="input"></textarea>
 *     <output data-counter-target="count"></output>
 *     <button data-action="counter#setMax" data-counter-max-param="50">50</button>
 * </div>
 */
export class CounterController extends withSignal(
    WatchedController({
        targets: { input: HTMLTextAreaElement, count: HTMLOutputElement },
        values: { max: { type: Number, default: 140 } },
        classes: ['over'],
    }),
) {
    connect(): void {
        this.watchValue('max', () => this.update(), { immediate: true });
        this.inputTarget.addEventListener('input', () => this.update(), { signal: this.signal });
    }

    setMax(event: ActionEvent<{ max: number }>): void {
        this.maxValue = event.params.max;
    }

    private update(): void {
        const length = this.inputTarget.value.length;
        const over = length > this.maxValue;

        this.countTarget.textContent = `${length} / ${this.maxValue}`;
        this.element.classList.toggle(this.overClass, over);

        if (over) {
            this.dispatch('over', { detail: { length, max: this.maxValue } });
        }
    }
}
