/* engine/input.js - keyboard, mouse and touch (floating virtual stick). */
(function (DA) {
  'use strict';
  const BLOCK = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

  DA.Input = class Input {
    /** toView(clientX, clientY) converts page pixels into view units. */
    constructor(canvas, toView) {
      this.down = new Set();
      this.edge = new Set(); // keys pressed since the last update step
      this.pointer = { x: -1, y: -1, clicked: false, moved: false, down: false }; // down = mouse button or finger held
      this.stick = null; // { id, ox, oy, x, y } while a finger is held
      this.onFirstGesture = null; // browsers only allow audio after one

      const gesture = () => { if (this.onFirstGesture) this.onFirstGesture(); };
      addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (BLOCK.has(e.code)) e.preventDefault();
        if (!e.repeat) this.edge.add(e.code);
        this.down.add(e.code);
        gesture();
      });
      addEventListener('keyup', (e) => this.down.delete(e.code));
      addEventListener('blur', () => this.reset());

      canvas.addEventListener('pointerdown', (e) => {
        const p = toView(e.clientX, e.clientY);
        Object.assign(this.pointer, { x: p.x, y: p.y, clicked: true, down: true });
        if (e.pointerType !== 'mouse' && !this.stick) this.stick = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y };
        gesture();
      });
      addEventListener('pointermove', (e) => {
        const p = toView(e.clientX, e.clientY);
        Object.assign(this.pointer, { x: p.x, y: p.y, moved: true });
        if (this.stick && this.stick.id === e.pointerId) { this.stick.x = p.x; this.stick.y = p.y; }
      });
      const up = (e) => { if (!this.stick || this.stick.id === e.pointerId) this.pointer.down = false; if (this.stick && this.stick.id === e.pointerId) this.stick = null; };
      addEventListener('pointerup', up);
      addEventListener('pointercancel', up);
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    held(...codes) { return codes.some((c) => this.down.has(c)); }
    pressed(...codes) { return codes.some((c) => this.edge.has(c)); }
    /** Movement vector, length 0..1, from WASD / arrows / touch stick. */
    axis() {
      let x = (this.held('KeyD', 'ArrowRight') ? 1 : 0) - (this.held('KeyA', 'ArrowLeft') ? 1 : 0);
      let y = (this.held('KeyS', 'ArrowDown') ? 1 : 0) - (this.held('KeyW', 'ArrowUp') ? 1 : 0);
      if (this.stick) { x = (this.stick.x - this.stick.ox) / 60; y = (this.stick.y - this.stick.oy) / 60; }
      const len = Math.hypot(x, y);
      return len > 1 ? { x: x / len, y: y / len } : { x, y };
    }
    /** Called by App after every update step. */
    endStep() { this.edge.clear(); this.pointer.clicked = false; this.pointer.moved = false; }
    reset() { this.down.clear(); this.edge.clear(); this.stick = null; this.pointer.down = false; }
  };
})(window.DA);
