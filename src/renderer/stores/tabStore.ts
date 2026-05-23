import { create } from 'zustand';
import { useProjectStore } from './projectStore';
import { useHistoryStore, saveInitialState } from './historyStore';
import { useViewportStore } from './viewportStore';
import { useSelectionStore } from './selectionStore';
import { useColorStore } from './colorStore';
import { getEngine } from '@renderer/engine/RenderingEngine';
import type { Layer, HistoryEntry, RGBA, ProjectMetadata } from '@shared/types';

// ─── Types ───

interface TabInfo {
  id: string;
  name: string;
  filePath: string | null;
}

interface StoreSnapshot {
  project: {
    name: string;
    width: number;
    height: number;
    layers: Layer[];
    currentLayerId: string | null;
    palette: RGBA[];
    filePath: string | null;
    metadata: ProjectMetadata;
    isDirty: boolean;
  };
  history: {
    entries: HistoryEntry[];
    currentIndex: number;
  };
  viewport: {
    zoom: number;
    panX: number;
    panY: number;
  };
  selection: {
    x: number;
    y: number;
    width: number;
    height: number;
    active: boolean;
  };
}

interface TabState {
  tabs: TabInfo[];
  activeTabId: string | null;
  snapshots: Record<string, StoreSnapshot>;

  createNewTab: (name: string, w: number, h: number) => string;
  openFileInTab: (filePath: string, projectData: {
    name: string;
    width: number;
    height: number;
    layers: Layer[];
    palette: RGBA[];
    currentLayerId: string | null;
    metadata: ProjectMetadata;
  }) => string;
  switchTab: (id: string) => void;
  closeTab: (id: string) => void;
  getActiveTab: () => TabInfo | null;
}

// ─── Helpers ───

function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

function captureSnapshot(): StoreSnapshot {
  const p = useProjectStore.getState();
  const h = useHistoryStore.getState();
  const v = useViewportStore.getState();
  const s = useSelectionStore.getState();
  return {
    project: {
      name: p.name,
      width: p.width,
      height: p.height,
      layers: p.layers,
      currentLayerId: p.currentLayerId,
      palette: p.palette,
      filePath: p.filePath,
      metadata: p.metadata,
      isDirty: p.isDirty,
    },
    history: {
      entries: h.entries,
      currentIndex: h.currentIndex,
    },
    viewport: {
      zoom: v.zoom,
      panX: v.panX,
      panY: v.panY,
    },
    selection: {
      x: s.x,
      y: s.y,
      width: s.width,
      height: s.height,
      active: s.active,
    },
  };
}

function restoreSnapshot(snapshot: StoreSnapshot): void {
  useProjectStore.setState(snapshot.project);
  useHistoryStore.setState(snapshot.history);
  useViewportStore.setState(snapshot.viewport);
  useSelectionStore.setState(snapshot.selection);
  getEngine().markDirty();
}

/** Try to find the nearest tab index to switch to after closing */
function getNearestTabIndex(tabs: TabInfo[], closedIndex: number): number | null {
  if (tabs.length === 0) return null;
  if (closedIndex >= tabs.length) return tabs.length - 1;
  return Math.min(closedIndex, tabs.length - 1);
}

// ─── Store ───

