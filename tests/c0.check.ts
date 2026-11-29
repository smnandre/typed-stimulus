import { Controller } from '@hotwired/stimulus';
import { type ActionEvent, TypedController, typedValue } from '../src/typed-controller';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
const assertType = <_ extends true>() => undefined;

class Panel extends Controller {
    open(): void {}
}
class Status extends Controller {}

// Every member Stimulus generates from targets, values and classes.
export class Members extends TypedController({
    targets: { input: HTMLTextAreaElement, save: HTMLButtonElement },
    values: { max: Number },
    classes: ['over'],
}) {
    check(): void {
        assertType<Equal<typeof this.inputTarget, HTMLTextAreaElement>>();
        assertType<Equal<typeof this.inputTargets, HTMLTextAreaElement[]>>();
        assertType<Equal<typeof this.hasInputTarget, boolean>>();
        assertType<Equal<typeof this.saveTarget, HTMLButtonElement>>();
        assertType<Equal<typeof this.maxValue, number>>();
        assertType<Equal<typeof this.hasMaxValue, boolean>>();
        assertType<Equal<typeof this.overClass, string>>();
        assertType<Equal<typeof this.overClasses, string[]>>();
        assertType<Equal<typeof this.hasOverClass, boolean>>();
        assertType<Equal<typeof this.element, Element>>();

        this.maxValue = 3;
        this.dispatch('changed', { detail: { max: this.maxValue } });
    }

    misuse(): void {
        // @ts-expect-error unknown target
        this.nopeTarget;
        // @ts-expect-error unknown value
        this.nopeValue;
        // @ts-expect-error unknown class
        this.nopeClass;
        // @ts-expect-error a number value
        this.maxValue = 'three';
        // @ts-expect-error targets are read-only
        this.inputTarget = document.createElement('textarea');
        // @ts-expect-error has* members are read-only
        this.hasMaxValue = true;
        // @ts-expect-error classes are read-only
        this.overClass = 'x';
        // @ts-expect-error the target is a textarea, not a select
        this.inputTarget.selectedIndex;
        // @ts-expect-error no watchers without WatchedController()
        this.watchValue('max', () => undefined);
        // @ts-expect-error no signal without withSignal()
        this.signal;
    }
}

// Every value definition form.
export class Values extends TypedController({
    values: {
        count: 280,
        title: 'hello',
        enabled: false,
        tags: ['a', 'b'],
        empty: [],
        number: Number,
        string: String,
        boolean: Boolean,
        array: Array,
        object: Object,
        step: { type: Number, default: 10 },
        label: { default: 'x' },
        typeOnly: { type: Boolean },
        list: { type: Array, default: ['a'] },
        emptyList: { type: Array, default: [] },
        config: { type: Object, default: { id: 1, name: 'a' } },
        emptyConfig: { type: Object, default: {} },
        ids: typedValue<number[]>(Array),
        point: typedValue<{ x: number; y: number }>(Object),
        limit: typedValue<1 | 2 | 3>(Number, 2),
    },
}) {
    check(): void {
        assertType<Equal<typeof this.countValue, number>>();
        assertType<Equal<typeof this.titleValue, string>>();
        assertType<Equal<typeof this.enabledValue, boolean>>();
        assertType<Equal<typeof this.tagsValue, string[]>>();
        assertType<Equal<typeof this.emptyValue, unknown[]>>();
        assertType<Equal<typeof this.numberValue, number>>();
        assertType<Equal<typeof this.stringValue, string>>();
        assertType<Equal<typeof this.booleanValue, boolean>>();
        assertType<Equal<typeof this.arrayValue, unknown[]>>();
        assertType<Equal<typeof this.objectValue, Record<string, unknown>>>();
        assertType<Equal<typeof this.stepValue, number>>();
        assertType<Equal<typeof this.labelValue, string>>();
        assertType<Equal<typeof this.typeOnlyValue, boolean>>();
        assertType<Equal<typeof this.listValue, string[]>>();
        assertType<Equal<typeof this.emptyListValue, unknown[]>>();
        assertType<Equal<typeof this.configValue, { id: number; name: string }>>();
        assertType<Equal<typeof this.emptyConfigValue, Record<string, unknown>>>();
        assertType<Equal<typeof this.idsValue, number[]>>();
        assertType<Equal<typeof this.pointValue, { x: number; y: number }>>();
        assertType<Equal<typeof this.limitValue, 1 | 2 | 3>>();

        // A literal default gives the widened type, so other values of that type are accepted.
        this.countValue = 3;
        this.titleValue = 'other';
        this.configValue = { id: 2, name: 'b' };

        // @ts-expect-error a number default rejects a string
        this.countValue = 'many';
        // @ts-expect-error the element type comes from typedValue
        this.idsValue = ['a'];
        // @ts-expect-error the union comes from typedValue
        this.limitValue = 4;
        // @ts-expect-error the shape comes from the default
        this.configValue = { id: 'x', name: 'b' };
    }
}

