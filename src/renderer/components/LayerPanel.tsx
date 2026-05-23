import React, { useState, useCallback } from 'react';
import { useProjectStore, addLayer, removeLayer, updateLayer, reorderLayer, duplicateLayer } from '@renderer/stores/projectStore';
import { pushHistory } from '@renderer/stores/historyStore';
import { BLEND_MODES, BLEND_MODE_LABELS } from '@shared/types';
import type { BlendMode } from '@shared/types';

export const LayerPanel: React.FC = () => {
  const layers = useProjectStore((s) => s.layers);
  const currentLayerId = useProjectStore((s) => s.currentLayerId);
  const setCurrentLayerId = useProjectStore((s) => s.setCurrentLayerId);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const handleAdd = useCallback(() => {
    addLayer(`Layer ${layers.length + 1}`);
    pushHistory('layer_create', 'Create layer');
  }, [layers.length]);

  const handleDelete = useCallback(() => {
    if (currentLayerId && layers.length > 1) {
      removeLayer(currentLayerId);
      pushHistory('layer_delete', 'Delete layer');
    }
  }, [currentLayerId, layers.length]);

  const handleDuplicate = useCallback(() => {
    if (currentLayerId) {
      duplicateLayer(currentLayerId);
      pushHistory('layer_create', 'Duplicate layer');
    }
  }, [currentLayerId]);

  const handleVisibility = useCallback((layerId: string, visible: boolean) => {
    updateLayer(layerId, { visible });
  }, []);

  const handleLock = useCallback((layerId: string, locked: boolean) => {
    updateLayer(layerId, { locked });
  }, []);

  const handleBlendMode = useCallback((layerId: string, blendMode: BlendMode) => {
    updateLayer(layerId, { blendMode });
  }, []);

  const handleOpacity = useCallback((layerId: string, opacity: number) => {
    updateLayer(layerId, { opacity });
  }, []);

  const handleRename = useCallback((layerId: string) => {
    const layer = layers.find(l => l.id === layerId);
    if (layer) {
      setEditingId(layerId);
      setEditName(layer.name);
    }
  }, [layers]);

  const handleRenameSubmit = useCallback((layerId: string) => {
    if (editName.trim()) {
      updateLayer(layerId, { name: editName.trim() });
    }
    setEditingId(null);
  }, [editName]);

  // Sort layers by index descending (top layer first)
  const sortedLayers = [...layers].sort((a, b) => b.index - a.index);

  const handleMoveUp = useCallback((layerId: string) => {
    const layer = layers.find(l => l.id === layerId);
    if (layer && layer.index < layers.length - 1) {
      reorderLayer(layerId, layer.index + 1);
      pushHistory('layer_reorder', 'Reorder layer');
    }
  }, [layers]);

  const handleMoveDown = useCallback((layerId: string) => {
    const layer = layers.find(l => l.id === layerId);
    if (layer && layer.index > 0) {
      reorderLayer(layerId, layer.index - 1);
      pushHistory('layer_reorder', 'Reorder layer');
    }
  }, [layers]);

  return (
    <div style={{
      width: 240,
      backgroundColor: '#252526',
      borderLeft: '1px solid #3c3c3c',
      display: 'flex',
      flexDirection: 'column',
      userSelect: 'none',
    }}>
      <div style={{
        padding: '6px 8px',
        fontSize: 11,
        fontWeight: 600,
        color: '#888',
        textTransform: 'uppercase',
        letterSpacing: 1,
        borderBottom: '1px solid #3c3c3c',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        Layers
        <div style={{ display: 'flex', gap: 4 }}>
          <button onClick={handleAdd} style={smallBtnStyle} title="Add layer">+</button>
          <button onClick={handleDuplicate} style={smallBtnStyle} title="Duplicate layer">⧉</button>
          <button onClick={handleDelete} style={smallBtnStyle} title="Delete layer">−</button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {sortedLayers.map((layer) => (
          <div
            key={layer.id}
            onClick={() => setCurrentLayerId(layer.id)}
            style={{
              padding: '4px 8px',
              cursor: 'pointer',
              backgroundColor: layer.id === currentLayerId ? '#2a3d5a' : 'transparent',
              borderBottom: '1px solid #2d2d2d',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
              {/* Visibility toggle */}
              <button
                onClick={(e) => { e.stopPropagation(); handleVisibility(layer.id, !layer.visible); }}
                style={{
                  ...iconBtnStyle,
                  opacity: layer.visible ? 1 : 0.4,
                  fontSize: 12,
                }}
                title={layer.visible ? 'Hide layer' : 'Show layer'}
              >
                {layer.visible ? '👁' : '👁‍🗨'}
              </button>

              {/* Lock toggle */}
              <button
                onClick={(e) => { e.stopPropagation(); handleLock(layer.id, !layer.locked); }}
                style={{
                  ...iconBtnStyle,
                  opacity: layer.locked ? 1 : 0.4,
                  fontSize: 12,
                }}
                title={layer.locked ? 'Unlock layer' : 'Lock layer'}
              >
                {layer.locked ? '🔒' : '🔓'}
              </button>

              {/* Layer name */}
              {editingId === layer.id ? (
                <input
                  autoFocus
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onBlur={() => handleRenameSubmit(layer.id)}
                  onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit(layer.id)}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    flex: 1,
                    background: '#1a1a1a',
                    border: '1px solid #4a9eff',
                    color: '#ccc',
                    fontSize: 12,
                    padding: '1px 4px',
                    outline: 'none',
                  }}
                />
              ) : (
                <span
                  style={{ flex: 1, fontSize: 12, color: '#ccc', cursor: 'pointer' }}
                  onDoubleClick={() => handleRename(layer.id)}
                >
                  {layer.name}
                </span>
              )}

              {/* Reorder buttons */}
              <button onClick={(e) => { e.stopPropagation(); handleMoveUp(layer.id); }} style={iconBtnStyle} title="Move up">↑</button>
              <button onClick={(e) => { e.stopPropagation(); handleMoveDown(layer.id); }} style={iconBtnStyle} title="Move down">↓</button>
            </div>

            {/* Opacity slider */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <span style={{ fontSize: 10, color: '#888', width: 16 }}>Op</span>
              <input
                type="range"
                min={0}
                max={255}
                value={layer.opacity}
                onChange={(e) => handleOpacity(layer.id, Number(e.target.value))}
                onClick={(e) => e.stopPropagation()}
                style={{ flex: 1, height: 14 }}
              />
              <span style={{ fontSize: 10, color: '#888', width: 28 }}>{Math.round(layer.opacity / 2.55)}%</span>
            </div>

            {/* Blend mode selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 10, color: '#888', width: 16 }}>Bl</span>
              <select
                value={layer.blendMode}
                onChange={(e) => handleBlendMode(layer.id, e.target.value as BlendMode)}
                onClick={(e) => e.stopPropagation()}
                style={{
                  flex: 1,
                  background: '#1e1e1e',
                  border: '1px solid #3c3c3c',
                  color: '#ccc',
                  fontSize: 10,
                  padding: '1px 2px',
                  outline: 'none',
                }}
              >
                {BLEND_MODES.map((mode) => (
                  <option key={mode} value={mode}>{BLEND_MODE_LABELS[mode]}</option>
                ))}
              </select>
            </div>
          </div>
        ))}
      </div>

      <div style={{
        padding: '4px 8px',
        fontSize: 10,
        color: '#666',
        borderTop: '1px solid #3c3c3c',
        textAlign: 'center',
      }}>
        {layers.length} layer{layers.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
};

const smallBtnStyle: React.CSSProperties = {
  width: 20,
  height: 20,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  border: '1px solid #3c3c3c',
  borderRadius: 3,
  backgroundColor: 'transparent',
  color: '#aaa',
  cursor: 'pointer',
  fontSize: 12,
  padding: 0,
  lineHeight: 1,
};

const iconBtnStyle: React.CSSProperties = {
  width: 18,
  height: 18,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  border: 'none',
  backgroundColor: 'transparent',
  color: '#888',
  cursor: 'pointer',
  fontSize: 11,
  padding: 0,
};
