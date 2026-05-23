import { create } from 'zustand';
import type { Viewport } from '@shared/types';

interface ViewportState extends Viewport {
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  panBy: (dx: number, dy: number) => void;
  zoomAtPoint: (zoomDelta: number, cx: number, cy: number) => void;
  zoomToFit: (canvasWidth: number, canvasHeight: number, viewWidth: number, viewHeight: number) => void;
  zoomTo100: () => void;
}

export const useViewportStore = create<ViewportState>((set, get) => ({
  zoom: 1,
  panX: 0,
  panY: 0,

  setZoom: (zoom) => set({ zoom: Math.max(0.1, Math.min(32, zoom)) }),
  setPan: (x, y) => set({ panX: x, panY: y }),

  panBy: (dx, dy) => set((state) => ({ panX: state.panX + dx, panY: state.panY + dy })),

  zoomAtPoint: (zoomDelta, cx, cy) => {
    const state = get();
    const oldZoom = state.zoom;
    const newZoom = Math.max(0.1, Math.min(32, oldZoom + zoomDelta));
    // Zoom so the point (cx, cy) stays fixed on screen
    const scale = newZoom / oldZoom;
    set({
      zoom: newZoom,
      panX: cx - (cx - state.panX) * scale,
      panY: cy - (cy - state.panY) * scale,
    });
  },

  zoomToFit: (canvasWidth, canvasHeight, viewWidth, viewHeight) => {
    const zoomX = viewWidth / canvasWidth;
    const zoomY = viewHeight / canvasHeight;
    const zoom = Math.min(zoomX, zoomY) * 0.9;
    const panX = (viewWidth - canvasWidth * zoom) / 2;
    const panY = (viewHeight - canvasHeight * zoom) / 2;
    set({ zoom: Math.max(0.1, Math.min(32, zoom)), panX, panY });
  },

  zoomTo100: () => set({ zoom: 1, panX: 0, panY: 0 }),
}));
