import React, { useRef, useEffect, useCallback, useState } from 'react';
import { useProjectStore } from '@renderer/stores/projectStore';
import { useToolStore } from '@renderer/stores/toolStore';
import { useViewportStore } from '@renderer/stores/viewportStore';
import { useUIStore } from '@renderer/stores/uiStore';
import { useSelectionStore } from '@renderer/stores/selectionStore';
import { getEngine } from '@renderer/engine/RenderingEngine';
import { useColorStore } from '@renderer/stores/colorStore';
import { useTheme } from '@renderer/hooks/useTheme';
import type { ToolPointerEvent, PixelData } from '@shared/types';
import { clonePixelData, getPixelIndex } from '@shared/types';
import { pushHistory } from '@renderer/stores/historyStore';

export const PixelCanvas: React.FC = () => {
  const theme = useTheme();
  const c = theme.colors;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animFrameRef = useRef<number>(0);
  const canvasSizeRef = useRef({ width: 0, height: 0 });

  // Pan state
  const isPanningRef = useRef(false);
  const spaceDownRef = useRef(false);

  // Subscribe to stores
  const layers = useProjectStore((s) => s.layers);
  const primaryColor = useColorStore((s) => s.primaryColor);
  const activeTool = useToolStore((s) => s.activeTool);
  const setStatusText = useUIStore((s) => s.setStatusText);
  const setCursorPosition = useUIStore((s) => s.setCursorPosition);
  const resetStroke = useToolStore((s) => s.resetStroke);

  // Tool registry
  const toolRegistryRef = useRef<import('@renderer/tools/ToolRegistry').ToolRegistry | null>(null);

  // Callbacks ref (stable)
  const callbacksRef = useRef({
    getLayer: () => {
      const layers = useProjectStore.getState().layers;
      const currentId = useProjectStore.getState().currentLayerId;
      return layers.find(l => l.id === currentId) ?? null;
    },
    getPrimaryColor: () => ({
      r: useColorStore.getState().primaryColor.r,
      g: useColorStore.getState().primaryColor.g,
      b: useColorStore.getState().primaryColor.b,
      a: useColorStore.getState().primaryColor.a,
    }),
    getSecondaryColor: () => ({
      r: useColorStore.getState().secondaryColor.r,
      g: useColorStore.getState().secondaryColor.g,
      b: useColorStore.getState().secondaryColor.b,
      a: useColorStore.getState().secondaryColor.a,
    }),
    getToolSize: () => useToolStore.getState().toolSize,
    getToolOpacity: () => useToolStore.getState().toolOpacity,
    pushHistory: (desc: string) => pushHistory('draw', desc),
    markDirty: () => getEngine().markDirty(),
    applyPixels: (layerId: string, pixels: PixelData, _x: number, _y: number, w: number, h: number) => {
      const store = useProjectStore.getState();
      const sel = useSelectionStore.getState();
      const newLayers = store.layers.map(l => {
        if (l.id !== layerId) return l;
        let newPixels: PixelData;
        if (sel.active) {
          // Only apply changes within the selection bounds
          newPixels = clonePixelData(l.pixels);
          const x1 = Math.max(0, sel.x);
          const y1 = Math.max(0, sel.y);
          const x2 = Math.min(w, sel.x + sel.width);
          const y2 = Math.min(h, sel.y + sel.height);
          for (let y = y1; y < y2; y++) {
            for (let x = x1; x < x2; x++) {
              const i = getPixelIndex(x, y, w);
              newPixels[i] = pixels[i];
              newPixels[i + 1] = pixels[i + 1];
              newPixels[i + 2] = pixels[i + 2];
              newPixels[i + 3] = pixels[i + 3];
            }
          }
        } else {
          newPixels = clonePixelData(pixels);
        }
        return { ...l, pixels: newPixels };
      });
      useProjectStore.setState({ layers: newLayers, isDirty: true });
      getEngine().markDirty();
    },
    getLayerPixels: (layerId: string) => {
      const layers = useProjectStore.getState().layers;
      const layer = layers.find(l => l.id === layerId);
      return layer ? layer.pixels : null;
    },
    getAllLayerPixels: () => useProjectStore.getState().layers.map(l => ({ layerId: l.id, pixels: l.pixels })),
    getSelection: () => useSelectionStore.getState(),
    getCanvasSize: () => ({ width: useProjectStore.getState().width, height: useProjectStore.getState().height }),
  });

  useEffect(() => {
    import('@renderer/tools/ToolRegistry').then(({ ToolRegistry }) => {
      const registry = new ToolRegistry();
      registry.initialize(callbacksRef.current);
      toolRegistryRef.current = registry;
    });
  }, []);

  // ResizeObserver - only resize canvas when container actually changes size
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        canvasSizeRef.current = { width: Math.floor(width), height: Math.floor(height) };
      }
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const render = () => {
      const { width, height } = canvasSizeRef.current;
      if (width === 0 || height === 0) return;

      const dpr = window.devicePixelRatio;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;

      const storeLayers = useProjectStore.getState().layers;
      const vp = useViewportStore.getState();
      const ui = useUIStore.getState();

      if (storeLayers.length > 0) {
        getEngine().render(
          ctx, width, height,
          storeLayers,
          { zoom: vp.zoom, panX: vp.panX, panY: vp.panY },
          ui.showGrid, ui.showCheckerboard,
          ui.gridSize,
        );
      }
    };

    const loop = () => {
      render();
      animFrameRef.current = requestAnimationFrame(loop);
    };
    loop();

    return () => cancelAnimationFrame(animFrameRef.current);
  }, []);

  // Mark engine dirty when layers change
  useEffect(() => {
    getEngine().markDirty();
  }, [layers, primaryColor]);

  // Global keyboard listeners for space key (pan mode)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' && !e.repeat) {
        spaceDownRef.current = true;
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        spaceDownRef.current = false;
        isPanningRef.current = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const screenToCanvas = useCallback((clientX: number, clientY: number): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const vp = useViewportStore.getState();
    return {
      x: Math.floor((mx - vp.panX) / vp.zoom),
      y: Math.floor((my - vp.panY) / vp.zoom),
    };
  }, []);

  const buildEvent = useCallback((e: React.PointerEvent): ToolPointerEvent => {
    const pos = screenToCanvas(e.clientX, e.clientY);
    return {
      x: pos.x,
      y: pos.y,
      screenX: e.clientX,
      screenY: e.clientY,
      pressure: (e as any).pressure ?? 1,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
      ctrlKey: e.ctrlKey,
      button: e.button,
    };
  }, [screenToCanvas]);

  const shouldPan = useCallback((e: React.PointerEvent): boolean => {
    // Middle mouse button, alt+left, or space+left
    return e.button === 1 || (e.button === 0 && e.altKey) || (e.button === 0 && spaceDownRef.current);
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (shouldPan(e)) {
      isPanningRef.current = true;
      return;
    }
    // Only left button for tools
    if (e.button !== 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    const tool = toolRegistryRef.current?.getTool(activeTool);
    if (tool) {
      tool.onPointerDown(buildEvent(e));
      setStatusText(`${activeTool} tool active`);
    }
  }, [activeTool, buildEvent, setStatusText, shouldPan]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    const pos = screenToCanvas(e.clientX, e.clientY);
    setCursorPosition(`${pos.x}, ${pos.y}`);

    if (isPanningRef.current) {
      useViewportStore.getState().panBy(e.movementX, e.movementY);
      return;
    }

    const tool = toolRegistryRef.current?.getTool(activeTool);
    if (tool) {
      tool.onPointerMove(buildEvent(e));
    }
  }, [activeTool, screenToCanvas, setCursorPosition, buildEvent]);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (isPanningRef.current) {
      isPanningRef.current = false;
      return;
    }
    if (e.button !== 0) return;

    const canvas = canvasRef.current;
    if (canvas) canvas.releasePointerCapture(e.pointerId);
    const tool = toolRegistryRef.current?.getTool(activeTool);
    if (tool) {
      tool.onPointerUp(buildEvent(e));
    }
    resetStroke();
    setStatusText('Ready');
  }, [activeTool, buildEvent, resetStroke, setStatusText]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const vp = useViewportStore.getState();
    useViewportStore.getState().zoomAtPoint(delta * vp.zoom, cx, cy);
  }, []);

  // Prevent context menu in canvas
  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
  }, []);

  return (
    <div className="canvas-card panel">
      <div
        ref={containerRef}
        className="canvas-frame"
        style={{
          cursor: 'crosshair',
        }}
      >
        <canvas
          ref={canvasRef}
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onWheel={handleWheel}
          onContextMenu={handleContextMenu}
        />
      </div>
    </div>
  );
};
