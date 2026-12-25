import { audio } from './audio';
import type { GamepadSnapshot, InputSnapshot } from './types';

export const keysDown = new Set<string>();
export const keysJust = new Set<string>();

export const touchDown: InputSnapshot = {
  up: false,
  down: false,
  left: false,
  right: false,
  atkL: false,
  atkR: false,
  jump: false,
  upper: false,
  knee: false
};
export const touchJust = new Set<string>();

const gpPrevBtns: Array<Record<number, boolean>> = [{}, {}];

export function initInputListeners(): void {
  window.addEventListener('keydown', (e) => {
    const c = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(c)) {
      e.preventDefault();
    }
    audio.init();
    if (!keysDown.has(c)) keysJust.add(c);
    keysDown.add(c);
  });

  window.addEventListener('keyup', (e) => {
    keysDown.delete(e.code);
  });

  document.querySelectorAll<HTMLElement>('.touch-btn').forEach((btn) => {
    const k = btn.dataset.key as keyof InputSnapshot | 'start' | undefined;
    if (!k) return;
    const onDown = (ev: PointerEvent) => {
      ev.preventDefault();
      audio.init();
      btn.classList.add('pressed');
      if (k === 'start') {
        keysJust.add('Enter');
        return;
      }
      if (!touchDown[k]) touchJust.add(k);
      touchDown[k] = true;
    };
    const onUp = (ev: PointerEvent) => {
      ev.preventDefault();
      btn.classList.remove('pressed');
      if (k !== 'start') touchDown[k] = false;
    };
    btn.addEventListener('pointerdown', onDown);
    btn.addEventListener('pointerup', onUp);
    btn.addEventListener('pointerleave', onUp);
    btn.addEventListener('pointercancel', onUp);
  });
}

// Hardware Gamepad API polling (Xbox / PlayStation / 8BitDo / USB FC controllers)
export function pollGamepad(pIdx: number): GamepadSnapshot {
  const out: GamepadSnapshot = {
    up: false,
    down: false,
    left: false,
    right: false,
    atkL: false,
    atkR: false,
    jump: false,
    upper: false,
    knee: false,
    start: false
  };
  if (!navigator.getGamepads) return out;
  const pads = navigator.getGamepads();
  const gp = pads && pads[pIdx];
  if (!gp || !gp.connected) return out;

  const ax = gp.axes[0] || 0;
  const ay = gp.axes[1] || 0;
  const b = (i: number) => !!(gp.buttons[i] && gp.buttons[i].pressed);
  const prev = gpPrevBtns[pIdx] || (gpPrevBtns[pIdx] = {});
  const just = (i: number) => {
    const cur = b(i);
    const was = !!prev[i];
    prev[i] = cur;
    return cur && !was;
  };

  out.left = ax < -0.45 || b(14);
  out.right = ax > 0.45 || b(15);
  out.up = ay < -0.45 || b(12);
  out.down = ay > 0.45 || b(13);
  out.atkL = just(2); // X / Square -> Left Atk
  out.atkR = just(1); // B / Circle -> Right Atk
  out.jump = just(0); // A / Cross -> Jump
  out.upper = just(3); // Y / Triangle -> Hyper Uppercut
  out.knee = just(5); // RB / R1 -> Flying Knee
  out.start = just(9); // Start
  return out;
}

export function readInput(pIdx: number): InputSnapshot {
  const gp = pollGamepad(pIdx);
  if (gp.start) keysJust.add('Enter');
  if (pIdx === 0) {
    return {
      up:    keysDown.has('KeyW') || touchDown.up || gp.up,
      down:  keysDown.has('KeyS') || touchDown.down || gp.down,
      left:  keysDown.has('KeyA') || touchDown.left || gp.left,
      right: keysDown.has('KeyD') || touchDown.right || gp.right,
      atkL:  keysJust.has('KeyJ') || touchJust.has('atkL') || gp.atkL,
      atkR:  keysJust.has('KeyK') || touchJust.has('atkR') || gp.atkR,
      jump:  keysJust.has('KeyL') || keysJust.has('Space') || touchJust.has('jump') || gp.jump,
      upper: keysJust.has('KeyU') || touchJust.has('upper') || gp.upper,
      knee:  keysJust.has('KeyI') || touchJust.has('knee') || gp.knee
    };
  }
  return {
    up:    keysDown.has('ArrowUp') || gp.up,
    down:  keysDown.has('ArrowDown') || gp.down,
    left:  keysDown.has('ArrowLeft') || gp.left,
    right: keysDown.has('ArrowRight') || gp.right,
    atkL:  keysJust.has('Comma') || keysJust.has('Numpad1') || gp.atkL,
    atkR:  keysJust.has('Period') || keysJust.has('Numpad2') || gp.atkR,
    jump:  keysJust.has('Slash') || keysJust.has('Numpad3') || gp.jump,
    upper: keysJust.has('Numpad4') || keysJust.has('Semicolon') || gp.upper,
    knee:  keysJust.has('Numpad5') || keysJust.has('Quote') || gp.knee
  };
}

export function clearFrameInputs(): void {
  keysJust.clear();
  touchJust.clear();
}
