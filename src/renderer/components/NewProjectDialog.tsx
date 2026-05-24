import React, { useState, useCallback } from 'react';
import { useTheme } from '@renderer/hooks/useTheme';

interface NewProjectDialogProps {
  open: boolean;
  onConfirm: (name: string, width: number, height: number) => void;
  onCancel: () => void;
}

const PRESETS: [number, number][] = [
  [16, 16], [32, 32], [64, 64], [128, 128], [256, 256],
];

export const NewProjectDialog: React.FC<NewProjectDialogProps> = ({ open, onConfirm, onCancel }) => {
  const theme = useTheme();
  const c = theme.colors;
  const [name, setName] = useState('Untitled');
  const [width, setWidth] = useState(64);
  const [height, setHeight] = useState(64);

  const handlePreset = useCallback((w: number, h: number) => {
    setWidth(w);
    setHeight(h);
  }, []);

  if (!open) return null;

  const inputStyle: React.CSSProperties = {
    background: 'var(--bg-input)',
    border: `1px solid var(--border-color)`,
    color: 'var(--text-primary)',
    fontSize: 13,
    padding: '6px 8px',
    outline: 'none',
    borderRadius: 4,
    width: '100%',
  };

  return (
    <div style={{
      position: 'fixed', inset: 0,
      backgroundColor: 'rgba(0,0,0,0.6)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10000,
    }}>
      <div style={{
        backgroundColor: c.bgTertiary,
        border: `1px solid ${c.border}`,
        borderRadius: 8,
        padding: 24,
        minWidth: 320,
        boxShadow: `0 8px 32px ${c.shadow}`,
      }}>
        <div style={{ fontSize: 16, fontWeight: 600, color: c.textPrimary, marginBottom: 16 }}>
          New Project
        </div>

        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: c.textMuted, marginBottom: 4 }}>Name</div>
          <input value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} />
        </div>

        <div style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, color: c.textMuted, marginBottom: 4 }}>Width</div>
          <input type="number" min={1} max={4096} value={width} onChange={(e) => setWidth(parseInt(e.target.value) || 1)} style={inputStyle} />
        </div>

        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, color: c.textMuted, marginBottom: 4 }}>Height</div>
          <input type="number" min={1} max={4096} value={height} onChange={(e) => setHeight(parseInt(e.target.value) || 1)} style={inputStyle} />
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, color: c.textMuted, marginBottom: 4 }}>Presets</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {PRESETS.map(([w, h]) => (
              <button key={`${w}x${h}`} onClick={() => handlePreset(w, h)}
                style={{
                  padding: '4px 8px', fontSize: 10, borderRadius: 4,
                  background: w === width && h === height ? 'var(--bg-active)' : 'var(--bg-card)',
                  border: `1px solid var(--border-card)`,
                  color: w === width && h === height ? 'var(--border-active)' : 'var(--text-secondary)',
                  cursor: 'pointer', transition: 'all 0.1s',
                }}>
                {w}×{h}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button onClick={onCancel}
            style={{
              padding: '6px 16px', fontSize: 12, borderRadius: 4,
              background: 'transparent', border: `1px solid ${c.border}`,
              color: c.textSecondary, cursor: 'pointer',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = c.bgHover; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
          >
            Cancel
          </button>
          <button onClick={() => onConfirm(name, width, height)}
            style={{
              padding: '6px 16px', fontSize: 12, borderRadius: 4,
              background: c.accent, border: 'none',
              color: c.accentText, cursor: 'pointer', fontWeight: 600,
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = c.accentHover; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = c.accent; }}
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
};
