import { Vector2D, CameraState, KeyBindings } from './types';
import { DEFAULT_KEY_BINDINGS, GAME_CONSTANTS } from './config';
import { screenToWorld } from './physics';

export interface InputState {
  // Continuous movement axes (-1 to 1)
  moveAxisX: number;
  moveAxisY: number;

  // Held states
  isHauling: boolean;

  // Single-frame edge triggers (consumed on read)
  justInteracted: boolean;
  justSwitchedMode1: boolean;
  justSwitchedMode2: boolean;
  justSwitchedMode3: boolean;
  justPaused: boolean;
  justRestarted: boolean;
  justToggledMute: boolean;

  // Pointer / touch target (world coordinates)
  pointerWorldPos: Vector2D | null;
  pointerDown: boolean;
  justClickedPos: Vector2D | null;
}

export class InputManager {
  private keysHeld = new Set<string>();
  private justPressedKeys = new Set<string>();
  private pointerScreenPos: Vector2D | null = null;
  private pointerDown: boolean = false;
  private pendingClickScreenPos: Vector2D | null = null;
  private canvasElement: HTMLCanvasElement | null = null;
  private bindings: KeyBindings = { ...DEFAULT_KEY_BINDINGS };
  private camera: CameraState = {
    x: GAME_CONSTANTS.CANVAS_WIDTH / 2,
    y: GAME_CONSTANTS.CANVAS_HEIGHT / 2,
    zoom: 1,
    viewportWidth: GAME_CONSTANTS.CANVAS_WIDTH,
    viewportHeight: GAME_CONSTANTS.CANVAS_HEIGHT,
    isPortrait: false,
  };

  // Virtual controls for touch/mobile
  public virtualMoveX: number = 0;
  public virtualMoveY: number = 0;
  public virtualHaul: boolean = false;
  public virtualInteract: boolean = false;
  public virtualMode: number | null = null;

  constructor() {
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleBlur = this.handleBlur.bind(this);
  }

  public setCamera(camera: CameraState) {
    this.camera = camera;
  }

  public setBindings(bindings: KeyBindings) {
    this.bindings = { ...bindings };
  }

  public attach(canvas: HTMLCanvasElement) {
    this.canvasElement = canvas;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleBlur);

    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointercancel', this.handlePointerUp);
  }

  public detach() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleBlur);

    if (this.canvasElement) {
      this.canvasElement.removeEventListener('pointerdown', this.handlePointerDown);
      this.canvasElement.removeEventListener('pointermove', this.handlePointerMove);
      this.canvasElement.removeEventListener('pointerup', this.handlePointerUp);
      this.canvasElement.removeEventListener('pointercancel', this.handlePointerUp);
    }
    this.keysHeld.clear();
    this.justPressedKeys.clear();
  }

  private handleKeyDown(e: KeyboardEvent) {
    // Do not intercept keys if user is actively remapping a key in settings
    if (document.body.dataset.remapping === 'true') {
      return;
    }

    if (
      [
        'Space',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        this.bindings.haul,
        this.bindings.interact,
        this.bindings.mode1,
        this.bindings.mode2,
        this.bindings.mode3,
        this.bindings.pause,
        this.bindings.restart,
      ].includes(e.code)
    ) {
      e.preventDefault();
    }

    if (!this.keysHeld.has(e.code)) {
      this.justPressedKeys.add(e.code);
    }
    this.keysHeld.add(e.code);
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keysHeld.delete(e.code);
  }

  private handleBlur() {
    this.clearHeldInputs();
  }

  public clearHeldInputs() {
    this.keysHeld.clear();
    this.justPressedKeys.clear();
    this.pointerDown = false;
    this.pendingClickScreenPos = null;
    this.virtualHaul = false;
    this.virtualInteract = false;
    this.virtualMode = null;
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDown = true;
    this.updatePointerScreenCoords(e);
    if (this.pointerScreenPos) {
      this.pendingClickScreenPos = { ...this.pointerScreenPos };
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    this.updatePointerScreenCoords(e);
  };

  private handlePointerUp = () => {
    this.pointerDown = false;
  };

  private updatePointerScreenCoords(e: PointerEvent) {
    if (!this.canvasElement) return;
    const rect = this.canvasElement.getBoundingClientRect();
    this.pointerScreenPos = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  /**
   * Samples current frame input state and clears one-shot triggers
   */
  public poll(): InputState {
    let axisX = 0;
    let axisY = 0;

    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) axisX -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) axisX += 1;
    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) axisY -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) axisY += 1;

    if (this.virtualMoveX !== 0) axisX = this.virtualMoveX;
    if (this.virtualMoveY !== 0) axisY = this.virtualMoveY;

    const len = Math.hypot(axisX, axisY);
    if (len > 1) {
      axisX /= len;
      axisY /= len;
    }

    const isHauling = this.keysHeld.has(this.bindings.haul) || this.virtualHaul;

    const justInteracted =
      this.justPressedKeys.has(this.bindings.interact) || this.virtualInteract;
    this.virtualInteract = false;

    const justSwitchedMode1 =
      this.justPressedKeys.has(this.bindings.mode1) ||
      this.justPressedKeys.has('Numpad1') ||
      this.virtualMode === 1;
    const justSwitchedMode2 =
      this.justPressedKeys.has(this.bindings.mode2) ||
      this.justPressedKeys.has('Numpad2') ||
      this.virtualMode === 2;
    const justSwitchedMode3 =
      this.justPressedKeys.has(this.bindings.mode3) ||
      this.justPressedKeys.has('Numpad3') ||
      this.virtualMode === 3;
    this.virtualMode = null;

    const justPaused =
      this.justPressedKeys.has(this.bindings.pause) || this.justPressedKeys.has('Escape');
    const justRestarted = this.justPressedKeys.has(this.bindings.restart);
    const justToggledMute = this.justPressedKeys.has('KeyM');

    this.justPressedKeys.clear();

    const pointerWorldPos = this.pointerScreenPos
      ? screenToWorld(this.pointerScreenPos.x, this.pointerScreenPos.y, this.camera)
      : null;

    const justClickedPos = this.pendingClickScreenPos
      ? screenToWorld(this.pendingClickScreenPos.x, this.pendingClickScreenPos.y, this.camera)
      : null;
    this.pendingClickScreenPos = null;

    return {
      moveAxisX: axisX,
      moveAxisY: axisY,
      isHauling,
      justInteracted,
      justSwitchedMode1,
      justSwitchedMode2,
      justSwitchedMode3,
      justPaused,
      justRestarted,
      justToggledMute,
      pointerWorldPos,
      pointerDown: this.pointerDown,
      justClickedPos,
    };
  }
}
