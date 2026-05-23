import { create } from 'zustand';
import type { HistoryEntry, HistoryActionType, PixelData, Layer } from '@shared/types';
import { clonePixelData } from '@shared/types';

const MAX_HISTORY = 100;

interface HistoryState {
  entries: HistoryEntry[];
  currentIndex: number; // index of the current state (-1 = initial)

  pushEntry: (
    action: HistoryActionType,
    layers: Layer[],
    description: string,
    width: number,
    height: number,
  ) => void;
  undo: () => HistoryEntry | null;
  redo: () => HistoryEntry | null;
  canUndo: () => boolean;
  canRedo: () => boolean;
  clear: () => void;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

export const useHistoryStore = create<HistoryState>((set, get) => {
  // Helper to snapshot all layers
  function snapshotLayers(layers: Layer[]): Array<{ layerId: string; pixels: PixelData }> {
    return layers.map(l => ({
      layerId: l.id,
      pixels: clonePixelData(l.pixels),
    }));
  }

  return {
    entries: [],
    currentIndex: -1,

    pushEntry: (action, layers, description, width, height) => {
      const state = get();
      // Discard any redo entries beyond current index
      const entries = state.entries.slice(0, state.currentIndex + 1);
      const entry: HistoryEntry = {
        id: generateId(),
        action,
        timestamp: Date.now(),
        width,
        height,
        layerSnapshots: snapshotLayers(layers),
        description,
      };
      entries.push(entry);
      // Trim to max
      if (entries.length > MAX_HISTORY) {
        entries.shift();
      }
      set({ entries, currentIndex: entries.length - 1 });
    },

    undo: () => {
      const state = get();
      if (state.currentIndex < 0) return null;
      const newIndex = state.currentIndex - 1;
      set({ currentIndex: newIndex });
      // Return the entry that we're undoing TO (the previous state)
      if (newIndex >= 0) {
        return state.entries[newIndex];
      }
      return null;
    },

    redo: () => {
      const state = get();
      if (state.currentIndex >= state.entries.length - 1) return null;
      const newIndex = state.currentIndex + 1;
      set({ currentIndex: newIndex });
      return state.entries[newIndex];
    },

    canUndo: () => get().currentIndex >= 0,

    canRedo: () => get().currentIndex < get().entries.length - 1,

    clear: () => set({ entries: [], currentIndex: -1 }),
  };
});

// ─── Convenience: apply history entry to project store ───
import { useProjectStore } from './projectStore';

export function applyHistoryEntry(entry: HistoryEntry | null): void {
  if (!entry) return;
  const project = useProjectStore.getState();

  // Restore layers from snapshots, also restoring per-layer dimensions
  const newLayers = project.layers.map(l => {
    const snap = entry.layerSnapshots.find(s => s.layerId === l.id);
    if (snap) {
      return {
        ...l,
        pixels: clonePixelData(snap.pixels),
        width: entry.width,
        height: entry.height,
      };
    }
    return l;
  });

  useProjectStore.setState({
    layers: newLayers,
    width: entry.width,
    height: entry.height,
    isDirty: true,
  });
}

/** Save the current project state as the initial history entry */
export function saveInitialState(): void {
  const project = useProjectStore.getState();
  useHistoryStore.getState().pushEntry(
    'transform',
    project.layers,
    'Initial state',
    project.width,
    project.height,
  );
}

/** Push a history entry capturing the current layer state (call AFTER mutations) */
export function pushHistory(action: HistoryActionType, description: string): void {
  const project = useProjectStore.getState();
  useHistoryStore.getState().pushEntry(action, project.layers, description, project.width, project.height);
}

/** Push undo entry capturing the CURRENT state (call BEFORE mutations) */
export function pushHistoryBefore(action: HistoryActionType, description: string): void {
  const project = useProjectStore.getState();
  useHistoryStore.getState().pushEntry(action, project.layers, description, project.width, project.height);
}
