// Mutation check: breaks one piece of the sources at a time and expects the tests to fail.
// Runtime mutants must make Vitest fail; type mutants must make tsc fail. A surviving mutant is a gap in the tests.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const C0 = 'src/typed-controller.ts';
const C1 = 'src/watched-controller.ts';
const C2 = 'src/signal-controller.ts';
const ENTRY = 'src/stimulus.ts';

const runtime = [
    [C0, 'static targets = Object.keys(definition.targets ?? {});', 'static targets = [];'],
    [C0, 'static values = (definition.values ?? {}) as typeof Controller.values;', 'static values = {} as typeof Controller.values;'],
    [C0, 'static classes = (definition.classes ?? []) as unknown as string[];', 'static classes = [] as string[];'],
    [C0, 'static outlets = Object.keys(definition.outlets ?? {});', 'static outlets = [];'],
    [C0, 'defaultValue === undefined ? { type } : { type, default: defaultValue }', '{ type, default: defaultValue }'],
    [C0, '} = {}): TypedControllerClass', '}): TypedControllerClass'],
    [C1, 'this.#hooks = new Map();\n                connect.call(context);', 'connect.call(context);\n                this.#hooks = new Map();'],
    [C1, 'this.#hooks?.forEach((_, hook) => delete (this as any)[hook]);', ''],
    [C1, 'this.#hooks = null;\n', ''],
    [C1, 'try {\n                    disconnect.call(context);\n                } finally {', '{\n                    disconnect.call(context);\n                } {'],
    [C1, 'if (immediate) {\n                callback(', 'if (!immediate) {\n                callback('],
    [C1, '{ immediate = true }: WatchOptions = {},', '{ immediate = false }: WatchOptions = {},'],
    [C1, '.filter(([outlet]) => outlet)', ''],
    [C1, 'own?.apply(this, args);', ''],
    [C1, 'this.context.handleError(error as Error, `in the ${hook} watcher`);', 'throw error;'],
    [C1, "throw Error('Add watchers in connect() or later');", 'return;'],
    [C1, '`${camelize(name)}Outlet`', '`${name}Outlet`'],
    [C1, 'if (immediate && connected) {', 'if (connected) {'],
    [C1, 'this.#watch(`${hook}Disconnected`, disconnected);', ''],
    [C2, 'if (this.#abort.signal.aborted) {\n                    this.#abort = new AbortController();\n                }', ''],
    [C2, 'if (this.#abort.signal.aborted) {', 'if (true) {'],
    [C2, 'try {\n                    disconnect.call(context);\n                } finally {', '{\n                    disconnect.call(context);\n                } {'],
    [C2, 'this.#abort.abort();', ''],
    [ENTRY, '[definition]) => TypedController(definition)', '[definition]) => TypedController({})'],
];

