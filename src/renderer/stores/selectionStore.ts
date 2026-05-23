import { create } from 'zustand';
import type { Selection } from '@shared/types';

interface SelectionState extends Selection {
  setSelection: (x: number, y: number, w: number, h: number) => void;
  clearSelection: () => void;
  resizeSelection: (x: number, y: number, w: number, h: number) => void;
  hasSelection: () => boolean;
}

export const useSelectionStore = create<SelectionState>((set, get) => ({
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  active: false,

  setSelection: (x, y, w, h) => set({
    x: Math.min(x, x + w),
    y: Math.min(y, y + h),
    width: Math.abs(w),
    height: Math.abs(h),
    active: Math.abs(w) > 0 && Math.abs(h) > 0,
  }),

  clearSelection: () => set({ x: 0, y: 0, width: 0, height: 0, active: false }),

  resizeSelection: (x, y, w, h) => set({ x, y, width: w, height: h, active: w > 0 && h > 0 }),

  hasSelection: () => get().active,
}));
