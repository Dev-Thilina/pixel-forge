import React from 'react';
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

export const App: React.FC = () => {
  const tabs = useTabStore((s) => s.tabs);

  if (tabs.length === 0) {
    return <StarterScreen />;
  }

  return (
    <KeyboardShortcutsProvider>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        backgroundColor: '#1e1e1e',
      }}>
        <MenuBar />
        <TabBar />
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          <Toolbar />
          <PixelCanvas />
          <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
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
