import React, { useEffect } from 'react';
import { PixelCanvas } from '@renderer/components/PixelCanvas';
import { Toolbar } from '@renderer/components/Toolbar';
import { LayerPanel } from '@renderer/components/LayerPanel';
import { ColorPanel } from '@renderer/components/ColorPanel';
import { MenuBar } from '@renderer/components/MenuBar';
import { StatusBar } from '@renderer/components/StatusBar';
import { PropertiesPanel } from '@renderer/components/PropertiesPanel';
import { KeyboardShortcutsProvider } from '@renderer/systems/KeyboardShortcuts';
import { StarterScreen } from '@renderer/components/StarterScreen';
import { TabBar } from '@renderer/components/TabBar';
import { useTabStore } from '@renderer/stores/tabStore';
import { useTheme } from '@renderer/hooks/useTheme';

export const App: React.FC = () => {
  const tabs = useTabStore((s) => s.tabs);
  const theme = useTheme();
  const c = theme.colors;

  // Apply theme CSS variables to root element for global CSS
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--bg-primary', c.bgPrimary);
    root.style.setProperty('--bg-secondary', c.bgSecondary);
    root.style.setProperty('--bg-tertiary', c.bgTertiary);
    root.style.setProperty('--bg-canvas', c.bgCanvas);
    root.style.setProperty('--bg-hover', c.bgHover);
    root.style.setProperty('--bg-active', c.bgActive);
    root.style.setProperty('--border-color', c.border);
    root.style.setProperty('--border-light', c.borderLight);
    root.style.setProperty('--border-active', c.borderActive);
    root.style.setProperty('--accent-color', c.accent);
    root.style.setProperty('--accent-hover', c.accentHover);
    root.style.setProperty('--accent-muted', c.accentMuted);
    root.style.setProperty('--accent-text', c.accentText);
    root.style.setProperty('--text-primary', c.textPrimary);
    root.style.setProperty('--text-secondary', c.textSecondary);
    root.style.setProperty('--text-muted', c.textMuted);
    root.style.setProperty('--success-color', c.success);
    root.style.setProperty('--warning-color', c.warning);
    root.style.setProperty('--danger-color', c.danger);
    root.style.setProperty('--shadow-color', c.shadow);
    root.style.setProperty('--scrollbar-thumb', c.scrollbarThumb);
    root.style.setProperty('--scrollbar-thumb-hover', c.scrollbarThumbHover);
    root.style.setProperty('--bg-panel', c.bgPanel);
    root.style.setProperty('--bg-card', c.bgCard);
    root.style.setProperty('--bg-input', c.bgInput);
    root.style.setProperty('--border-card', c.borderCard);
    root.style.setProperty('--starter-bg', c.starterBg);
    root.style.setProperty('--starter-hero-bg', c.starterHeroBg);
    root.style.setProperty('--surface-panel', c.surfacePanel);
    root.style.setProperty('--surface-glow', c.surfaceGlow);
  }, [c]);

  if (tabs.length === 0) {
    return <StarterScreen />;
  }

  return (
    <KeyboardShortcutsProvider>
      <div className="app-shell">
        <MenuBar />
        <TabBar />
        <div className="workspace-shell">
          <Toolbar />
          <PixelCanvas />
          <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', gap: 12 }}>
            <PropertiesPanel />
            <LayerPanel />
          </div>
          <ColorPanel />
        </div>
        <StatusBar />
      </div>
    </KeyboardShortcutsProvider>
  );
};
