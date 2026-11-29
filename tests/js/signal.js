import { Controller } from '@hotwired/stimulus';
import { withSignal } from '../../src/signal-controller';

export class Resizer extends withSignal(Controller) {
    connect() {
        window.addEventListener('resize', () => this.element.classList.toggle('narrow', innerWidth < 600), {
            signal: this.signal,
        });
    }
}
