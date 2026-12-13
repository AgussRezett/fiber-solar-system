/**
 * Analog input of the on-screen flight controls (touch sticks and
 * buttons), outside React: the HUD writes it, useFreeCamera reads it every
 * frame alongside the keyboard.
 */
export const flightInput = {
  /** Left stick: x right, y forward (-1..1). */
  move: { x: 0, y: 0 },
  /** Right stick: x right, y up (-1..1), as a turning rate. */
  look: { x: 0, y: 0 },
  /** Up and down buttons: 1 up, -1 down. */
  vertical: 0,
  boost: false,
};

export const resetFlightInput = () => {
  flightInput.move.x = 0;
  flightInput.move.y = 0;
  flightInput.look.x = 0;
  flightInput.look.y = 0;
  flightInput.vertical = 0;
  flightInput.boost = false;
};
