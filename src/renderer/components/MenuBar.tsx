import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useProjectStore, addLayer } from '@renderer/stores/projectStore';
import { useViewportStore } from '@renderer/stores/viewportStore';
import { useUIStore } from '@renderer/stores/uiStore';
import { useSelectionStore } from '@renderer/stores/selectionStore';
import { useHistoryStore, pushHistory, pushHistoryBefore, applyHistoryEntry } from '@renderer/stores/historyStore';
import { useTabStore } from '@renderer/stores/tabStore';
import { getEngine } from '@renderer/engine/RenderingEngine';
import { serializeProject, deserializeProject, pixelsToPNGBlob, pixelsToJPEGBlob } from '@renderer/engine/FileSystem';
import { clonePixelData, getPixelIndex } from '@shared/types';
import type { RGBA } from '@shared/types';
import { useColorStore } from '@renderer/stores/colorStore';
import { duplicateLayer } from '@renderer/stores/projectStore';
import { compositePixels } from '@shared/color';
import { openFileDialog, saveFile, saveFileAs } from '@renderer/systems/IPC';
import { copySelection as clipboardCopy, cutSelection as clipboardCut, pasteClipboard } from '@renderer/systems/clipboard';
import { NewProjectDialog } from './NewProjectDialog';

interface MenuItem {
  label: string;
  action?: () => void;
  shortcut?: string;
  divider?: boolean;
}

