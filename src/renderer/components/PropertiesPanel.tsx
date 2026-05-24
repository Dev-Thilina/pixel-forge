import React from 'react';
import { useProjectStore, updateLayer } from '@renderer/stores/projectStore';
import { useTheme } from '@renderer/hooks/useTheme';
import { BLEND_MODES, BLEND_MODE_LABELS } from '@shared/types';
import type { BlendMode } from '@shared/types';

// Icons
const EyeIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68M6.61 6.61A13.52 13.52 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61M2 2l20 20" />
  </svg>
);

const LockIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const UnlockIcon = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 9.9-1" />
  </svg>
);

const Chevron: React.FC<{ collapsed: boolean }> = ({ collapsed }) => (
  <span
    style={{
      display: 'flex',
      alignItems: 'center',
      transition: 'transform 0.2s ease',
      transform: collapsed ? 'rotate(-90deg)' : 'rotate(0deg)',
      color: 'var(--text-muted)',
    }}
  >
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 9 6 6 6-6" />
    </svg>
  </span>
);

export const PropertiesPanel: React.FC = () => {
  const theme = useTheme();
  const c = theme.colors;
  const width = useProjectStore((s) => s.width);
  const height = useProjectStore((s) => s.height);
  const layers = useProjectStore((s) => s.layers);
  const currentLayerId = useProjectStore((s) => s.currentLayerId);
  const currentLayer = layers.find(l => l.id === currentLayerId);

  const [snapshotCollapsed, setSnapshotCollapsed] = React.useState(false);
  const [activeLayerCollapsed, setActiveLayerCollapsed] = React.useState(false);

  return (
    <div
      className="panel"
      style={{
        width: 252,
        display: 'flex',
        flexDirection: 'column',
        userSelect: 'none',
        color: c.textPrimary,
        overflow: 'hidden',
      }}
    >
      {/* Project Snapshot Section */}
      <div className="panel-section">
        <div
          onClick={() => setSnapshotCollapsed(!snapshotCollapsed)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            marginBottom: snapshotCollapsed ? 0 : 12,
            userSelect: 'none',
          }}
        >
          <span className="panel-title">Project Snapshot</span>
          <Chevron collapsed={snapshotCollapsed} />
        </div>
        {!snapshotCollapsed && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <span className="metric-chip">Canvas {width} x {height}</span>
            <span className="metric-chip">{layers.length} layers</span>
          </div>
        )}
      </div>

      {/* Active Layer Details Section */}
      {currentLayer && (
        <div className="panel-section">
          <div
            onClick={() => setActiveLayerCollapsed(!activeLayerCollapsed)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              marginBottom: activeLayerCollapsed ? 0 : 12,
              userSelect: 'none',
            }}
          >
            <span className="panel-title">Active Layer</span>
            <Chevron collapsed={activeLayerCollapsed} />
          </div>
          {!activeLayerCollapsed && (
            <div style={{ display: 'grid', gap: 12 }}>
              {/* Layer Name Edit */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ color: 'var(--text-muted)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Layer Name</span>
                <input
                  type="text"
                  value={currentLayer.name}
                  onChange={(e) => updateLayer(currentLayer.id, { name: e.target.value })}
                  className="field"
                  style={{ padding: '6px 8px' }}
                />
              </div>

              {/* Opacity Slider */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Opacity</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: c.accent }}>{Math.round(currentLayer.opacity / 2.55)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={255}
                  value={currentLayer.opacity}
                  onChange={(e) => updateLayer(currentLayer.id, { opacity: Number(e.target.value) })}
                  style={{ width: '100%' }}
                />
              </div>

              {/* Blend Mode Selection */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ color: 'var(--text-muted)', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Blend Mode</span>
                <select
                  value={currentLayer.blendMode}
                  onChange={(e) => updateLayer(currentLayer.id, { blendMode: e.target.value as BlendMode })}
                  className="field"
                  style={{ padding: '6px 8px' }}
                >
                  {BLEND_MODES.map((mode) => (
                    <option key={mode} value={mode}>{BLEND_MODE_LABELS[mode]}</option>
                  ))}
                </select>
              </div>

              {/* Visibility and Lock Buttons */}
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="soft-button"
                  onClick={() => updateLayer(currentLayer.id, { visible: !currentLayer.visible })}
                  style={{ flex: 1, padding: '6px 0', fontSize: 11, gap: 6 }}
                  title={currentLayer.visible ? 'Hide Layer' : 'Show Layer'}
                >
                  {currentLayer.visible ? <EyeIcon /> : <EyeOffIcon />}
                  <span>{currentLayer.visible ? 'Visible' : 'Hidden'}</span>
                </button>
                <button
                  className="soft-button"
                  onClick={() => updateLayer(currentLayer.id, { locked: !currentLayer.locked })}
                  style={{ flex: 1, padding: '6px 0', fontSize: 11, gap: 6 }}
                  title={currentLayer.locked ? 'Unlock Layer' : 'Lock Layer'}
                >
                  {currentLayer.locked ? <LockIcon /> : <UnlockIcon />}
                  <span>{currentLayer.locked ? 'Locked' : 'Unlocked'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
