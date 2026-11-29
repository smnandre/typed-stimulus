import { Controller as StimulusController } from '@hotwired/stimulus';
import { TypedController } from './typed-controller';

export * from '@hotwired/stimulus';

/**
 * The Stimulus Controller. Extended, it behaves exactly as the Stimulus class.
 * Called with a definition object, it returns TypedController(definition).
 */
export const Controller = new Proxy(StimulusController, {
    apply: (_target, _this, [definition]) => TypedController(definition),
}) as typeof StimulusController & typeof TypedController;

export type Controller<E extends Element = Element> = StimulusController<E>;