export const MenuBar: React.FC = () => {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    if (openMenu) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [openMenu]);

  // ─── Modals ───

  const handleNewProject = useCallback((name: string, w: number, h: number) => {
    useTabStore.getState().createNewTab(name, w, h);
    setShowNewDialog(false);
    setOpenMenu(null);
  }, []);

  // ─── File Actions ───

  const newProject = useCallback(() => {
    setShowNewDialog(true);
    setOpenMenu(null);
  }, []);

  const openProject = useCallback(async () => {
    try {
      const response = await openFileDialog();
      if (!response) return;
      const { buffer, filePath } = response;
      const project = deserializeProject(buffer);
      if (project) {
        useTabStore.getState().openFileInTab(filePath, {
          name: project.metadata.name,
          width: project.width,
          height: project.height,
          layers: project.layers,
          palette: project.palette,
          currentLayerId: project.currentLayerId,
          metadata: project.metadata,
        });
      } else {
        alert('Invalid project file.');
      }
    } catch (err) {
      console.error('Open failed:', err);
    }
    setOpenMenu(null);
  }, []);

  const saveProject = useCallback(async () => {
    const store = useProjectStore.getState();
    const project = {
      metadata: { ...store.metadata, modifiedAt: new Date().toISOString() },
      width: store.width,
      height: store.height,
      layers: store.layers,
      palette: useColorStore.getState().palette,
      currentLayerId: store.currentLayerId,
    };
    const buffer = serializeProject(project);
    try {
      if (store.filePath) {
        await saveFile({ buffer, filePath: store.filePath });
        useProjectStore.setState({ isDirty: false });
      } else {
        const filePath = await saveFileAs({ buffer, defaultName: `${store.name}.pixelforge` });
        if (filePath) useProjectStore.setState({ filePath, isDirty: false });
      }
    } catch (err) {
      console.error('Save failed:', err);
    }
    setOpenMenu(null);
  }, []);

  const saveProjectAs = useCallback(async () => {
    const store = useProjectStore.getState();
    const project = {
      metadata: { ...store.metadata, modifiedAt: new Date().toISOString() },
      width: store.width,
      height: store.height,
      layers: store.layers,
      palette: useColorStore.getState().palette,
      currentLayerId: store.currentLayerId,
    };
    const buffer = serializeProject(project);
    try {
      const filePath = await saveFileAs({ buffer, defaultName: `${store.name}.pixelforge` });
      if (filePath) useProjectStore.setState({ filePath, isDirty: false });
    } catch (err) {
      console.error('Save As failed:', err);
    }
    setOpenMenu(null);
  }, []);

  const exportPNG = useCallback(async () => {
    const store = useProjectStore.getState();
    const pixels = getEngine().getCompositePixels(store.layers, store.width, store.height);
    const blob = await pixelsToPNGBlob(pixels, store.width, store.height);
    const buf = new Uint8Array(await blob.arrayBuffer()).buffer;
    try { await saveFileAs({ buffer: buf, defaultName: `${store.name}.png` }); }
    catch (err) { console.error('Export failed:', err); }
    setOpenMenu(null);
  }, []);

  const exportJPG = useCallback(async () => {
    const store = useProjectStore.getState();
    const pixels = getEngine().getCompositePixels(store.layers, store.width, store.height);
    const blob = await pixelsToJPEGBlob(pixels, store.width, store.height);
    const buf = new Uint8Array(await blob.arrayBuffer()).buffer;
    try { await saveFileAs({ buffer: buf, defaultName: `${store.name}.jpg` }); }
    catch (err) { console.error('Export JPG failed:', err); }
    setOpenMenu(null);
  }, []);

  // ─── Edit Actions ───

  const undo = useCallback(() => {
    const entry = useHistoryStore.getState().undo();
    applyHistoryEntry(entry);
    getEngine().markDirty();
    setOpenMenu(null);
  }, []);

  const redo = useCallback(() => {
    const entry = useHistoryStore.getState().redo();
    applyHistoryEntry(entry);
    getEngine().markDirty();
    setOpenMenu(null);
  }, []);

  // ─── Image Actions ───

  const flipHorizontal = useCallback(() => {
    const store = useProjectStore.getState();
    const sel = useSelectionStore.getState();
    pushHistoryBefore('flip', 'Flip horizontal');
    const newLayers = store.layers.map(l => {
      if (sel.active && l.id === store.currentLayerId) {
        return { ...l, pixels: flipLayerRegion(l.pixels, store.width, sel, 'horizontal') };
      }
      if (!sel.active) return { ...l, pixels: flipPixels(l.pixels, l.width, l.height, 'horizontal') };
      return l;
    });
    useProjectStore.setState({ layers: newLayers, isDirty: true });
    getEngine().markDirty();
    setOpenMenu(null);
  }, []);

  const flipVertical = useCallback(() => {
    const store = useProjectStore.getState();
    const sel = useSelectionStore.getState();
    pushHistoryBefore('flip', 'Flip vertical');
    const newLayers = store.layers.map(l => {
      if (sel.active && l.id === store.currentLayerId) {
        return { ...l, pixels: flipLayerRegion(l.pixels, store.width, sel, 'vertical') };
      }
      if (!sel.active) return { ...l, pixels: flipPixels(l.pixels, l.width, l.height, 'vertical') };
      return l;
    });
    useProjectStore.setState({ layers: newLayers, isDirty: true });
    getEngine().markDirty();
    setOpenMenu(null);
  }, []);

  const rotateCW = useCallback(() => {
    const store = useProjectStore.getState();
    pushHistoryBefore('rotate', 'Rotate 90° CW');
    const newLayers = store.layers.map(l => ({
      ...l,
      pixels: rotatePixels(l.pixels, l.width, l.height, 90),
      width: l.height,
      height: l.width,
    }));
    useProjectStore.setState({ layers: newLayers, width: store.height, height: store.width, isDirty: true });
    getEngine().markDirty();
    setOpenMenu(null);
  }, []);

  const rotateCCW = useCallback(() => {
    const store = useProjectStore.getState();
    pushHistoryBefore('rotate', 'Rotate 90° CCW');
    const newLayers = store.layers.map(l => ({
      ...l,
      pixels: rotatePixels(l.pixels, l.width, l.height, -90),
      width: l.height,
      height: l.width,
    }));
    useProjectStore.setState({ layers: newLayers, width: store.height, height: store.width, isDirty: true });
    getEngine().markDirty();
    setOpenMenu(null);
  }, []);

  const resizeCanvas = useCallback(() => {
    const store = useProjectStore.getState();
    const w = parseInt(prompt('New width:', String(store.width)) || String(store.width));
    const h = parseInt(prompt('New height:', String(store.height)) || String(store.height));
    if (isNaN(w) || isNaN(h) || w < 1 || h < 1) return;
    pushHistoryBefore('resize', 'Resize canvas');
    useProjectStore.getState().resizeCanvas(w, h);
    getEngine().markDirty();
    setOpenMenu(null);
    requestAnimationFrame(() => {
      const canvas = document.querySelector('canvas');
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const p = useProjectStore.getState();
        useViewportStore.getState().zoomToFit(p.width, p.height, rect.width, rect.height);
      }
    });
  }, []);

  /** Nearest-neighbor image resize (scales pixels) */
  const resizeImage = useCallback(() => {
    const store = useProjectStore.getState();
    const w = parseInt(prompt('New width:', String(store.width)) || String(store.width));
    const h = parseInt(prompt('New height:', String(store.height)) || String(store.height));
    if (isNaN(w) || isNaN(h) || w < 1 || h < 1 || w > 4096 || h > 4096) return;
    pushHistoryBefore('resize', 'Resize image');
    const newLayers = store.layers.map(layer => {
      const newPixels = new Uint8ClampedArray(w * h * 4);
      const xRatio = layer.width / w;
      const yRatio = layer.height / h;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const srcX = Math.floor(x * xRatio);
          const srcY = Math.floor(y * yRatio);
          const srcI = (srcY * layer.width + srcX) * 4;
          const dstI = (y * w + x) * 4;
          newPixels[dstI] = layer.pixels[srcI];
          newPixels[dstI + 1] = layer.pixels[srcI + 1];
          newPixels[dstI + 2] = layer.pixels[srcI + 2];
          newPixels[dstI + 3] = layer.pixels[srcI + 3];
        }
      }
      return { ...layer, pixels: newPixels, width: w, height: h };
    });
    useProjectStore.setState({ layers: newLayers, width: w, height: h, isDirty: true });
    getEngine().markDirty();
    setOpenMenu(null);
    requestAnimationFrame(() => {
      const canvas = document.querySelector('canvas');
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const p = useProjectStore.getState();
        useViewportStore.getState().zoomToFit(p.width, p.height, rect.width, rect.height);
      }
    });
  }, []);

  const cropToSelection = useCallback(() => {
    const sel = useSelectionStore.getState();
    if (!sel.active) return;
    const store = useProjectStore.getState();
    pushHistoryBefore('resize', 'Crop to selection');
    const newLayers = store.layers.map(l => {
      const newPixels = new Uint8ClampedArray(sel.width * sel.height * 4);
      for (let y = 0; y < sel.height; y++) {
        for (let x = 0; x < sel.width; x++) {
          const srcI = getPixelIndex(sel.x + x, sel.y + y, store.width);
          const dstI = getPixelIndex(x, y, sel.width);
          newPixels[dstI] = l.pixels[srcI];
          newPixels[dstI + 1] = l.pixels[srcI + 1];
          newPixels[dstI + 2] = l.pixels[srcI + 2];
          newPixels[dstI + 3] = l.pixels[srcI + 3];
        }
      }
      return { ...l, pixels: newPixels, width: sel.width, height: sel.height };
    });
    useProjectStore.setState({ layers: newLayers, width: sel.width, height: sel.height, isDirty: true });
    useSelectionStore.getState().clearSelection();
    getEngine().markDirty();
    setOpenMenu(null);
  }, []);

  const mergeDown = useCallback(() => {
    const store = useProjectStore.getState();
    const currentIdx = store.layers.findIndex(l => l.id === store.currentLayerId);
    if (currentIdx <= 0) return;
    const current = store.layers[currentIdx];
    const below = store.layers[currentIdx - 1];
    pushHistoryBefore('transform', 'Merge down');
    const newPixels = clonePixelData(below.pixels);
    compositePixels(newPixels, current.pixels, current.blendMode, current.opacity);
    const newLayers = store.layers
      .filter(l => l.id !== current.id)
      .map((l, i) => l.id === below.id ? { ...l, pixels: newPixels } : { ...l, index: i });
    useProjectStore.setState({ layers: newLayers, currentLayerId: below.id, isDirty: true });
    getEngine().markDirty();
    setOpenMenu(null);
  }, []);

  const flattenImage = useCallback(() => {
    const store = useProjectStore.getState();
    pushHistoryBefore('transform', 'Flatten image');
    const pixels = getEngine().getCompositePixels(store.layers, store.width, store.height);
    const flatLayer = {
      id: 'flat-' + Date.now(),
      name: 'Flattened',
      width: store.width,
      height: store.height,
      pixels,
      opacity: 255,
      visible: true,
      locked: false,
      blendMode: 'normal' as const,
      index: 0,
    };
    useProjectStore.setState({ layers: [flatLayer], currentLayerId: flatLayer.id, isDirty: true });
    getEngine().markDirty();
    setOpenMenu(null);
  }, []);

  const copySelection = useCallback(() => {
    clipboardCopy();
    setOpenMenu(null);
  }, []);

  const cutSelection = useCallback(() => {
    clipboardCut();
    setOpenMenu(null);
  }, []);

  const pasteClipboardCallback = useCallback(() => {
    pasteClipboard();
    setOpenMenu(null);
  }, []);

  const selectAll = useCallback(() => {
    const store = useProjectStore.getState();
    useSelectionStore.getState().setSelection(0, 0, store.width, store.height);
    setOpenMenu(null);
  }, []);

  const deselect = useCallback(() => {
    useSelectionStore.getState().clearSelection();
    setOpenMenu(null);
  }, []);

  const menuItems: Record<string, MenuItem[]> = {
    File: [
      { label: 'New Project', action: newProject, shortcut: 'Ctrl+N' },
      { label: 'Open...', action: openProject, shortcut: 'Ctrl+O' },
      { label: 'Save', action: saveProject, shortcut: 'Ctrl+S' },
      { label: 'Save As...', action: saveProjectAs, shortcut: 'Ctrl+Shift+S' },
      { label: '', divider: true },
      { label: 'Export PNG...', action: exportPNG, shortcut: 'Ctrl+E' },
      { label: 'Export JPG...', action: exportJPG },
      { label: '', divider: true },
      { label: 'Exit', action: () => window.close() },
    ],
    Edit: [
      { label: 'Undo', action: undo, shortcut: 'Ctrl+Z' },
      { label: 'Redo', action: redo, shortcut: 'Ctrl+Y' },
      { label: '', divider: true },
      { label: 'Cut', action: cutSelection, shortcut: 'Ctrl+X' },
      { label: 'Copy', action: copySelection, shortcut: 'Ctrl+C' },
      { label: 'Paste', action: pasteClipboardCallback, shortcut: 'Ctrl+V' },
      { label: '', divider: true },
      { label: 'Select All', action: selectAll, shortcut: 'Ctrl+A' },
      { label: 'Deselect', action: deselect, shortcut: 'Ctrl+D' },
    ],
    Image: [
      { label: 'Flip Horizontal', action: flipHorizontal },
      { label: 'Flip Vertical', action: flipVertical },
      { label: 'Rotate 90° CW', action: rotateCW },
      { label: 'Rotate 90° CCW', action: rotateCCW },
      { label: '', divider: true },
      { label: 'Resize Canvas...', action: resizeCanvas },
      { label: 'Resize Image...', action: resizeImage },
      { label: 'Crop to Selection', action: cropToSelection },
    ],
    Layer: [
      { label: 'Add Layer', action: () => addLayer(`Layer ${useProjectStore.getState().layers.length + 1}`) },
      { label: 'Duplicate Layer', action: () => {
        const id = useProjectStore.getState().currentLayerId;
        if (id) duplicateLayer(id);
      }},
      { label: 'Merge Down', action: mergeDown },
      { label: 'Flatten Image', action: flattenImage },
    ],
    View: [
      { label: 'Toggle Grid', action: () => useUIStore.getState().toggleGrid(), shortcut: "Ctrl+'" },
      { label: 'Zoom In', action: () => useViewportStore.getState().setZoom(useViewportStore.getState().zoom + 0.5), shortcut: 'Ctrl+=' },
      { label: 'Zoom Out', action: () => useViewportStore.getState().setZoom(useViewportStore.getState().zoom - 0.5), shortcut: 'Ctrl+-' },
      { label: 'Zoom to 100%', action: () => useViewportStore.getState().zoomTo100(), shortcut: 'Ctrl+0' },
      { label: 'Zoom to Fit', action: () => {
        const canvas = document.querySelector('canvas');
        if (canvas) {
          const rect = canvas.getBoundingClientRect();
          const project = useProjectStore.getState();
          useViewportStore.getState().zoomToFit(project.width, project.height, rect.width, rect.height);
        }
      }, shortcut: 'Ctrl+9' },
    ],
  };

  return (
    <>
      <NewProjectDialog
        open={showNewDialog}
        onConfirm={handleNewProject}
        onCancel={() => setShowNewDialog(false)}
      />
      <div
        ref={menuRef}
        style={{
          height: 28,
          backgroundColor: '#2d2d2d',
          display: 'flex',
          alignItems: 'center',
          borderBottom: '1px solid #3c3c3c',
          userSelect: 'none',
          flexShrink: 0,
        }}
      >
        {Object.entries(menuItems).map(([name, items]) => (
          <div key={name} style={{ position: 'relative' }}
            onMouseEnter={() => openMenu && setOpenMenu(name)}
          >
            <button
              onClick={() => setOpenMenu(openMenu === name ? null : name)}
              style={{
                padding: '4px 10px',
                background: 'transparent',
                border: 'none',
                color: openMenu === name ? '#fff' : '#bbb',
                cursor: 'pointer',
                fontSize: 12,
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#3c3c3c'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
            >
              {name}
            </button>
            {openMenu === name && (
              <div style={{
                position: 'absolute', top: '100%', left: 0,
                backgroundColor: '#2d2d2d', border: '1px solid #3c3c3c',
                minWidth: 200, zIndex: 1000, boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
              }}>
                {items.map((item, i) =>
                  item.divider ? (
                    <div key={i} style={{ height: 1, backgroundColor: '#3c3c3c', margin: '4px 0' }} />
                  ) : (
                    <button
                      key={i}
                      onClick={item.action}
                      style={{
                        width: '100%', padding: '4px 12px', background: 'transparent',
                        border: 'none', color: '#ccc', cursor: 'pointer', fontSize: 12,
                        textAlign: 'left', display: 'flex', justifyContent: 'space-between',
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#094771'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <span>{item.label}</span>
                      {item.shortcut && <span style={{ color: '#666', fontSize: 11 }}>{item.shortcut}</span>}
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        ))}
        <span style={{ marginLeft: 'auto', paddingRight: 12, fontSize: 12, color: '#666' }}>
          {useProjectStore.getState().name}
          {useProjectStore.getState().isDirty ? ' •' : ''}
        </span>
      </div>
    </>
  );
};

// ─── Pixel Helpers ───

function flipPixels(pixels: Uint8ClampedArray, width: number, height: number, dir: 'horizontal' | 'vertical'): Uint8ClampedArray {
  const result = new Uint8ClampedArray(pixels);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const srcX = dir === 'horizontal' ? (width - 1 - x) : x;
      const srcY = dir === 'vertical' ? (height - 1 - y) : y;
      const srcI = getPixelIndex(srcX, srcY, width);
      const dstI = getPixelIndex(x, y, width);
      result[dstI] = pixels[srcI];
      result[dstI+1] = pixels[srcI+1];
      result[dstI+2] = pixels[srcI+2];
      result[dstI+3] = pixels[srcI+3];
    }
  }
  return result;
}

function flipLayerRegion(pixels: Uint8ClampedArray, cw: number, sel: { x: number; y: number; width: number; height: number }, dir: 'horizontal' | 'vertical'): Uint8ClampedArray {
  const result = clonePixelData(pixels);
  for (let y = 0; y < sel.height; y++) {
    for (let x = 0; x < sel.width; x++) {
      const srcRelX = dir === 'horizontal' ? (sel.width - 1 - x) : x;
      const srcRelY = dir === 'vertical' ? (sel.height - 1 - y) : y;
      const srcI = getPixelIndex(sel.x + srcRelX, sel.y + srcRelY, cw);
      const dstI = getPixelIndex(sel.x + x, sel.y + y, cw);
      result[dstI] = pixels[srcI];
      result[dstI+1] = pixels[srcI+1];
      result[dstI+2] = pixels[srcI+2];
      result[dstI+3] = pixels[srcI+3];
    }
  }
  return result;
}

function rotatePixels(pixels: Uint8ClampedArray, width: number, height: number, angle: 90 | -90): Uint8ClampedArray {
  const nw = height, nh = width;
  const result = new Uint8ClampedArray(nw * nh * 4);
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      const srcX = angle === 90 ? y : nh - 1 - y;
      const srcY = angle === 90 ? nw - 1 - x : x;
      const srcI = getPixelIndex(srcX, srcY, width);
      const dstI = getPixelIndex(x, y, nw);
      result[dstI] = pixels[srcI];
      result[dstI+1] = pixels[srcI+1];
      result[dstI+2] = pixels[srcI+2];
      result[dstI+3] = pixels[srcI+3];
    }
  }
  return result;
}
