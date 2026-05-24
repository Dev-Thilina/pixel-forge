import React from 'react';
import { useUIStore } from '@renderer/stores/uiStore';
import { useViewportStore } from '@renderer/stores/viewportStore';
import { useProjectStore } from '@renderer/stores/projectStore';
import { useTheme } from '@renderer/hooks/useTheme';

export const StatusBar: React.FC = () => {
  const theme = useTheme();
  const c = theme.colors;
  const statusText = useUIStore((s) => s.statusText);
  const cursorPosition = useUIStore((s) => s.cursorPosition);
  const zoom = useViewportStore((s) => s.zoom);
  const projectName = useProjectStore((s) => s.name);

  return (
    <div style={{
      height: 42,
      background: 'linear-gradient(180deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))',
      display: 'flex',
      alignItems: 'center',
      padding: '0 16px',
      fontSize: 12,
      color: c.textSecondary,
      gap: 12,
      userSelect: 'none',
      flexShrink: 0,
      borderTop: `1px solid ${c.border}`,
    }}>
      <span className="metric-chip">{projectName}</span>
      <span>{statusText}</span>
      {cursorPosition && (
        <span style={{ opacity: 0.85 }}>
          Cursor {cursorPosition}
        </span>
      )}
      <span style={{ marginLeft: 'auto' }} className="metric-chip">
        Zoom {Math.round(zoom * 100)}%
      </span>
    </div>
  );
};
