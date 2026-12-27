(function (global) {
  'use strict';

  const BIPLANES = (global.BIPLANES = global.BIPLANES || {});

  class GamepadManager {
    constructor() {
      this.prevPausePressed = [false, false];
      this.connectedSlots = [false, false];
    }

    _getPads() {
      if (!navigator || typeof navigator.getGamepads !== 'function') {
        return [];
      }
      try {
        const raw = navigator.getGamepads();
        const pads = [];
        for (let i = 0; i < raw.length; i++) {
          if (raw[i] && raw[i].connected) {
            pads.push(raw[i]);
          }
        }
        return pads;
      } catch (_err) {
        return [];
      }
    }

    pollAll(mode) {
      const pads = this._getPads();
      // In 1P mode, the first connected pad controls P1; in 2P mode, pad 0 -> P1, pad 1 -> P2
      const p1Pad = pads[0] || null;
      const p2Pad = mode === '2p' ? pads[1] || null : null;

      this.connectedSlots[0] = Boolean(p1Pad);
      this.connectedSlots[1] = Boolean(p2Pad);

      const inputs = [
        this._readPadInput(p1Pad, 0),
        this._readPadInput(p2Pad, 1),
      ];

      const pauseTriggered = inputs[0].pauseEdge || inputs[1].pauseEdge;
      return {
        inputs,
        pauseTriggered,
        connectedSlots: this.connectedSlots.slice(),
      };
    }

    _readPadInput(pad, slot) {
      if (!pad) {
        this.prevPausePressed[slot] = false;
        return { steer: 0, throttle: 0, fire: false, pauseEdge: false };
      }

      const axes = pad.axes || [];
      const buttons = pad.buttons || [];
      const deadzone = 0.2;

      const pressed = (idx) => Boolean(buttons[idx] && buttons[idx].pressed);
      const value = (idx) => (buttons[idx] ? buttons[idx].value || (buttons[idx].pressed ? 1 : 0) : 0);

      // Steer: Left Stick X or D-Pad Left (14) / Right (15)
      let steer = 0;
      const axisX = axes[0] || 0;
      if (Math.abs(axisX) > deadzone) {
        steer = Math.sign(axisX);
      }
      if (pressed(14)) steer = -1;
      if (pressed(15)) steer = 1;

      // Throttle: RT (7) / LT (6), D-Pad Up (12) / Down (13), or Left Stick Y
      let throttle = 0;
      const rt = value(7);
      const lt = value(6);
      if (rt > 0.25) throttle = 1;
      else if (lt > 0.25) throttle = -1;
      else if (pressed(12)) throttle = 1;
      else if (pressed(13)) throttle = -1;
      else {
        const axisY = axes[1] || 0;
        if (axisY < -0.35) throttle = 1;
        else if (axisY > 0.35) throttle = -1;
      }

      // Fire: A/Cross (0), X/Square (2), or RB (5)
      const fire = pressed(0) || pressed(2) || pressed(5);

      // Edge-triggered Pause: Start/Options (9)
      const pauseNow = pressed(9);
      const pauseEdge = pauseNow && !this.prevPausePressed[slot];
      this.prevPausePressed[slot] = pauseNow;

      return { steer, throttle, fire, pauseEdge };
    }

    rumble(slot, strong, weak, durationMs) {
      const pads = this._getPads();
      const pad = pads[slot];
      if (!pad || !pad.vibrationActuator || typeof pad.vibrationActuator.playEffect !== 'function') {
        return;
      }
      try {
        pad.vibrationActuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration: durationMs,
          strongMagnitude: strong,
          weakMagnitude: weak,
        }).catch(() => {});
      } catch (_err) {
        // Ignore unsupported rumble calls
      }
    }
  }

  BIPLANES.GamepadManager = GamepadManager;
})(window);
