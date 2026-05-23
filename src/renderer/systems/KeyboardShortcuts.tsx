import { useEffect } from 'react';
import { useToolStore } from '@renderer/stores/toolStore';
import { useViewportStore } from '@renderer/stores/viewportStore';
import { useUIStore } from '@renderer/stores/uiStore';
import { useHistoryStore, applyHistoryEntry } from '@renderer/stores/historyStore';
import { useSelectionStore } from '@renderer/stores/selectionStore';
import { useProjectStore } from '@renderer/stores/projectStore';
import { getEngine } from '@renderer/engine/RenderingEngine';
import { copySelection, cutSelection, pasteClipboard } from '@renderer/systems/clipboard';
import type { ToolType } from '@shared/types';
import { TOOLS } from '@shared/types';

/**
 * KeyboardShortcuts - Global keyboard shortcut handler.
 * This component listens for keydown events and dispatches
 * to the appropriate store actions.
 */
export function useKeyboardShortcuts(): void {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey;
      const target = e.target as HTMLElement;
      // Don't intercept if user is typing in an input
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
        return;
      }

      // Tool shortcuts (single key)
      if (!ctrl && !e.shiftKey && !e.altKey) {
        const toolShortcut = mapKeyToTool(e.key.toUpperCase());
        if (toolShortcut) {
          e.preventDefault();
          useToolStore.getState().setActiveTool(toolShortcut);
          return;
        }
      }

      // Space for pan (handled in canvas component via alt)
      if (e.key === ' ' && !ctrl) {
        e.preventDefault();
        // Space+left click panning is handled in canvas's pointer events
        return;
      }

      // Delete / Backspace — clear selected area
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const sel = useSelectionStore.getState();
        if (!sel.active) return;
        e.preventDefault();
        const store = useProjectStore.getState();
        const layer = store.layers.find(l => l.id === store.currentLayerId);
        if (!layer || layer.locked) return;
        // Push undo entry before clearing
        useHistoryStore.getState().pushEntry('erase', store.layers, 'Clear selection', store.width, store.height);
        const newPixels = new Uint8ClampedArray(layer.pixels);
        for (let y = sel.y; y < sel.y + sel.height; y++) {
          for (let x = sel.x; x < sel.x + sel.width; x++) {
            if (x >= 0 && x < store.width && y >= 0 && y < store.height) {
              const i = (y * store.width + x) * 4;
              newPixels[i] = 0; newPixels[i + 1] = 0; newPixels[i + 2] = 0; newPixels[i + 3] = 0;
            }
          }
        }
        useProjectStore.setState({
          layers: store.layers.map(l => l.id === layer.id ? { ...l, pixels: newPixels } : l),
          isDirty: true,
        });
        getEngine().markDirty();
        return;
      }

      // Ctrl+ shortcuts
      if (ctrl) {
        switch (e.key.toLowerCase()) {
          case 'z': {
            e.preventDefault();
            const entry = useHistoryStore.getState().undo();
            applyHistoryEntry(entry);
            getEngine().markDirty();
            break;
          }
          case 'y': {
            e.preventDefault();
            const entry = useHistoryStore.getState().redo();
            applyHistoryEntry(entry);
            getEngine().markDirty();
            break;
          }
          case '0': {
            e.preventDefault();
            useViewportStore.getState().zoomTo100();
            break;
          }
          case '9': {
            e.preventDefault();
            const canvas = document.querySelector('canvas');
            if (canvas) {
              const rect = canvas.getBoundingClientRect();
              const project = useProjectStore.getState();
              useViewportStore.getState().zoomToFit(project.width, project.height, rect.width, rect.height);
            }
            break;
          }
          case '=':
          case '+': {
            e.preventDefault();
            const z = useViewportStore.getState().zoom;
            useViewportStore.getState().setZoom(z + 0.5);
            break;
          }
          case '-': {
            e.preventDefault();
            const z = useViewportStore.getState().zoom;
            useViewportStore.getState().setZoom(z - 0.5);
            break;
          }
          case "'": {
            e.preventDefault();
            useUIStore.getState().toggleGrid();
            break;
          }
          case 'd': {
            e.preventDefault();
            useSelectionStore.getState().clearSelection();
            break;
          }
          case 'a': {
            e.preventDefault();
            const store = useProjectStore.getState();
            useSelectionStore.getState().setSelection(0, 0, store.width, store.height);
            break;
          }
          case 'c': {
            e.preventDefault();
            copySelection();
            break;
          }
          case 'x': {
            e.preventDefault();
            cutSelection();
            break;
          }
          case 'v': {
            e.preventDefault();
            pasteClipboard();
            break;
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}

const keyToToolMap: Record<string, ToolType> = {
  'P': 'pencil',
  'E': 'eraser',
  'G': 'fill',
  'I': 'color_picker',
  'L': 'line',
  'R': 'rectangle',
  'O': 'ellipse',
  'S': 'selection',
  'V': 'move',
  'H': 'shade',
};

function mapKeyToTool(key: string): ToolType | null {
  return keyToToolMap[key] ?? null;
}

/**
 * KeyboardShortcutsProvider - mounts the keyboard shortcut hook.
 */
export const KeyboardShortcutsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useKeyboardShortcuts();
  return <>{children}</>;
};
