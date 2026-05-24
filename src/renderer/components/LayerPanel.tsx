import React, { useState, useCallback } from 'react';
import { useProjectStore, addLayer, removeLayer, updateLayer, reorderLayer, duplicateLayer } from '@renderer/stores/projectStore';
import { pushHistory } from '@renderer/stores/historyStore';
import { useTheme } from '@renderer/hooks/useTheme';

// Icons
const EyeIcon = () => (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68M6.61 6.61A13.52 13.52 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61M2 2l20 20" />
  </svg>
);

const LockIcon = () => (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const UnlockIcon = () => (
  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 9.9-1" />
  </svg>
);

const ArrowUpIcon = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="m18 15-6-6-6 6" />
  </svg>
);

const ArrowDownIcon = () => (
  <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="m6 9 6 6 6-6" />
  </svg>
);

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14M12 5v14" />
  </svg>
);

const CopyIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
);

const TrashIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6" />
  </svg>
);

export const LayerPanel: React.FC = () => {
  const theme = useTheme();
  const c = theme.colors;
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

  const sortedLayers = [...layers].sort((a, b) => b.index - a.index);

  return (
    <div className="panel" style={{ width: 252, display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1 }}>
      <div className="panel-section" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div className="panel-title" style={{ marginBottom: 4 }}>Layers</div>
          <div style={{ color: c.textMuted, fontSize: 11 }}>Stacking & order</div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="soft-button" onClick={handleAdd} style={miniActionStyle} title="New Layer">
            <PlusIcon />
          </button>
          <button className="soft-button" onClick={handleDuplicate} style={miniActionStyle} title="Duplicate Layer">
            <CopyIcon />
          </button>
          <button className="soft-button" onClick={handleDelete} style={miniActionStyle} title="Delete Layer" disabled={layers.length <= 1}>
            <TrashIcon />
          </button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {sortedLayers.map((layer) => (
          <div
            key={layer.id}
            onClick={() => setCurrentLayerId(layer.id)}
            style={{
              padding: '8px 10px',
              cursor: 'pointer',
              background: layer.id === currentLayerId ? 'var(--accent-muted)' : 'var(--bg-card)',
              border: `1px solid ${layer.id === currentLayerId ? 'var(--border-active)' : 'var(--border-card)'}`,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              transition: 'background-color 0.15s, border-color 0.15s',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
              <button
                onClick={(e) => { e.stopPropagation(); updateLayer(layer.id, { visible: !layer.visible }); }}
                className="soft-button"
                style={iconButtonStyle}
                title={layer.visible ? "Hide Layer" : "Show Layer"}
              >
                {layer.visible ? <EyeIcon /> : <EyeOffIcon />}
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); updateLayer(layer.id, { locked: !layer.locked }); }}
                className="soft-button"
                style={iconButtonStyle}
                title={layer.locked ? "Unlock Layer" : "Lock Layer"}
              >
                {layer.locked ? <LockIcon /> : <UnlockIcon />}
              </button>
              
              {editingId === layer.id ? (
                <input
                  autoFocus
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onBlur={() => {
                    if (editName.trim()) updateLayer(layer.id, { name: editName.trim() });
                    setEditingId(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      if (editName.trim()) updateLayer(layer.id, { name: editName.trim() });
                      setEditingId(null);
                    }
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="field"
                  style={{ padding: '4px 6px', fontSize: 12 }}
                />
              ) : (
                <span
                  style={{
                    flex: 1,
                    fontWeight: layer.id === currentLayerId ? 600 : 400,
                    fontSize: 12,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    color: layer.id === currentLayerId ? c.textPrimary : c.textSecondary,
                  }}
                  onDoubleClick={() => {
                    setEditingId(layer.id);
                    setEditName(layer.name);
                  }}
                  title="Double-click to rename"
                >
                  {layer.name}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
              <button
                className="soft-button"
                onClick={(e) => { e.stopPropagation(); reorderLayer(layer.id, layer.index + 1); }}
                style={arrowButtonStyle}
                disabled={layer.index >= layers.length - 1}
                title="Move Up"
              >
                <ArrowUpIcon />
              </button>
              <button
                className="soft-button"
                onClick={(e) => { e.stopPropagation(); reorderLayer(layer.id, layer.index - 1); }}
                style={arrowButtonStyle}
                disabled={layer.index <= 0}
                title="Move Down"
              >
                <ArrowDownIcon />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="panel-section" style={{ textAlign: 'center', color: c.textMuted, fontSize: 11, padding: 8 }}>
        {layers.length} layer{layers.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
};

const miniActionStyle: React.CSSProperties = {
  width: 26,
  height: 26,
  borderRadius: 8,
  padding: 0,
};

const iconButtonStyle: React.CSSProperties = {
  width: 24,
  height: 24,
  borderRadius: 6,
  padding: 0,
  flexShrink: 0,
};

const arrowButtonStyle: React.CSSProperties = {
  width: 22,
  height: 22,
  borderRadius: 6,
  padding: 0,
  flexShrink: 0,
};
