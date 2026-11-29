import { type Context, Controller } from '@hotwired/stimulus';

type ControllerClass = new (...args: any[]) => Controller;

/**
 * Adds `this.signal` to a controller class: an AbortSignal aborted at disconnect, renewed at the next connect.
 * Works on any controller class: Controller, TypedController(...) or WatchedController(...).
 */
export function withSignal<B extends ControllerClass>(Base: B): B & (new (...args: any[]) => { readonly signal: AbortSignal }) {
    return class extends Base {
        #abort = new AbortController();

        constructor(...args: any[]) {
            super(...args);
            // The context is wrapped rather than the controller, so that a disconnect() written in a subclass,
            // without super, as an arrow function property, or throwing, still aborts the signal.
            const context: Context = this.context;
            const { connect, disconnect } = context;
            context.connect = () => {
                if (this.#abort.signal.aborted) {
                    this.#abort = new AbortController();
                }
                connect.call(context);
            };
            context.disconnect = () => {
                try {
                    disconnect.call(context);
                } finally {
                    this.#abort.abort();
                }
            };
        }

        get signal(): AbortSignal {
            return this.#abort.signal;
        }
    };
}