export const useTabStore = create<TabState>((set, get) => ({
  tabs: [],
  activeTabId: null,
  snapshots: {},

  createNewTab: (name, w, h) => {
    const state = get();
    const id = generateId();

    // Save current tab's snapshot before creating the new one
    if (state.activeTabId) {
      const snapshots = { ...state.snapshots, [state.activeTabId]: captureSnapshot() };
      set({ snapshots });
    }

    // Create the new project in the global stores
    useProjectStore.getState().newProject(name, w, h);
    useHistoryStore.getState().clear();
    saveInitialState();
    useViewportStore.setState({ zoom: 1, panX: 0, panY: 0 });
    useSelectionStore.getState().clearSelection();

    // Capture snapshot for the new tab
    const snapshot = captureSnapshot();

    const newTabs = [...state.tabs, { id, name, filePath: null }];
    const newSnapshots = { ...state.snapshots, [id]: snapshot };

    set({
      tabs: newTabs,
      activeTabId: id,
      snapshots: newSnapshots,
    });

    // Zoom to fit after canvas mounts, then update snapshot
    requestAnimationFrame(() => {
      const canvas = document.querySelector('canvas');
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const p = useProjectStore.getState();
        useViewportStore.getState().zoomToFit(p.width, p.height, rect.width, rect.height);
        // Update snapshot with fitted viewport
        const updated = captureSnapshot();
        set((s) => ({ snapshots: { ...s.snapshots, [id]: updated } }));
      }
    });

    return id;
  },

  openFileInTab: (filePath, projectData) => {
    const state = get();
    const id = generateId();
    const name = projectData.name || 'Untitled';

    // Save current tab's snapshot
    if (state.activeTabId) {
      const snapshots = { ...state.snapshots, [state.activeTabId]: captureSnapshot() };
      set({ snapshots });
    }

    // Load project data into stores
    useProjectStore.setState({
      ...projectData,
      filePath,
      isDirty: false,
      isProjectOpen: true,
    });
    if (projectData.palette && projectData.palette.length > 0) {
      useColorStore.getState().setPalette(projectData.palette);
    }
    useHistoryStore.getState().clear();
    saveInitialState();
    useViewportStore.setState({ zoom: 1, panX: 0, panY: 0 });
    useSelectionStore.getState().clearSelection();
    getEngine().markDirty();

    // Capture snapshot for the new tab
    const snapshot = captureSnapshot();

    const newTabs = [...state.tabs, { id, name, filePath }];
    const newSnapshots = { ...state.snapshots, [id]: snapshot };

    set({
      tabs: newTabs,
      activeTabId: id,
      snapshots: newSnapshots,
    });

    // Zoom to fit after canvas mounts
    requestAnimationFrame(() => {
      const canvas = document.querySelector('canvas');
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const p = useProjectStore.getState();
        useViewportStore.getState().zoomToFit(p.width, p.height, rect.width, rect.height);
        const updated = captureSnapshot();
        set((s) => ({ snapshots: { ...s.snapshots, [id]: updated } }));
      }
    });

    return id;
  },

  switchTab: (id) => {
    const state = get();
    if (id === state.activeTabId) return;

    // Save current tab's snapshot
    if (state.activeTabId) {
      const snapshots = { ...state.snapshots, [state.activeTabId]: captureSnapshot() };
      set({ snapshots });
    }

    // Restore target tab's snapshot
    const snapshot = state.snapshots[id];
    if (snapshot) {
      restoreSnapshot(snapshot);
    }

    set({ activeTabId: id });
  },

  closeTab: (id) => {
    const state = get();
    const idx = state.tabs.findIndex(t => t.id === id);
    if (idx === -1) return;

    // Save the snapshot of the current tab if it's the one being closed
    if (id === state.activeTabId) {
      // Capture current state into the snapshot before removing
      const snapshots = { ...state.snapshots, [id]: captureSnapshot() };
      set({ snapshots });
    }

    // Remove the tab and its snapshot
    const newTabs = state.tabs.filter(t => t.id !== id);
    const newSnapshots = { ...state.snapshots };
    delete newSnapshots[id];

    let newActiveId = state.activeTabId;
    if (id === state.activeTabId) {
      // Switch to nearest remaining tab
      const nearest = getNearestTabIndex(newTabs, idx);
      newActiveId = nearest !== null ? newTabs[nearest].id : null;

      // Restore the new active tab's snapshot
      if (newActiveId && newSnapshots[newActiveId]) {
        restoreSnapshot(newSnapshots[newActiveId]);
      }
    }

    set({
      tabs: newTabs,
      activeTabId: newActiveId,
      snapshots: newSnapshots,
    });
  },

  getActiveTab: () => {
    const state = get();
    if (!state.activeTabId) return null;
    return state.tabs.find(t => t.id === state.activeTabId) ?? null;
  },
}));
