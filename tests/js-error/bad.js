import { WatchedController } from '../../src/watched-controller';

export class Counter extends WatchedController({
    targets: { input: HTMLTextAreaElement },
    values: { max: Number },
}) {
    connect() {
        this.watchValue('mx', () => {});
        this.inputTarget.nope();
        this.maxValue = 'three';
    }
}
