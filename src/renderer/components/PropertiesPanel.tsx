import React from 'react';
import { useProjectStore } from '@renderer/stores/projectStore';

/**
 * Properties panel - shows current selection info and canvas metadata.
 * This is a minimal properties panel that can be extended with more
 * detailed property editing.
 */
export const PropertiesPanel: React.FC = () => {
  const width = useProjectStore((s) => s.width);
  const height = useProjectStore((s) => s.height);
  const layers = useProjectStore((s) => s.layers);
  const currentLayerId = useProjectStore((s) => s.currentLayerId);
  const currentLayer = layers.find(l => l.id === currentLayerId);

  return (
    <div style={{
      width: 200,
      backgroundColor: '#252526',
      borderLeft: '1px solid #3c3c3c',
      display: 'flex',
      flexDirection: 'column',
      padding: 8,
      userSelect: 'none',
      fontSize: 12,
      color: '#ccc',
    }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: '#888', textTransform: 'uppercase', marginBottom: 8, letterSpacing: 1 }}>
        Properties
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 10, color: '#888', marginBottom: 4 }}>Canvas</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div>
            <span style={{ color: '#888' }}>W: </span>
            <span>{width}px</span>
          </div>
          <div>
            <span style={{ color: '#888' }}>H: </span>
            <span>{height}px</span>
          </div>
        </div>
      </div>

      {currentLayer && (
        <div>
          <div style={{ fontSize: 10, color: '#888', marginBottom: 4 }}>Current Layer</div>
          <div>Name: {currentLayer.name}</div>
          <div>
            Opacity: {Math.round(currentLayer.opacity / 2.55)}%
          </div>
          <div>
            Blend: {currentLayer.blendMode}
          </div>
          <div style={{ fontSize: 10, color: '#666', marginTop: 4 }}>
            {currentLayer.visible ? 'Visible' : 'Hidden'}
            {currentLayer.locked ? ' · Locked' : ''}
          </div>
        </div>
      )}
    </div>
  );
};