const types = [
    [C0, 'readonly [K in keyof T & string as `${K}Target`]', '[K in keyof T & string as `${K}Target`]'],
    [C0, 'readonly [K in keyof T & string as `${K}Targets`]: InstanceType<T[K]>[];', 'readonly [K in keyof T & string as `${K}Targets`]: Element[];'],
    [C0, '[K in keyof V & string as `${K}Value`]: ValueOf<V[K]>;', 'readonly [K in keyof V & string as `${K}Value`]: ValueOf<V[K]>;'],
    [C0, 'readonly [K in keyof V & string as `has${Capitalize<K>}Value`]: boolean;', '[K in keyof V & string as `has${Capitalize<K>}Value`]: boolean;'],
    [C0, 'readonly [K in C as `${K}Class`]: string;', '[K in C as `${K}Class`]: string;'],
    [C0, 'readonly [K in C as `${K}Classes`]: string[];', 'readonly [K in C as `${K}Classes`]: string;'],
    [C0, 'readonly [K in C as `has${Capitalize<K>}Class`]: boolean;', ''],
    [C0, '`${CamelCase<K>}OutletElement`]: Element;', '`${CamelCase<K>}OutletElement`]: HTMLElement;'],
    [C0, '`${CamelCase<K>}OutletElements`]: Element[];', '`${CamelCase<K>}OutletElements`]: Element;'],
    [C0, '`${CamelCase<K>}Outlets`]: InstanceType<O[K]>[];', '`${CamelCase<K>}Outlets`]: Controller[];'],
    [C0, '      ? CamelCase<`${A}${Capitalize<B>}`>\n      : S;', '      ? S\n      : S;'],
    [C0, 'type ListOf<E> = [E] extends [never] ? unknown[] : Widen<E>[];', 'type ListOf<E> = [E] extends [never] ? never[] : Widen<E>[];'],
    [C0, '{ -readonly [K in keyof T]: Widen<T[K]> }', '{ -readonly [K in keyof T]: T[K] }'],
    [C0, 'type Widen<T> = T extends string\n    ? string', 'type Widen<T> = T extends string\n    ? T'],
    [C0, '                    : T extends ObjectConstructor\n                      ? RecordOf<A>', '                    : T extends ObjectConstructor\n                      ? Record<string, unknown>'],
    [C0, '                  : D extends { default: infer A }\n                    ? Widen<A>', '                  : D extends { default: infer A }\n                    ? A'],
    [C0, 'D extends { readonly [valueType]: infer T }\n    ? T', 'D extends { readonly [valueType]: infer T }\n    ? unknown'],
    [C0, '            : D extends ObjectConstructor\n              ? Record<string, unknown>', '            : D extends ObjectConstructor\n              ? object'],
    [C0, 'export function typedValue<T>(type: ValueConstructor, defaultValue?: T)', 'export function typedValue<T>(type: ValueConstructor, defaultValue?: unknown)'],
    [C0, '    new (context: Context): Controller<El> & Members;', '    new (context: Context): Controller & Members;'],
    [C0, '> = E & { params: Params };', '> = Event & { params: Params };'],
    [C0, 'export type OutletDefinitions = Record<string, new (context: Context) => Controller>;', 'export type OutletDefinitions = Record<string, new (...args: any[]) => object>;'],
    [C0, 'export type ElementConstructor = new () => Element;', 'export type ElementConstructor = new (...args: any[]) => object;'],
    [C0, '    classes?: readonly C[];\n    outlets?: O;\n} = {}', '    classes?: readonly C[] | Record<string, boolean>;\n    outlets?: O;\n} = {}'],
    [C1, 'callback: (value: ValueOf<V[K]>, previous: ValueOf<V[K]>) => void,\n        options?: { immediate?: false },', 'callback: (value: ValueOf<V[K]>, previous: ValueOf<V[K]> | undefined) => void,\n        options?: { immediate?: false },'],
    [C1, 'callback: (value: ValueOf<V[K]>, previous: ValueOf<V[K]> | undefined) => void,\n        options: WatchOptions,', 'callback: (value: ValueOf<V[K]>, previous: ValueOf<V[K]>) => void,\n        options: WatchOptions,'],
    [C1, '            connected?: (element: InstanceType<T[K]>) => void;', '            connected?: (element: any) => void;'],
    [C1, 'disconnected?: (element: InstanceType<T[K]>) => void;', 'disconnected?: (element: Element) => void;'],
    [C1, '            connected?: (outlet: InstanceType<O[K]>, element: Element) => void;', '            connected?: (outlet: any, element: Element) => void;'],
    [C1, 'disconnected?: (outlet: InstanceType<O[K]>, element: Element) => void;', 'disconnected?: (outlet: Controller, element: Element) => void;'],
    [C1, 'watchOutlet<K extends keyof O & string>(', 'watchOutlet<K extends string>('],
    [C1, 'type WatchOptions = { immediate?: boolean };', 'type WatchOptions = { immediate?: boolean; [key: string]: unknown };'],
    [C2, '(new (...args: any[]) => { readonly signal: AbortSignal })', '(new (...args: any[]) => { signal: AbortSignal })'],
    [C2, 'type ControllerClass = new (...args: any[]) => Controller;', 'type ControllerClass = new (...args: any[]) => object;'],
    [ENTRY, 'as typeof StimulusController & typeof TypedController;', 'as typeof StimulusController & ((definition?: object) => typeof StimulusController);'],
];

const fails = (command, args) => spawnSync('npx', ['--no-install', command, ...args], { encoding: 'utf8' }).status !== 0;
const runTests = () => fails('vitest', ['run']);
const runTypes = () => fails('tsc', ['--noEmit', '-p', 'tsconfig.json']);

const survivors = [];
let total = 0;

for (const [kind, mutants, killed] of [
    ['runtime', runtime, runTests],
    ['type', types, runTypes],
]) {
    for (const [file, original, mutated] of mutants) {
        const source = readFileSync(file, 'utf8');
        if (source.split(original).length !== 2) {
            console.log(`FAIL  ${kind} mutant not found exactly once in ${file}: ${original.split('\n')[0]}`);
            survivors.push(original);
            continue;
        }
        total += 1;
        writeFileSync(file, source.replace(original, mutated));
        try {
            const ok = killed();
            console.log(`${ok ? 'ok  ' : 'FAIL'}  ${kind}  ${file}  ${original.split('\n')[0].trim().slice(0, 70)}`);
            if (!ok) {
                survivors.push(original);
            }
        } finally {
            writeFileSync(file, source);
        }
    }
}

console.log(survivors.length === 0 ? `\nAll ${total} mutants killed.` : `\n${survivors.length} mutant(s) survived.`);
process.exit(survivors.length === 0 ? 0 : 1);
