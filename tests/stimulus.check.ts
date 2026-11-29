import { Controller as Original } from '@hotwired/stimulus';
import { Controller } from '../src/stimulus';

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
const assertType = <_ extends true>() => undefined;

export class Plain extends Controller {
    static targets = ['input'];
    declare readonly inputTarget: HTMLInputElement;

    connect(): void {
        assertType<Equal<typeof this.element, Element>>();
        this.inputTarget.focus();
        this.dispatch('ready');
    }
}

export class PlainForm extends Controller<HTMLFormElement> {
    connect(): void {
        assertType<Equal<typeof this.element, HTMLFormElement>>();
    }
}

export class Popover extends Controller {
    close(): void {}
}

export class Typed extends Controller({
    element: HTMLFormElement,
    targets: { input: HTMLTextAreaElement },
    values: { max: Number, label: 'none' },
    classes: ['over'],
    outlets: { popover: Popover },
}) {
    connect(): void {
        assertType<Equal<typeof this.element, HTMLFormElement>>();
        assertType<Equal<typeof this.inputTarget, HTMLTextAreaElement>>();
        assertType<Equal<typeof this.maxValue, number>>();
        assertType<Equal<typeof this.labelValue, string>>();
        assertType<Equal<typeof this.overClass, string>>();
        assertType<Equal<typeof this.popoverOutlet, Popover>>();
        this.popoverOutlet.close();
        this.maxValue = 4;

        // @ts-expect-error misspelled target
        this.inptTarget;
        // @ts-expect-error a number value
        this.maxValue = '4';
        // @ts-expect-error unknown method on the outlet
        this.popoverOutlet.open();
    }
}

export class Empty extends Controller() {}

// Controller is also a type, and both exports are interchangeable.
const typed: Controller = null as unknown as Typed;
const form: Controller<HTMLFormElement> = null as unknown as PlainForm;
const original: Original = null as unknown as Plain;
const fromOriginal: Controller = null as unknown as Original;
void typed, form, original, fromOriginal;

// @ts-expect-error targets must map names to element constructors
Controller({ targets: ['input'] });
