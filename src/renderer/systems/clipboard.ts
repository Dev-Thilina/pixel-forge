/**
 * Clipboard operations for pixel selection copy/cut/paste.
 */
import { useSelectionStore } from '@renderer/stores/selectionStore';
import { useProjectStore } from '@renderer/stores/projectStore';
import { clonePixelData, getPixelIndex } from '@shared/types';
import { pushHistoryBefore } from '@renderer/stores/historyStore';
import { getEngine } from '@renderer/engine/RenderingEngine';

export function copySelection(): void {
  const sel = useSelectionStore.getState();
  const store = useProjectStore.getState();
  const layer = store.layers.find(l => l.id === store.currentLayerId);
  if (!sel.active || !layer) return;

  const w = sel.width;
  const h = sel.height;
  const pixels = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const srcI = getPixelIndex(sel.x + x, sel.y + y, store.width);
      const dstI = getPixelIndex(x, y, w);
      pixels[dstI] = layer.pixels[srcI];
      pixels[dstI + 1] = layer.pixels[srcI + 1];
      pixels[dstI + 2] = layer.pixels[srcI + 2];
      pixels[dstI + 3] = layer.pixels[srcI + 3];
    }
  }
  (window as any).__pixelforgeClipboard = { pixels, width: w, height: h, offsetX: sel.x, offsetY: sel.y };
}

export function cutSelection(): void {
  const sel = useSelectionStore.getState();
  const store = useProjectStore.getState();
  const layer = store.layers.find(l => l.id === store.currentLayerId);
  if (!sel.active || !layer) return;

  // Copy first
  copySelection();

  pushHistoryBefore('transform', 'Cut selection');
  const newPixels = clonePixelData(layer.pixels);
  for (let y = 0; y < sel.height; y++) {
    for (let x = 0; x < sel.width; x++) {
      const dstI = getPixelIndex(sel.x + x, sel.y + y, store.width);
      newPixels[dstI] = 0;
      newPixels[dstI + 1] = 0;
      newPixels[dstI + 2] = 0;
      newPixels[dstI + 3] = 0;
    }
  }
  useProjectStore.setState({
    layers: store.layers.map(l => l.id === layer.id ? { ...l, pixels: newPixels } : l),
    isDirty: true,
  });
  getEngine().markDirty();
}

export function pasteClipboard(): void {
  const clip = (window as any).__pixelforgeClipboard;
  if (!clip) return;

  const store = useProjectStore.getState();
  const layer = store.layers.find(l => l.id === store.currentLayerId);
  if (!layer) return;

  const sel = useSelectionStore.getState();
  const pasteX = sel.active ? sel.x : Math.floor((store.width - clip.width) / 2);
  const pasteY = sel.active ? sel.y : Math.floor((store.height - clip.height) / 2);

  pushHistoryBefore('transform', 'Paste');
  const newPixels = clonePixelData(layer.pixels);
  for (let y = 0; y < clip.height; y++) {
    for (let x = 0; x < clip.width; x++) {
      const dx = pasteX + x;
      const dy = pasteY + y;
      if (dx >= 0 && dx < store.width && dy >= 0 && dy < store.height) {
        const srcI = getPixelIndex(x, y, clip.width);
        const a = clip.pixels[srcI + 3];
        if (a > 0) {
          const dstI = getPixelIndex(dx, dy, store.width);
          newPixels[dstI] = clip.pixels[srcI];
          newPixels[dstI + 1] = clip.pixels[srcI + 1];
          newPixels[dstI + 2] = clip.pixels[srcI + 2];
          newPixels[dstI + 3] = a;
        }
      }
    }
  }
  useProjectStore.setState({
    layers: store.layers.map(l => l.id === layer.id ? { ...l, pixels: newPixels } : l),
    isDirty: true,
  });
  getEngine().markDirty();
}
