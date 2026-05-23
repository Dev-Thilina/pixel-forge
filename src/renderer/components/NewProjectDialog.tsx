import React, { useState, useCallback, useEffect, useRef } from 'react';

interface NewProjectDialogProps {
  open: boolean;
  onConfirm: (name: string, width: number, height: number) => void;
  onCancel: () => void;
}

export const NewProjectDialog: React.FC<NewProjectDialogProps> = ({ open, onConfirm, onCancel }) => {
  const [name, setName] = useState('Untitled');
  const [width, setWidth] = useState('64');
  const [height, setHeight] = useState('64');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName('Untitled');
      setWidth('64');
      setHeight('64');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    const w = parseInt(width);
    const h = parseInt(height);
    if (isNaN(w) || isNaN(h) || w < 1 || h < 1 || w > 4096 || h > 4096) return;
    onConfirm(name || 'Untitled', w, h);
  }, [name, width, height, onConfirm]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onCancel();
  }, [onCancel]);

  if (!open) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
      }}
      onClick={onCancel}
      onKeyDown={handleKeyDown}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#2d2d2d',
          border: '1px solid #3c3c3c',
          borderRadius: 8,
          padding: 24,
          minWidth: 320,
          boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        }}
      >
        <h2 style={{ color: '#ccc', fontSize: 16, marginBottom: 16, fontWeight: 600 }}>
          New Project
        </h2>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 12 }}>
            <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>Name</label>
            <input
              ref={inputRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={inputStyle}
              placeholder="Project name"
            />
          </div>

          <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
            <div style={{ flex: 1 }}>
              <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>Width (px)</label>
              <input
                value={width}
                onChange={(e) => setWidth(e.target.value.replace(/\D/g, ''))}
                style={inputStyle}
                min={1}
                max={4096}
              />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ color: '#888', fontSize: 11, display: 'block', marginBottom: 4 }}>Height (px)</label>
              <input
                value={height}
                onChange={(e) => setHeight(e.target.value.replace(/\D/g, ''))}
                style={inputStyle}
                min={1}
                max={4096}
              />
            </div>
          </div>

          {/* Presets */}
          <div style={{ marginBottom: 16, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {[
              { label: '16×16', w: '16', h: '16' },
              { label: '32×32', w: '32', h: '32' },
              { label: '64×64', w: '64', h: '64' },
              { label: '128×128', w: '128', h: '128' },
              { label: '256×256', w: '256', h: '256' },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => { setWidth(preset.w); setHeight(preset.h); }}
                style={{
                  padding: '4px 8px',
                  fontSize: 10,
                  background: '#1e1e1e',
                  border: '1px solid #3c3c3c',
                  color: '#aaa',
                  cursor: 'pointer',
                  borderRadius: 3,
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" onClick={onCancel} style={btnStyle('transparent', '#888')}>
              Cancel
            </button>
            <button type="submit" style={btnStyle('#007acc', '#fff')}>
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: '#1e1e1e',
  border: '1px solid #3c3c3c',
  color: '#ccc',
  fontSize: 13,
  padding: '6px 8px',
  outline: 'none',
  borderRadius: 4,
};

const btnStyle = (bg: string, color: string): React.CSSProperties => ({
  padding: '6px 16px',
  background: bg,
  border: '1px solid #3c3c3c',
  color,
  cursor: 'pointer',
  borderRadius: 4,
  fontSize: 12,
});
