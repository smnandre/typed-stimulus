# typed-stimulus

Typed Stimulus controllers on top of stock Stimulus 3.2. A prototype, written to discuss typing Stimulus controllers separately from any change of runtime.

A controller extends a class built from a definition object. Stimulus does all the work, and TypeScript types every member Stimulus generates:

```ts
import { TypedController } from '@symfony/stimulus-typed';

export default class extends TypedController({
    targets: { input: HTMLTextAreaElement, count: HTMLOutputElement },
    values: { max: Number },
    classes: ['over'],
}) {
    update(): void {
        const length = this.inputTarget.value.length;                    // HTMLTextAreaElement

        this.countTarget.textContent = `${length} / ${this.maxValue}`;   // number
        this.element.classList.toggle(this.overClass, length > this.maxValue);
    }
}
```

`@symfony/stimulus-typed` is a placeholder package name. In this repository, the code lives in `src/`.

## Three independent pieces

| Piece | Export | File | Size (minified, gzipped) | What it adds |
| --- | --- | --- | --- | --- |
| C0 | `TypedController()` | `src/typed-controller.ts` | 223 bytes | typed members for targets, values, classes, outlets and the element. Its runtime only fills the static `targets`, `values`, `classes` and `outlets` that Stimulus reads |
| C1 | `WatchedController()` | `src/watched-controller.ts` | 714 bytes, C0 included | C0, plus checked callbacks: `watchValue()`, `watchTarget()`, `watchOutlet()` |
| C2 | `withSignal()` | `src/signal-controller.ts` | 218 bytes | `this.signal`, on any controller class, typed or not |

C0 is the proposal. C1 and C2 are optional, and C2 does not depend on typing at all.

## Who changes what

The examples use the same markup in every case:

```html
<div data-controller="counter" data-counter-max-value="280" data-counter-over-class="text-red-600">
    <textarea data-counter-target="input" data-action="input->counter#update"></textarea>
    <output data-counter-target="count"></output>
</div>
```

### JavaScript controllers (AssetMapper, or any setup without TypeScript)

Nothing changes. No package to install, no new import, no extra file loaded in the browser.

```js
import { Controller } from '@hotwired/stimulus';

export default class extends Controller {
    static targets = ['input', 'count'];
    static values = { max: Number };
    static classes = ['over'];

    update() {
        const length = this.inputTarget.value.length;

        this.countTarget.textContent = `${length} / ${this.maxValue}`;
        this.element.classList.toggle(this.overClass, length > this.maxValue);
    }
}
```

### TypeScript controllers with AssetMapper

Today, each generated member needs a `declare` line:

```ts
import { Controller } from '@hotwired/stimulus';

export default class extends Controller {
    static targets = ['input', 'count'];
    static values = { max: Number };
    static classes = ['over'];

    declare readonly inputTarget: HTMLTextAreaElement;
    declare readonly countTarget: HTMLOutputElement;
    declare maxValue: number;
    declare readonly overClass: string;

    // ...
}
```

With C0, the definition object replaces the `static` arrays and the `declare` lines, and the body does not change:

```ts
import { TypedController } from '@symfony/stimulus-typed';

export default class extends TypedController({
    targets: { input: HTMLTextAreaElement, count: HTMLOutputElement },
    values: { max: Number },
    classes: ['over'],
}) {
    // ...
}
```

```sh
php bin/console importmap:require @symfony/stimulus-typed
```

- The browser loads one more module of about 220 bytes gzipped.
- `sensiolabs/typescript-bundle` compiles `.ts` files with SWC, which removes types without checking them. Type errors show up in the editor, or in CI with `tsc --noEmit`. This is already the case today with `declare`.
- `importmap:require` downloads the JavaScript only. For the editor to see the types, the `.d.ts` files must be reachable: install the package as an npm dev dependency, or ship it in a Composer bundle with its `.d.ts`, as StimulusBundle already does.
- Controllers that do not need typing keep `import { Controller } from '@hotwired/stimulus'`.

### TypeScript controllers with Encore

The controller file is the same as with AssetMapper.

```sh
npm install @symfony/stimulus-typed
```

```js
// webpack.config.js
Encore.enableTypeScriptLoader();
```

- The package is bundled into the application script: no extra file, no extra request.
- `ts-loader` checks types during the build, so a type error fails the build (unless `transpileOnly` is set).
- Controllers that do not need typing keep `import { Controller } from '@hotwired/stimulus'`.

### Checked callbacks (C1)

TypeScript cannot check the names or parameters of hand-written Stimulus callbacks such as `maxValueChanged(value, previous)`: a subclass method cannot override a member declared through a mapped type (TS2425). `WatchedController()` takes the same definition and adds checked alternatives:

```ts
import { WatchedController } from '@symfony/stimulus-typed/watched';

export default class extends WatchedController({
    targets: { input: HTMLTextAreaElement, count: HTMLOutputElement },
    values: { max: Number },
    outlets: { 'ui--popover': PopoverController },
}) {
    connect(): void {
        this.watchValue('max', (value, previous) => this.update(), { immediate: true });   // value: number
        this.watchTarget('input', { connected: (input) => input.focus() });                // input: HTMLTextAreaElement
        this.watchOutlet('ui--popover', { connected: (popover) => popover.close() });     // popover: PopoverController
    }
}
```

