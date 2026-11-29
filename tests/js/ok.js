import { WatchedController } from '../../src/watched-controller';

export class Counter extends WatchedController({
    targets: { input: HTMLTextAreaElement },
    values: { max: Number },
}) {
    connect() {
        this.watchValue('max', (value) => value.toFixed(0), { immediate: true });
        this.inputTarget.value = String(this.maxValue);
    }
}