// typedValue() checks its default against its type argument.
// @ts-expect-error the default must match the type argument
typedValue<number[]>(Array, ['a']);
// @ts-expect-error the type must be a Stimulus value constructor
typedValue<Date>(Date);

// Every outlet member, with camelized identifiers.
export class Outlets extends TypedController({
    outlets: { panel: Panel, 'user-status': Status, 'admin--user_card': Status },
}) {
    check(): void {
        assertType<Equal<typeof this.panelOutlet, Panel>>();
        assertType<Equal<typeof this.panelOutlets, Panel[]>>();
        assertType<Equal<typeof this.panelOutletElement, Element>>();
        assertType<Equal<typeof this.panelOutletElements, Element[]>>();
        assertType<Equal<typeof this.hasPanelOutlet, boolean>>();
        assertType<Equal<typeof this.userStatusOutlet, Status>>();
        assertType<Equal<typeof this.hasUserStatusOutlet, boolean>>();
        assertType<Equal<typeof this.adminUserCardOutlet, Status>>();
        assertType<Equal<typeof this.hasAdminUserCardOutlet, boolean>>();

        this.panelOutlet.open();

        // @ts-expect-error the dashed identifier is camelized in member names
        this['user-statusOutlet'];
        // @ts-expect-error unknown outlet
        this.nopeOutlet;
        // @ts-expect-error Panel has no such method
        this.panelOutlet.close();
    }
}

// The root element type.
export class Form extends TypedController({ element: HTMLFormElement }) {
    check(): void {
        assertType<Equal<typeof this.element, HTMLFormElement>>();
        this.element.reset();
    }
}

export class Canvas extends TypedController({ element: HTMLCanvasElement }) {
    check(): void {
        assertType<Equal<typeof this.element, HTMLCanvasElement>>();
        // @ts-expect-error a canvas has no form elements
        this.element.elements;
    }
}

// Action params.
export class Params extends TypedController() {
    add(event: ActionEvent<{ step: number }, MouseEvent>): void {
        assertType<Equal<typeof event.params.step, number>>();
        event.clientX;
        // @ts-expect-error unknown param
        event.params.nope;
    }

    any(event: ActionEvent): void {
        assertType<Equal<typeof event.params, Record<string, unknown>>>();
        assertType<Equal<typeof event, Event & { params: Record<string, unknown> }>>();
    }
}

// The definition object is checked.
// @ts-expect-error targets map names to element constructors, not a list of names
TypedController({ targets: ['input'] });
// @ts-expect-error a target must be an element constructor
TypedController({ targets: { input: Date } });
// @ts-expect-error an outlet must be a controller class
TypedController({ outlets: { panel: HTMLElement } });
// @ts-expect-error classes are a list of names
TypedController({ classes: { over: true } });
// @ts-expect-error the element must be an element constructor
TypedController({ element: Date });
// @ts-expect-error unknown key
TypedController({ target: { input: HTMLInputElement } });

// The built class is a Stimulus controller.
const asController: Controller = null as unknown as Members;
const asFormController: Controller<HTMLFormElement> = null as unknown as Form;
void asController, asFormController;