- Watchers are added in `connect()` or later, and dropped at disconnect. A watcher added earlier throws, and Stimulus reports it through `handleError`.
- `watchValue()` waits for the next change, and `previous` is typed `T`. With `{ immediate: true }` it also runs now with the current value, and `previous` is typed `T | undefined`. Several changes in the same task give one call, as in Stimulus.
- `watchTarget()` and `watchOutlet()` report the elements already present (unless `{ immediate: false }`), then the arrivals and departures, including the targets that leave with the controller.
- A value with neither a watcher nor a hand-written callback is never parsed, as in Stimulus: invalid JSON in it does not block the connection.
- A hand-written callback of the same name and the watchers both run, the callback first.
- A watcher that throws is reported through `handleError`, and the other watchers still run.

### Signal (C2)

`withSignal(Base)` adds `this.signal`, an `AbortSignal` aborted at disconnect and renewed at the next connect. It works on any controller class, from JavaScript too:

```js
import { Controller } from '@hotwired/stimulus';
import { withSignal } from '@symfony/stimulus-typed/signal';

export default class extends withSignal(Controller) {
    connect() {
        window.addEventListener('resize', () => this.layout(), { signal: this.signal });
    }
    // no disconnect() needed: the listener is removed at disconnect
}
```

It also wraps typed classes: `withSignal(TypedController({...}))`, `withSignal(WatchedController({...}))`.

- The signal is usable from `initialize()` on.
- It is aborted even when `disconnect()` has no `super` call, is an arrow function property, or throws, and when a callback run by Stimulus during the disconnect throws.
- It stays aborted until the next connect, so an `async connect()` that resumes after the element left gets an aborted signal.

### One import or two

The typed function can ship in two ways. Neither changes anything for JavaScript users.

A separate package: typed controllers import `TypedController`, untyped ones keep importing Stimulus.

```ts
import { TypedController } from '@symfony/stimulus-typed';
import { Controller } from '@hotwired/stimulus';

class Counter extends TypedController({ targets: { input: HTMLTextAreaElement } }) {}
class Legacy extends Controller {}
```

A single entry point: `src/stimulus.ts` re-exports Stimulus, and its `Controller` is both the Stimulus class (when extended) and `TypedController()` (when called), through a `Proxy`.

```ts
import { Controller } from '@symfony/stimulus';

class Counter extends Controller({ targets: { input: HTMLTextAreaElement } }) {}
class Legacy extends Controller {}
class Form extends Controller<HTMLFormElement> {}
```

A plain function exported as `Controller` is not an option: `class Legacy extends Controller` would stop compiling.

## What is typed

For a target `input`, a value `max`, a class `over` and an outlet `user-status`:

| Member | Type |
| --- | --- |
| `inputTarget`, `inputTargets`, `hasInputTarget` | `HTMLTextAreaElement`, `HTMLTextAreaElement[]`, `boolean` |
| `maxValue` (read and write), `hasMaxValue` | `number`, `boolean` |
| `overClass`, `overClasses`, `hasOverClass` | `string`, `string[]`, `boolean` |
| `userStatusOutlet`, `userStatusOutlets` | the outlet controller class, an array of it |
| `userStatusOutletElement`, `userStatusOutletElements` | `Element`, `Element[]` |
| `hasUserStatusOutlet` | `boolean` |
| `element` | `Element`, or the constructor given as `element: HTMLFormElement` |
| `event.params` | the type given to `ActionEvent<Params>` |

Value types come from the constructor (`Number`), from the default (`280` gives `number`, `{ type: Array, default: ['a'] }` gives `string[]`), or from `typedValue<T>()` (`typedValue<1 | 2 | 3>(Number, 1)`).

## Limits

- Element types and action params are declarations about the markup. The runtime does not verify them.
- Names and parameters of hand-written callbacks (`maxValueChanged`) are not checked. C1's watchers are.
- Targets, values, classes and outlets added by a subclass with `static` declarations work at runtime, but are not typed.
- C1 and C2 wrap the `connect()` and `disconnect()` methods of the Stimulus `Context`. C0 does not touch the lifecycle. These methods are public in the Stimulus typings, but a major Stimulus release could change them.
- TypeScript 5 or later is required (`const` type parameters).
- Tests run in jsdom, not in a real browser yet.

## Run it

```sh
npm install
npm run check       # runtime tests, type tests, expected errors in plain JavaScript, demo bundle
npm run coverage    # coverage of src/
npm run mutations   # breaks the sources one piece at a time and expects the tests to fail
npm run demo        # demo page on http://localhost:8000
```

- **Runtime tests:** 74, with Vitest and jsdom, against the real Stimulus 3.2.2. One file per piece: `tests/c0.test.ts`, `tests/c1.test.ts`, `tests/c2.test.ts`.
- **Type tests:** compiled with `tsc --strict`, one file per piece: `tests/c0.check.ts`, `tests/c1.check.ts`, `tests/c2.check.ts`. `assertType<Equal<A, B>>()` checks exact types, and each `// @ts-expect-error` checks that a misuse is rejected.
- **Coverage:** 100% of statements, branches, functions and lines of `src/`.
- **Mutations:** 59 mutants (24 that break behavior, 35 that break types), all killed.
