import { create } from 'zustand';
import type { ToolType, ToolStrokeState } from '@shared/types';

interface ToolState {
  activeTool: ToolType;
  toolSize: number; // brush/pencil size in pixels
  toolOpacity: number; // 0-255
  previousTool: ToolType | null;
  stroke: ToolStrokeState;

  setActiveTool: (tool: ToolType) => void;
  setToolSize: (size: number) => void;
  setToolOpacity: (opacity: number) => void;
  setStroke: (stroke: Partial<ToolStrokeState>) => void;
  resetStroke: () => void;
  temporaryTool: (tool: ToolType) => void;
  restorePreviousTool: () => void;
}

export const useToolStore = create<ToolState>((set, get) => ({
  activeTool: 'pencil',
  toolSize: 1,
  toolOpacity: 255,
  previousTool: null,
  stroke: {
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    isActive: false,
    previewPixels: null,
  },

  setActiveTool: (tool) => set({ activeTool: tool }),
  setToolSize: (size) => set({ toolSize: Math.max(1, Math.min(64, size)) }),
  setToolOpacity: (opacity) => set({ toolOpacity: Math.max(0, Math.min(255, opacity)) }),
  setStroke: (stroke) => set((state) => ({
    stroke: { ...state.stroke, ...stroke },
  })),
  resetStroke: () => set({
    stroke: { startX: 0, startY: 0, lastX: 0, lastY: 0, isActive: false, previewPixels: null },
  }),
  temporaryTool: (tool) => set((state) => ({
    previousTool: state.activeTool,
    activeTool: tool,
  })),
  restorePreviousTool: () => set((state) => ({
    activeTool: state.previousTool ?? state.activeTool,
    previousTool: null,
  })),
}));
