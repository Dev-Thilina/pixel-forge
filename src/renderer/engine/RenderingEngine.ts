import type { Layer, Viewport } from '@shared/types';
import { compositePixels } from '@shared/color';
import { useSelectionStore } from '@renderer/stores/selectionStore';

const CHECKER_A = '#404040';
const CHECKER_B = '#505050';
const CHECKER_SIZE = 8;

export class RenderingEngine {
  private offscreenCanvas: HTMLCanvasElement;
  private offscreenCtx: CanvasRenderingContext2D;
  private compositeCanvas: HTMLCanvasElement;
  private compositeCtx: CanvasRenderingContext2D;
  private dirty: boolean = true;
  private currentWidth: number = 0;
  private currentHeight: number = 0;

  constructor() {
    this.offscreenCanvas = document.createElement('canvas');
    this.offscreenCtx = this.offscreenCanvas.getContext('2d', { willReadFrequently: true })!;
    this.compositeCanvas = document.createElement('canvas');
    this.compositeCtx = this.compositeCanvas.getContext('2d', { willReadFrequently: true })!;
  }

  markDirty(): void {
    this.dirty = true;
  }

  render(
    ctx: CanvasRenderingContext2D,
    canvasWidth: number,
    canvasHeight: number,
    layers: Layer[],
    viewport: Viewport,
    showGrid: boolean,
    showCheckerboard: boolean,
    gridSize: number,
  ): void {
    const projWidth = layers[0]?.width ?? 64;
    const projHeight = layers[0]?.height ?? 64;
    if (this.currentWidth !== projWidth || this.currentHeight !== projHeight) {
      this.offscreenCanvas.width = projWidth;
      this.offscreenCanvas.height = projHeight;
      this.compositeCanvas.width = projWidth;
      this.compositeCanvas.height = projHeight;
      this.currentWidth = projWidth;
      this.currentHeight = projHeight;
      this.dirty = true;
    }

    if (this.dirty) {
      this.compositeLayers(layers, projWidth, projHeight);
      this.dirty = false;
    }

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    ctx.save();
    ctx.translate(viewport.panX, viewport.panY);
    ctx.scale(viewport.zoom, viewport.zoom);

    // CRITICAL: pixel-perfect rendering - no blur
    ctx.imageSmoothingEnabled = false;
    ctx.imageSmoothingQuality = 'low';

    if (showCheckerboard) {
      this.drawCheckerboard(ctx, projWidth, projHeight);
    }

    ctx.drawImage(this.compositeCanvas, 0, 0);

    // Draw selection marquee
    const sel = useSelectionStore.getState();
    if (sel.active) {
      this.drawSelection(ctx, sel.x, sel.y, sel.width, sel.height, viewport.zoom);
    }

    if (showGrid) {
      this.drawGrid(ctx, projWidth, projHeight, viewport.zoom, gridSize);
    }

    ctx.restore();
  }

  renderCompositeTo(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    layers: Layer[],
  ): void {
    if (this.currentWidth !== width || this.currentHeight !== height) {
      this.offscreenCanvas.width = width;
      this.offscreenCanvas.height = height;
      this.compositeCanvas.width = width;
      this.compositeCanvas.height = height;
      this.currentWidth = width;
      this.currentHeight = height;
    }
    this.compositeLayers(layers, width, height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.compositeCanvas, 0, 0);
  }

  getCompositePixels(layers: Layer[], width: number, height: number): Uint8ClampedArray {
    if (this.currentWidth !== width || this.currentHeight !== height) {
      this.offscreenCanvas.width = width;
      this.offscreenCanvas.height = height;
      this.compositeCanvas.width = width;
      this.compositeCanvas.height = height;
      this.currentWidth = width;
      this.currentHeight = height;
    }
    this.compositeLayers(layers, width, height);
    const imageData = this.compositeCtx.getImageData(0, 0, width, height);
    return imageData.data;
  }

  getLayerCanvas(layer: Layer): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = layer.width;
    c.height = layer.height;
    const cx = c.getContext('2d')!;
    const imageData = cx.createImageData(layer.width, layer.height);
    imageData.data.set(layer.pixels);
    cx.imageSmoothingEnabled = false;
    cx.putImageData(imageData, 0, 0);
    return c;
  }

  private compositeLayers(layers: Layer[], width: number, height: number): void {
    const compositeData = this.compositeCtx.createImageData(width, height);
    const dstPixels = compositeData.data;

    const sorted = [...layers].filter(l => l.visible).sort((a, b) => a.index - b.index);

    for (const layer of sorted) {
      if (!layer.visible || layer.opacity === 0) continue;
      const layerPixels = new Uint8ClampedArray(layer.pixels);
      compositePixels(dstPixels, layerPixels, layer.blendMode, layer.opacity);
    }

    this.compositeCtx.putImageData(compositeData, 0, 0);
  }

  private drawSelection(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, zoom: number): void {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1 / zoom;
    ctx.setLineDash([4 / zoom, 4 / zoom]);
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);

    // Semi-transparent overlay outside selection
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(-10000, -10000, 20000, y + 10000);
    ctx.fillRect(-10000, y, x + 10000, h);
    ctx.fillRect(x + w, y, 20000, h);
    ctx.fillRect(-10000, y + h, 20000, 20000);
  }

  private drawCheckerboard(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    for (let y = 0; y < height; y += CHECKER_SIZE) {
      for (let x = 0; x < width; x += CHECKER_SIZE) {
        const isEven = ((x / CHECKER_SIZE) + (y / CHECKER_SIZE)) % 2 === 0;
        ctx.fillStyle = isEven ? CHECKER_A : CHECKER_B;
        ctx.fillRect(x, y, CHECKER_SIZE, CHECKER_SIZE);
      }
    }
  }

  private drawGrid(ctx: CanvasRenderingContext2D, width: number, height: number, zoom: number, gridSize: number): void {
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1 / zoom;

    for (let x = 0; x <= width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  destroy(): void {
    this.offscreenCanvas.width = 0;
    this.offscreenCanvas.height = 0;
    this.compositeCanvas.width = 0;
    this.compositeCanvas.height = 0;
  }
}

let _engine: RenderingEngine | null = null;
export function getEngine(): RenderingEngine {
  if (!_engine) _engine = new RenderingEngine();
  return _engine;
}
