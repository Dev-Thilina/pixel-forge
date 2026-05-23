import React from 'react';
import { useToolStore } from '@renderer/stores/toolStore';
import { TOOLS, TOOL_LABELS, TOOL_SHORTCUTS } from '@shared/types';
import type { ToolType } from '@shared/types';

const TOOL_ICONS: Record<ToolType, string> = {
  pencil: '✏️',
  eraser: '🧹',
  fill: '🪣',
  color_picker: '💉',
  line: '📏',
  rectangle: '⬜',
  ellipse: '⭕',
  selection: '🔲',
  move: '✋',
  shade: '🌗',
};

interface ToolButtonProps {
  tool: ToolType;
  active: boolean;
  onClick: () => void;
}

const ToolButton: React.FC<ToolButtonProps> = ({ tool, active, onClick }) => (
  <button
    onClick={onClick}
    title={`${TOOL_LABELS[tool]} (${TOOL_SHORTCUTS[tool]})`}
    style={{
      width: 36,
      height: 36,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      border: active ? '1px solid #4a9eff' : '1px solid transparent',
      borderRadius: 4,
      backgroundColor: active ? '#2a3a5a' : 'transparent',
      cursor: 'pointer',
      fontSize: 16,
      color: active ? '#4a9eff' : '#aaa',
      transition: 'all 0.1s',
    }}
    onMouseEnter={(e) => {
      if (!active) e.currentTarget.style.backgroundColor = '#2a2a2a';
    }}
    onMouseLeave={(e) => {
      if (!active) e.currentTarget.style.backgroundColor = 'transparent';
    }}
  >
    {TOOL_ICONS[tool]}
  </button>
);

export const Toolbar: React.FC = () => {
  const activeTool = useToolStore((s) => s.activeTool);
  const setActiveTool = useToolStore((s) => s.setActiveTool);
  const toolSize = useToolStore((s) => s.toolSize);
  const setToolSize = useToolStore((s) => s.setToolSize);
  const toolOpacity = useToolStore((s) => s.toolOpacity);
  const setToolOpacity = useToolStore((s) => s.setToolOpacity);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: '#252526',
      borderRight: '1px solid #3c3c3c',
      padding: 4,
      width: 48,
      gap: 2,
      userSelect: 'none',
    }}>
      {TOOLS.map((tool) => (
        <ToolButton
          key={tool}
          tool={tool}
          active={activeTool === tool}
          onClick={() => setActiveTool(tool)}
        />
      ))}

      <div style={{
        marginTop: 16,
        padding: '8px 4px',
        borderTop: '1px solid #3c3c3c',
      }}>
        <div style={{ fontSize: 10, color: '#888', marginBottom: 4, textAlign: 'center' }}>
          Size
        </div>
        <input
          type="range"
          min={1}
          max={64}
          value={toolSize}
          onChange={(e) => setToolSize(Number(e.target.value))}
          style={{ width: 36, height: 60, writingMode: 'vertical-lr', direction: 'rtl' }}
          title={`Brush size: ${toolSize}`}
        />
        <div style={{ fontSize: 10, color: '#aaa', textAlign: 'center', marginTop: 4 }}>
          {toolSize}
        </div>
      </div>

      <div style={{
        padding: '8px 4px',
        borderTop: '1px solid #3c3c3c',
      }}>
        <div style={{ fontSize: 10, color: '#888', marginBottom: 4, textAlign: 'center' }}>
          Opacity
        </div>
        <input
          type="range"
          min={0}
          max={255}
          value={toolOpacity}
          onChange={(e) => setToolOpacity(Number(e.target.value))}
          style={{ width: 36, height: 60, writingMode: 'vertical-lr', direction: 'rtl' }}
          title={`Opacity: ${Math.round(toolOpacity / 2.55)}%`}
        />
        <div style={{ fontSize: 10, color: '#aaa', textAlign: 'center', marginTop: 4 }}>
          {Math.round(toolOpacity / 2.55)}%
        </div>
      </div>
    </div>
  );
};
