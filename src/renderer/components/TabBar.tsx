import React from 'react';
import { useTabStore } from '@renderer/stores/tabStore';
import { useTheme } from '@renderer/hooks/useTheme';

export const TabBar: React.FC = () => {
  const theme = useTheme();
  const c = theme.colors;
  const tabs = useTabStore((s) => s.tabs);
  const activeTabId = useTabStore((s) => s.activeTabId);
  const switchTab = useTabStore((s) => s.switchTab);
  const closeTab = useTabStore((s) => s.closeTab);

  if (tabs.length === 0) return null;

  return (
    <div
      style={{
        display: 'flex',
        background: 'transparent',
        borderBottom: `1px solid var(--border-color)`,
        flexShrink: 0,
        height: 48,
        overflow: 'hidden',
        padding: '0 12px',
        gap: 8,
        alignItems: 'center',
      }}
    >
      {tabs.map((tab) => (
        <div
          key={tab.id}
          onClick={() => switchTab(tab.id)}
          onMouseDown={(e) => {
            if (e.button === 1) {
              e.preventDefault();
              closeTab(tab.id);
            }
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '0 14px',
            cursor: 'pointer',
            background: tab.id === activeTabId ? 'var(--accent-muted)' : 'var(--bg-card)',
            color: tab.id === activeTabId ? 'var(--text-primary)' : 'var(--text-muted)',
            fontSize: 12,
            border: `1px solid ${tab.id === activeTabId ? 'var(--border-active)' : 'var(--border-card)'}`,
            borderRadius: 6,
            userSelect: 'none',
            whiteSpace: 'nowrap',
            minWidth: 0,
            transition: 'background-color 0.1s, border-color 0.1s',
            height: 34,
          }}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 140, fontWeight: 600 }}>
            {tab.name}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              closeTab(tab.id);
            }}
            style={{
              background: 'none',
              border: 'none',
              color: tab.id === activeTabId ? 'var(--text-secondary)' : 'var(--text-muted)',
              cursor: 'pointer',
              fontSize: 12,
              padding: '0 4px',
              lineHeight: 1,
              borderRadius: 4,
              flexShrink: 0,
            }}
            title="Close"
          >
            x
          </button>
        </div>
      ))}
    </div>
  );
};
