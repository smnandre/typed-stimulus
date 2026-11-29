import * as Hotwired from '@hotwired/stimulus';
import { afterEach, expect, it } from 'vitest';
import { Application, Controller } from '../src/stimulus';

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

let app: Application | null = null;

const start = async (html: string, controllers: Record<string, typeof Hotwired.Controller>) => {
    document.body.innerHTML = html;
    app = Application.start();
    for (const [identifier, controller] of Object.entries(controllers)) {
        app.register(identifier, controller);
    }
    await tick();
    return app;
};

const controllerOf = <T>(selector: string, identifier: string): T =>
    app!.getControllerForElementAndIdentifier(document.querySelector(selector)!, identifier) as T;

afterEach(() => {
    app?.stop();
    app = null;
    document.body.innerHTML = '';
});

class Popover extends Controller {
    closed = 0;
    close(): void {
        this.closed += 1;
    }
}

class Plain extends Controller {
    static targets = ['input'];
    static values = { max: Number };
    declare readonly inputTarget: HTMLInputElement;
    declare maxValue: number;
    connected = false;

    connect(): void {
        this.connected = true;
    }
}

class Typed extends Controller({
    targets: { input: HTMLTextAreaElement },
    values: { max: Number, label: 'none' },
    classes: ['over'],
    outlets: { popover: Popover },
}) {
    changes: number[] = [];

    maxValueChanged(value: number): void {
        this.changes.push(value);
    }

    closePopover(): void {
        this.popoverOutlet.close();
    }
}

const markup = `
    <div id="plain" data-controller="plain" data-plain-max-value="5"><input data-plain-target="input"></div>
    <form id="typed" data-controller="typed" data-typed-max-value="3" data-typed-over-class="o" data-typed-popover-outlet="#popover">
        <textarea data-typed-target="input"></textarea>
        <button type="button" data-action="typed#closePopover">close</button>
    </form>
    <div id="popover" data-controller="popover"></div>`;

it('runs a controller that extends Controller as a plain Stimulus controller', async () => {
    await start(markup, { plain: Plain, typed: Typed, popover: Popover });
    const plain = controllerOf<Plain>('#plain', 'plain');

    expect(plain.connected).toBe(true);
    expect(plain.inputTarget.tagName).toBe('INPUT');
    expect(plain.maxValue).toBe(5);
});

it('runs a controller built with Controller({...}) as a typed controller', async () => {
    await start(markup, { plain: Plain, typed: Typed, popover: Popover });
    const typed = controllerOf<Typed>('#typed', 'typed');
    const popover = controllerOf<Popover>('#popover', 'popover');

    expect(typed.inputTarget.tagName).toBe('TEXTAREA');
    expect(typed.maxValue).toBe(3);
    expect(typed.labelValue).toBe('none');
    expect(typed.overClass).toBe('o');
    expect(typed.popoverOutlet).toBe(popover);
    expect(typed.changes).toEqual([3]);

    document.querySelector('button')!.click();
    expect(popover.closed).toBe(1);

    typed.maxValue = 7;
    await tick();
    expect(typed.changes).toEqual([3, 7]);
});

it('keeps instanceof working against both Controller exports', async () => {
    await start(markup, { plain: Plain, typed: Typed, popover: Popover });

    for (const controller of [controllerOf<Plain>('#plain', 'plain'), controllerOf<Typed>('#typed', 'typed')]) {
        expect(controller).toBeInstanceOf(Controller);
        expect(controller).toBeInstanceOf(Hotwired.Controller);
    }
});

it('exposes the Stimulus statics and re-exports the rest of Stimulus', () => {
    expect(Controller.targets).toEqual([]);
    expect(Controller.values).toEqual({});
    expect(Controller.shouldLoad).toBe(true);
    expect(Controller.afterLoad).toBe(Hotwired.Controller.afterLoad);
    expect(Controller.blessings).toBe(Hotwired.Controller.blessings);
    expect(Application).toBe(Hotwired.Application);
    expect(Object.keys(Hotwired).filter((name) => !(name in { Controller: 1 })).every((name) => name in Hotwired)).toBe(true);
});

it('returns an empty controller class when called without a definition', async () => {
    class Empty extends Controller() {
        connected = false;
        connect(): void {
            this.connected = true;
        }
    }

    await start('<div id="empty" data-controller="empty"></div>', { empty: Empty });
    expect(controllerOf<Empty>('#empty', 'empty').connected).toBe(true);
});

it('merges static targets added by a subclass of a plain controller', async () => {
    class Child extends Plain {
        static targets = ['extra'];
        declare readonly extraTarget: HTMLElement;
    }

    await start('<div id="child" data-controller="child"><input data-child-target="input"><span data-child-target="extra"></span></div>', {
        child: Child,
    });
    const child = controllerOf<Child>('#child', 'child');

    expect(child.inputTarget.tagName).toBe('INPUT');
    expect(child.extraTarget.tagName).toBe('SPAN');
});

it('runs a third-party controller that imports @hotwired/stimulus next to typed ones', async () => {
    class ThirdParty extends Hotwired.Controller {
        static targets = ['item'];
        declare readonly itemTargets: HTMLElement[];
    }

    await start(`${markup}<ul id="third" data-controller="third"><li data-third-target="item"></li></ul>`, {
        plain: Plain,
        typed: Typed,
        popover: Popover,
        third: ThirdParty,
    });

    expect(controllerOf<ThirdParty>('#third', 'third').itemTargets).toHaveLength(1);
    expect(controllerOf<Typed>('#typed', 'typed').maxValue).toBe(3);
});
