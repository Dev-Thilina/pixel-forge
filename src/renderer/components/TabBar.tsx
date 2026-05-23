import React from 'react';
import { useTabStore } from '@renderer/stores/tabStore';

export const TabBar: React.FC = () => {
  const tabs = useTabStore((s) => s.tabs);
  const activeTabId = useTabStore((s) => s.activeTabId);
  const switchTab = useTabStore((s) => s.switchTab);
  const closeTab = useTabStore((s) => s.closeTab);

  if (tabs.length === 0) return null;

  return (
    <div style={{
      display: 'flex',
      backgroundColor: '#252526',
      borderBottom: '1px solid #3c3c3c',
      flexShrink: 0,
      height: 32,
      overflow: 'hidden',
    }}>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          onClick={() => switchTab(tab.id)}
          onMouseDown={(e) => {
            // Middle-click to close
            if (e.button === 1) {
              e.preventDefault();
              closeTab(tab.id);
            }
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '0 10px',
            cursor: 'pointer',
            backgroundColor: tab.id === activeTabId ? '#2d2d2d' : '#1e1e1e',
            color: tab.id === activeTabId ? '#e0e0e0' : '#999',
            fontSize: 12,
            borderRight: '1px solid #3c3c3c',
            borderTop: tab.id === activeTabId ? '2px solid #4a9eff' : '2px solid transparent',
            userSelect: 'none',
            whiteSpace: 'nowrap',
            minWidth: 0,
          }}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 120 }}>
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
              color: tab.id === activeTabId ? '#ccc' : '#777',
              cursor: 'pointer',
              fontSize: 12,
              padding: '0 2px',
              lineHeight: 1,
              borderRadius: 2,
              flexShrink: 0,
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#555'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
            title="Close"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
};
