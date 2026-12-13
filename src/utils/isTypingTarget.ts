/** Inputs that do not take keys: the scene's shortcuts keep working. */
const KEYLESS_INPUTS = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
]);

/**
 * Whether a keyboard event goes to a HUD field (text, date, the timeline
 * slider) rather than to the scene.
 */
export const isTypingTarget = (target: EventTarget | null) => {
  if (target instanceof HTMLInputElement)
    return !KEYLESS_INPUTS.has(target.type);
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT')
  );
};
