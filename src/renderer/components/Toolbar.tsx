import React from 'react';
import { useToolStore } from '@renderer/stores/toolStore';
import { TOOLS, TOOL_LABELS, TOOL_SHORTCUTS } from '@shared/types';
import type { ToolType } from '@shared/types';
import { useTheme } from '@renderer/hooks/useTheme';

const TOOL_ICONS: Record<ToolType, React.ReactNode> = {
  pencil: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
      <path d="m15 5 4 4" />
    </svg>
  ),
  eraser: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.5l12-12c1-1 2.5-1 3.5 0l4.3 4.3c1 1 1 2.5 0 3.5L8.5 21Z" />
      <path d="m19 12-5.5-5.5" />
      <path d="m14 21 8-8" />
    </svg>
  ),
  fill: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2a2 2 0 0 0 2.8 0L19 11Z" />
      <path d="m5 21.5 1.5-1.5" />
      <path d="M19 11c.5.5.9 1 .9 2 0 2-2 3.5-3.8 3.5S13 15 13 14c0-1 .4-1.5.9-2" />
    </svg>
  ),
  color_picker: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m2 22 1-1h3l9-9-3-3-9 9v3Z" />
      <path d="M19 3a2.1 2.1 0 0 1 3 3L18 10l-4-4 5-3Z" />
    </svg>
  ),
  line: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 19 19 5" />
    </svg>
  ),
  rectangle: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
    </svg>
  ),
  ellipse: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
    </svg>
  ),
  selection: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="3" rx="2" ry="2" strokeDasharray="4 4" />
    </svg>
  ),
  move: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 9-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20" />
    </svg>
  ),
  shade: (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2v20" />
      <path d="M12 22a10 10 0 0 0 0-20Z" fill="currentColor" fillOpacity="0.3" />
      <circle cx="12" cy="12" r="10" />
    </svg>
  ),
};

export const Toolbar: React.FC = () => {
  const theme = useTheme();
  const c = theme.colors;
  const activeTool = useToolStore((s) => s.activeTool);
  const setActiveTool = useToolStore((s) => s.setActiveTool);
  const toolSize = useToolStore((s) => s.toolSize);
  const setToolSize = useToolStore((s) => s.setToolSize);
  const toolOpacity = useToolStore((s) => s.toolOpacity);
  const setToolOpacity = useToolStore((s) => s.setToolOpacity);

  return (
    <div
      className="panel"
      style={{
        width: 100,
        display: 'flex',
        flexDirection: 'column',
        padding: 10,
        gap: 12,
        flexShrink: 0,
        userSelect: 'none',
      }}
    >
      <div className="panel-title" style={{ padding: '2px 4px 0', textAlign: 'center' }}>Tools</div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, width: '100%' }}>
        {TOOLS.map((tool) => (
          <ToolButton
            key={tool}
            tool={tool}
            active={activeTool === tool}
            onClick={() => setActiveTool(tool)}
          />
        ))}
      </div>

      <ControlBlock
        label="Brush"
        value={`${toolSize}px`}
        accent={c.accent}
      >
        <input
          type="range"
          min={1}
          max={64}
          value={toolSize}
          onChange={(e) => setToolSize(Number(e.target.value))}
          title={`Brush size: ${toolSize}`}
          style={{ width: '100%' }}
        />
      </ControlBlock>

      <ControlBlock
        label="Opacity"
        value={`${Math.round(toolOpacity / 2.55)}%`}
        accent={c.warning}
      >
        <input
          type="range"
          min={0}
          max={255}
          value={toolOpacity}
          onChange={(e) => setToolOpacity(Number(e.target.value))}
          title={`Opacity: ${Math.round(toolOpacity / 2.55)}%`}
          style={{ width: '100%' }}
        />
      </ControlBlock>
    </div>
  );
};

const ToolButton: React.FC<{
  tool: ToolType;
  active: boolean;
  onClick: () => void;
}> = ({ tool, active, onClick }) => (
  <button
    onClick={onClick}
    title={`${TOOL_LABELS[tool]} (${TOOL_SHORTCUTS[tool]})`}
    className="soft-button tool-button"
    data-active={active}
  >
    <span className="tool-icon">{TOOL_ICONS[tool]}</span>
    <span style={{ fontSize: 9, letterSpacing: '0.08em' }}>{TOOL_SHORTCUTS[tool]}</span>
  </button>
);

const ControlBlock: React.FC<{
  label: string;
  value: string;
  accent: string;
  children: React.ReactNode;
}> = ({ label, value, accent, children }) => (
  <div
    className="panel-section"
    style={{
      padding: '12px 8px',
      borderRadius: 6,
      background: 'var(--bg-card)',
      border: '1px solid var(--border-card)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'stretch',
      gap: 8,
    }}
  >
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <span className="panel-title" style={{ fontSize: 9, letterSpacing: '0.12em' }}>{label}</span>
      <span style={{ fontSize: 11, fontWeight: 700, color: accent }}>{value}</span>
    </div>
    {children}
  </div>
);
