import { create } from 'zustand';

interface UIState {
  showGrid: boolean;
  gridSize: number; // visual grid cell size in pixels (at 1x zoom)
  showCheckerboard: boolean;
  statusText: string;
  cursorPosition: string;
  canvasSizeText: string;
  zoomText: string;

  toggleGrid: () => void;
  setGridSize: (size: number) => void;
  setShowGrid: (show: boolean) => void;
  setShowCheckerboard: (show: boolean) => void;
  setStatusText: (text: string) => void;
  setCursorPosition: (text: string) => void;
  setCanvasSizeText: (text: string) => void;
  setZoomText: (text: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  showGrid: true,
  gridSize: 1, // 1 pixel grid lines at 1x zoom
  showCheckerboard: true,
  statusText: 'Ready',
  cursorPosition: '',
  canvasSizeText: '',
  zoomText: '100%',

  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  setGridSize: (size) => set({ gridSize: Math.max(1, size) }),
  setShowGrid: (show) => set({ showGrid: show }),
  setShowCheckerboard: (show) => set({ showCheckerboard: show }),
  setStatusText: (text) => set({ statusText: text }),
  setCursorPosition: (text) => set({ cursorPosition: text }),
  setCanvasSizeText: (text) => set({ canvasSizeText: text }),
  setZoomText: (text) => set({ zoomText: text }),
}));
