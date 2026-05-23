import { create } from 'zustand';
import { createLayer } from '@shared/types';
import type { Layer, ProjectMetadata, RGBA } from '@shared/types';
import { clonePixelData } from '@shared/types';

interface ProjectState {
  name: string;
  width: number;
  height: number;
  layers: Layer[];
  currentLayerId: string | null;
  palette: RGBA[];
  filePath: string | null;
  metadata: ProjectMetadata;
  isDirty: boolean;

  // Actions
  newProject: (name: string, width: number, height: number) => void;
  isProjectOpen: boolean;
  openProject: () => void;
  resizeCanvas: (width: number, height: number) => void;
  setFilePath: (path: string | null) => void;
  setDirty: (dirty: boolean) => void;
  setLayers: (layers: Layer[]) => void;
  setCurrentLayerId: (id: string | null) => void;
  setName: (name: string) => void;
  reset: () => void;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

const DEFAULT_PALETTE: RGBA[] = [
  { r: 0, g: 0, b: 0, a: 255 },
  { r: 255, g: 255, b: 255, a: 255 },
  { r: 255, g: 0, b: 0, a: 255 },
  { r: 0, g: 255, b: 0, a: 255 },
  { r: 0, g: 0, b: 255, a: 255 },
  { r: 255, g: 255, b: 0, a: 255 },
  { r: 255, g: 0, b: 255, a: 255 },
  { r: 0, g: 255, b: 255, a: 255 },
];

function createInitialState(name: string, width: number, height: number) {
  const bgLayer = createLayer(generateId(), 'Background', width, height, 0);
  // Fill background with white
  for (let i = 0; i < bgLayer.pixels.length; i += 4) {
    bgLayer.pixels[i] = 255;
    bgLayer.pixels[i + 1] = 255;
    bgLayer.pixels[i + 2] = 255;
    bgLayer.pixels[i + 3] = 255;
  }
  const layer1 = createLayer(generateId(), 'Layer 1', width, height, 1);
  return {
    name,
    width,
    height,
    layers: [bgLayer, layer1],
    currentLayerId: layer1.id,
    palette: DEFAULT_PALETTE.map(c => ({ ...c })),
    filePath: null,
    metadata: {
      name,
      createdAt: new Date().toISOString(),
      modifiedAt: new Date().toISOString(),
      version: 1,
    },
    isDirty: false,
  };
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  ...createInitialState('Untitled', 64, 64),
  isProjectOpen: false,

  openProject: () => set({ isProjectOpen: true }),

  newProject: (name, width, height) => {
    set({ ...createInitialState(name, width, height), isProjectOpen: true });
  },

  resizeCanvas: (width, height) => {
    const { layers } = get();
    const newLayers = layers.map(layer => {
      const newPixels = new Uint8ClampedArray(width * height * 4);
      // Copy old pixels where they fit
      for (let y = 0; y < Math.min(layer.height, height); y++) {
        for (let x = 0; x < Math.min(layer.width, width); x++) {
          const oldI = (y * layer.width + x) * 4;
          const newI = (y * width + x) * 4;
          newPixels[newI] = layer.pixels[oldI];
          newPixels[newI + 1] = layer.pixels[oldI + 1];
          newPixels[newI + 2] = layer.pixels[oldI + 2];
          newPixels[newI + 3] = layer.pixels[oldI + 3];
        }
      }
      return { ...layer, pixels: newPixels, width, height };
    });
    set({ layers: newLayers, width, height, isDirty: true });
  },

  setFilePath: (path) => set({ filePath: path }),
  setDirty: (dirty) => set({ isDirty: dirty }),
  setLayers: (layers) => set({ layers, isDirty: true }),
  setCurrentLayerId: (id) => set({ currentLayerId: id }),
  setName: (name) => set({ name, isDirty: true }),
  reset: () => set(createInitialState('Untitled', 64, 64)),
}));

// ─── Layer Operations (as standalone functions for flexibility) ───

export function addLayer(name: string): void {
  const store = useProjectStore.getState();
  const width = store.width;
  const height = store.height;
  const maxIndex = Math.max(...store.layers.map(l => l.index), 0);
  const layer = createLayer(generateId(), name, width, height, maxIndex + 1);
  useProjectStore.setState({
    layers: [...store.layers, layer],
    currentLayerId: layer.id,
    isDirty: true,
  });
}

export function removeLayer(layerId: string): void {
  const store = useProjectStore.getState();
  if (store.layers.length <= 1) return; // Keep at least one layer
  const newLayers = store.layers.filter(l => l.id !== layerId);
  const newCurrentId = store.currentLayerId === layerId
    ? (newLayers[newLayers.length - 1]?.id ?? null)
    : store.currentLayerId;
  useProjectStore.setState({ layers: newLayers, currentLayerId: newCurrentId, isDirty: true });
}

export function updateLayer(layerId: string, changes: Partial<Layer>): void {
  const store = useProjectStore.getState();
  const newLayers = store.layers.map(l =>
    l.id === layerId ? { ...l, ...changes } : l
  );
  useProjectStore.setState({ layers: newLayers, isDirty: true });
}

export function reorderLayer(layerId: string, newIndex: number): void {
  const store = useProjectStore.getState();
  const layers = [...store.layers];
  const idx = layers.findIndex(l => l.id === layerId);
  if (idx === -1) return;
  const [layer] = layers.splice(idx, 1);
  layers.splice(newIndex, 0, layer);
  const reindexed = layers.map((l, i) => ({ ...l, index: i }));
  useProjectStore.setState({ layers: reindexed, isDirty: true });
}

export function getCurrentLayer(): Layer | null {
  const store = useProjectStore.getState();
  return store.layers.find(l => l.id === store.currentLayerId) ?? null;
}

export function duplicateLayer(layerId: string): void {
  const store = useProjectStore.getState();
  const source = store.layers.find(l => l.id === layerId);
  if (!source) return;
  const maxIndex = Math.max(...store.layers.map(l => l.index), 0);
  const newLayer = createLayer(generateId(), source.name + ' copy', source.width, source.height, maxIndex + 1);
  newLayer.pixels.set(source.pixels);
  newLayer.opacity = source.opacity;
  newLayer.blendMode = source.blendMode;
  newLayer.visible = source.visible;
  useProjectStore.setState({
    layers: [...store.layers, newLayer],
    currentLayerId: newLayer.id,
    isDirty: true,
  });
}
