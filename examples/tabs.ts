import type { ActionEvent } from '../src/typed-controller';
import { WatchedController } from '../src/watched-controller';

/**
 * Tabs driving panels through an outlet.
 *
 * <div data-controller="tabs" data-tabs-panel-outlet=".panel">
 *     <button data-action="tabs#select" data-tabs-index-param="0">First</button>
 *     <button data-action="tabs#select" data-tabs-index-param="1">Second</button>
 * </div>
 * <section class="panel" data-controller="panel">...</section>
 * <section class="panel" data-controller="panel">...</section>
 */
export class PanelController extends WatchedController({
    element: HTMLElement,
    values: { open: false },
}) {
    connect(): void {
        this.watchValue(
            'open',
            (open) => {
                this.element.hidden = !open;
            },
            { immediate: true },
        );
    }
}

export class TabsController extends WatchedController({
    outlets: { panel: PanelController },
    values: { active: 0 },
}) {
    connect(): void {
        this.watchValue('active', () => this.render(), { immediate: true });
        this.watchOutlet('panel', { connected: () => this.render() });
    }

    select(event: ActionEvent<{ index: number }>): void {
        this.activeValue = event.params.index;
    }

    private render(): void {
        this.panelOutlets.forEach((panel, index) => {
            panel.openValue = index === this.activeValue;
        });
    }
}
