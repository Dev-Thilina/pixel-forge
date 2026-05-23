import React from 'react';
import { useUIStore } from '@renderer/stores/uiStore';
import { useViewportStore } from '@renderer/stores/viewportStore';
import { useProjectStore } from '@renderer/stores/projectStore';

export const StatusBar: React.FC = () => {
  const statusText = useUIStore((s) => s.statusText);
  const cursorPosition = useUIStore((s) => s.cursorPosition);
  const zoomText = useUIStore((s) => s.zoomText);
  const zoom = useViewportStore((s) => s.zoom);
  const activeTool = useProjectStore((s) => s.name);

  return (
    <div style={{
      height: 24,
      backgroundColor: '#007acc',
      display: 'flex',
      alignItems: 'center',
      padding: '0 8px',
      fontSize: 12,
      color: '#fff',
      gap: 16,
      userSelect: 'none',
      flexShrink: 0,
    }}>
      <span>{statusText}</span>
      {cursorPosition && (
        <span style={{ opacity: 0.9 }}>
          Pos: {cursorPosition}
        </span>
      )}
      <span style={{ marginLeft: 'auto', opacity: 0.9 }}>
        Zoom: {Math.round(zoom * 100)}%
      </span>
    </div>
  );
};
