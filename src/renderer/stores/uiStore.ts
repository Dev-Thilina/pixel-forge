import { create } from 'zustand';
import type { ThemeId } from '@renderer/styles/themes';

interface UIState {
  showGrid: boolean;
  gridSize: number;
  showCheckerboard: boolean;
  statusText: string;
  cursorPosition: string;
  canvasSizeText: string;
  zoomText: string;
  theme: ThemeId;

  toggleGrid: () => void;
  setGridSize: (size: number) => void;
  setShowGrid: (show: boolean) => void;
  setShowCheckerboard: (show: boolean) => void;
  setStatusText: (text: string) => void;
  setCursorPosition: (text: string) => void;
  setCanvasSizeText: (text: string) => void;
  setZoomText: (text: string) => void;
  setTheme: (theme: ThemeId) => void;
}

export const useUIStore = create<UIState>((set) => ({
  showGrid: true,
  gridSize: 1,
  showCheckerboard: true,
  statusText: 'Ready',
  cursorPosition: '',
  canvasSizeText: '',
  zoomText: '100%',
  theme: 'dark',

  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  setGridSize: (size) => set({ gridSize: Math.max(1, size) }),
  setShowGrid: (show) => set({ showGrid: show }),
  setShowCheckerboard: (show) => set({ showCheckerboard: show }),
  setStatusText: (text) => set({ statusText: text }),
  setCursorPosition: (text) => set({ cursorPosition: text }),
  setCanvasSizeText: (text) => set({ canvasSizeText: text }),
  setZoomText: (text) => set({ zoomText: text }),
  setTheme: (theme) => set({ theme }),
}));
