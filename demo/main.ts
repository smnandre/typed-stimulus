import { Application } from '@hotwired/stimulus';
import { CounterController } from '../examples/counter';
import { PanelController, TabsController } from '../examples/tabs';

const application = Application.start();
application.register('counter', CounterController);
application.register('panel', PanelController);
application.register('tabs', TabsController);

const log = document.querySelector<HTMLPreElement>('#log');

window.addEventListener('counter:over', (event) => {
    const { length, max } = (event as CustomEvent<{ length: number; max: number }>).detail;
    if (log) {
        log.textContent = `${new Date().toLocaleTimeString()}  counter:over  ${length} > ${max}\n${log.textContent}`;
    }
});
