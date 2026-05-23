import React, { useState, useEffect, useCallback } from 'react';
import { NewProjectDialog } from './NewProjectDialog';
import { openFileDialog, readProjectFile } from '@renderer/systems/IPC';
import { deserializeProject } from '@renderer/engine/FileSystem';
import { useTabStore } from '@renderer/stores/tabStore';

const RECENT_KEY = 'pixelforge_recent_projects';

interface RecentProject {
  name: string;
  path: string;
  openedAt: string;
  width: number;
  height: number;
}

function getRecentProjects(): RecentProject[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
  } catch { return []; }
}

function addRecentProject(project: RecentProject): void {
  const list = getRecentProjects().filter(p => p.path !== project.path);
  list.unshift(project);
  localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 10)));
}

interface StarterScreenProps {
  onOpenProject?: () => void;
}

export const StarterScreen: React.FC<StarterScreenProps> = ({ onOpenProject }) => {
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [recent, setRecent] = useState<RecentProject[]>([]);

  useEffect(() => { setRecent(getRecentProjects()); }, []);

  const handleNew = useCallback((name: string, w: number, h: number) => {
    useTabStore.getState().createNewTab(name, w, h);
    setShowNewDialog(false);
  }, []);

  const handleOpen = useCallback(async () => {
    try {
      const response = await openFileDialog();
      if (!response) return;
      const { buffer, filePath } = response;
      const project = deserializeProject(buffer);
      if (project) {
        useTabStore.getState().openFileInTab(filePath, {
          name: project.metadata.name,
          width: project.width,
          height: project.height,
          layers: project.layers,
          palette: project.palette,
          currentLayerId: project.currentLayerId,
          metadata: project.metadata,
        });
        addRecentProject({ name: project.metadata.name, path: filePath, openedAt: new Date().toISOString(), width: project.width, height: project.height });
      } else {
        alert('Invalid project file.');
      }
    } catch (err) { console.error('Open failed:', err); }
  }, []);

  const handleRecentClick = useCallback(async (recentProject: RecentProject) => {
    try {
      const response = await readProjectFile(recentProject.path);
      if (!response) {
        alert('Could not open recent project. The file may have been moved or deleted.');
        return;
      }
      const { buffer, filePath } = response;
      const project = deserializeProject(buffer);
      if (project) {
        useTabStore.getState().openFileInTab(filePath, {
          name: project.metadata.name,
          width: project.width,
          height: project.height,
          layers: project.layers,
          palette: project.palette,
          currentLayerId: project.currentLayerId,
          metadata: project.metadata,
        });
        addRecentProject({ name: project.metadata.name, path: filePath, openedAt: new Date().toISOString(), width: project.width, height: project.height });
      } else {
        alert('Invalid project file.');
      }
    } catch (err) { console.error('Open recent failed:', err); }
  }, []);

  return (
    <div style={{
      position: 'fixed', inset: 0,
      backgroundColor: '#1e1e1e',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      zIndex: 5000,
    }}>
      <NewProjectDialog open={showNewDialog} onConfirm={handleNew} onCancel={() => setShowNewDialog(false)} />

      <div style={{ fontSize: 36, fontWeight: 700, color: '#4a9eff', marginBottom: 8, letterSpacing: 2 }}>
        PixelForge
      </div>
      <div style={{ fontSize: 13, color: '#666', marginBottom: 40 }}>
        Pixel Art Editor
      </div>

      <div style={{ display: 'flex', gap: 16, marginBottom: 40 }}>
        <button onClick={() => setShowNewDialog(true)} style={bigBtnStyle}>
          <div style={{ fontSize: 28, marginBottom: 4 }}>+</div>
          <div>New Project</div>
        </button>
        <button onClick={handleOpen} style={bigBtnStyle}>
          <div style={{ fontSize: 28, marginBottom: 4 }}>📂</div>
          <div>Open Project</div>
        </button>
      </div>

      {recent.length > 0 && (
        <div style={{ maxWidth: 400, width: '100%' }}>
          <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>
            Recent Projects
          </div>
          {recent.slice(0, 5).map((proj, i) => (
            <div
              key={i}
              onClick={() => handleRecentClick(proj)}
              style={{
                padding: '8px 12px',
                cursor: 'pointer',
                borderRadius: 4,
                display: 'flex', justifyContent: 'space-between',
                alignItems: 'center',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#2a2a2a'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
            >
              <div>
                <div style={{ color: '#ccc', fontSize: 13 }}>{proj.name}</div>
                <div style={{ color: '#666', fontSize: 10 }}>{proj.width}×{proj.height}</div>
              </div>
              <div style={{ color: '#666', fontSize: 10 }}>
                {new Date(proj.openedAt).toLocaleDateString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const bigBtnStyle: React.CSSProperties = {
  width: 140, height: 100,
  display: 'flex', flexDirection: 'column',
  alignItems: 'center', justifyContent: 'center',
  backgroundColor: '#2d2d2d',
  border: '1px solid #3c3c3c',
  borderRadius: 8,
  color: '#aaa',
  cursor: 'pointer',
  fontSize: 12,
  transition: 'all 0.15s',
};
