import { Controller } from '../../src/stimulus';

export class Plain extends Controller {
    static targets = ['input'];

    connect() {
        this.element.classList.add('ready');
    }
}

export class Typed extends Controller({
    targets: { input: HTMLInputElement },
    values: { max: 280 },
}) {
    check() {
        /** @type {boolean} */
        const over = this.inputTarget.value.length > this.maxValue;
        return over;
    }
}
