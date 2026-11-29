import { Controller } from '@hotwired/stimulus';
import { typedValue } from '../src/typed-controller';
import { WatchedController } from '../src/watched-controller';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
const assertType = <_ extends true>() => undefined;

class Panel extends Controller {
    open(): void {}
}
class Status extends Controller {}

export class Watching extends WatchedController({
    element: HTMLFormElement,
    targets: { input: HTMLTextAreaElement, save: HTMLButtonElement },
    values: { max: Number, ids: typedValue<number[]>(Array), label: 'x' },
    classes: ['over'],
    outlets: { panel: Panel, 'user-status': Status },
}) {
    connect(): void {
        // The C0 members are all there.
        assertType<Equal<typeof this.element, HTMLFormElement>>();
        assertType<Equal<typeof this.inputTarget, HTMLTextAreaElement>>();
        assertType<Equal<typeof this.maxValue, number>>();
        assertType<Equal<typeof this.overClass, string>>();
        assertType<Equal<typeof this.panelOutlet, Panel>>();

        this.watchValue('max', (value, previous) => {
            assertType<Equal<typeof value, number>>();
            assertType<Equal<typeof previous, number>>();
        });
        this.watchValue(
            'max',
            (value, previous) => {
                assertType<Equal<typeof value, number>>();
                assertType<Equal<typeof previous, number | undefined>>();
            },
            { immediate: true },
        );
        this.watchValue(
            'max',
            (_, previous) => {
                assertType<Equal<typeof previous, number>>();
            },
            { immediate: false },
        );
        this.watchValue('ids', (value) => {
            assertType<Equal<typeof value, number[]>>();
        });
        this.watchValue('label', (value) => {
            assertType<Equal<typeof value, string>>();
        });

        this.watchTarget('save', {
            connected: (button) => assertType<Equal<typeof button, HTMLButtonElement>>(),
            disconnected: (button) => assertType<Equal<typeof button, HTMLButtonElement>>(),
        });
        this.watchTarget('input', {}, { immediate: false });

        this.watchOutlet('panel', {
            connected: (outlet, element) => {
                assertType<Equal<typeof outlet, Panel>>();
                assertType<Equal<typeof element, Element>>();
                outlet.open();
            },
            disconnected: (outlet) => assertType<Equal<typeof outlet, Panel>>(),
        });
        this.watchOutlet('user-status', { connected: (outlet) => assertType<Equal<typeof outlet, Status>>() });

        // A watcher may ignore its arguments.
        this.watchValue('max', () => undefined);
    }

    misuse(): void {
        // @ts-expect-error unknown value
        this.watchValue('mx', () => undefined);
        // @ts-expect-error unknown target
        this.watchTarget('inptu', {});
        // @ts-expect-error unknown outlet
        this.watchOutlet('pannel', {});
        // @ts-expect-error outlets are watched by identifier, not by member name
        this.watchOutlet('userStatus', {});
        // @ts-expect-error the value is a number
        this.watchValue('max', (value) => value.toUpperCase());
        // @ts-expect-error the value is a number[]
        this.watchValue('ids', (value: string[]) => value);
        // @ts-expect-error the target is a button
        this.watchTarget('save', { connected: (button) => button.selectionStart });
        // @ts-expect-error the outlet is a Panel
        this.watchOutlet('panel', { connected: (outlet) => outlet.close() });
        // @ts-expect-error unknown handler
        this.watchTarget('save', { added: () => undefined });
        // @ts-expect-error unknown option
        this.watchValue('max', () => undefined, { once: true });
        // @ts-expect-error the signal comes with withSignal() only
        this.signal;
    }
}

const asController: Controller<HTMLFormElement> = null as unknown as Watching;
void asController;
