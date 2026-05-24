import React, { useState, useEffect, useCallback } from 'react';
import { NewProjectDialog } from './NewProjectDialog';
import { openFileDialog, readProjectFile } from '@renderer/systems/IPC';
import { deserializeProject } from '@renderer/engine/FileSystem';
import { useTabStore } from '@renderer/stores/tabStore';
import { useTheme } from '@renderer/hooks/useTheme';

const RECENT_KEY = 'pixelforge_recent_projects';

interface RecentProject {
  name: string;
  path: string;
  openedAt: string;
  width: number;
  height: number;
}

function getRecentProjects(): RecentProject[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); }
  catch { return []; }
}

function addRecentProject(project: RecentProject): void {
  const list = getRecentProjects().filter(p => p.path !== project.path);
  list.unshift(project);
  localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 10)));
}

// Icons
const NewProjectIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6M12 18v-6M9 15h6" />
  </svg>
);

const OpenFolderIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
  </svg>
);

export const StarterScreen: React.FC = () => {
  const theme = useTheme();
  const c = theme.colors;
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [recent, setRecent] = useState<RecentProject[]>([]);

  useEffect(() => { setRecent(getRecentProjects()); }, []);

  const handleNew = useCallback((name: string, w: number, h: number) => {
    useTabStore.getState().createNewTab(name, w, h);
    setShowNewDialog(false);
  }, []);

  const openProjectFromResponse = useCallback((buffer: ArrayBuffer, filePath: string) => {
    const project = deserializeProject(buffer);
    if (!project) {
      alert('Invalid project file.');
      return;
    }
    useTabStore.getState().openFileInTab(filePath, {
      name: project.metadata.name,
      width: project.width,
      height: project.height,
      layers: project.layers,
      palette: project.palette,
      currentLayerId: project.currentLayerId,
      metadata: project.metadata,
    });
    addRecentProject({
      name: project.metadata.name,
      path: filePath,
      openedAt: new Date().toISOString(),
      width: project.width,
      height: project.height,
    });
  }, []);

  const handleOpen = useCallback(async () => {
    try {
      const response = await openFileDialog();
      if (!response) return;
      openProjectFromResponse(response.buffer, response.filePath);
    } catch (err) {
      console.error('Open failed:', err);
    }
  }, [openProjectFromResponse]);

  const handleRecentClick = useCallback(async (recentProject: RecentProject) => {
    try {
      const response = await readProjectFile(recentProject.path);
      if (!response) {
        alert('Could not open recent project. The file may have been moved or deleted.');
        return;
      }
      openProjectFromResponse(response.buffer, response.filePath);
    } catch (err) {
      console.error('Open recent failed:', err);
    }
  }, [openProjectFromResponse]);

  return (
    <div className="starter-screen">
      <NewProjectDialog open={showNewDialog} onConfirm={handleNew} onCancel={() => setShowNewDialog(false)} />

      <div className="starter-card panel">
        <div className="starter-hero">
          <div style={{ maxWidth: 520 }}>
            <div className="panel-title" style={{ marginBottom: 14, color: c.accent }}>PixelForge</div>
            <div style={{ fontSize: 40, lineHeight: 1.05, fontWeight: 800, letterSpacing: '-0.04em', marginBottom: 14 }}>
              Create beautiful pixel art.
            </div>
            <div style={{ fontSize: 14, color: c.textSecondary, maxWidth: 380, marginBottom: 28 }}>
              A premium, lightweight editor for designing sprites, tiles, and pixel art assets.
            </div>

            <div className="starter-grid">
              <button className="soft-button starter-action" onClick={() => setShowNewDialog(true)}>
                <span className="starter-action-icon">
                  <NewProjectIcon />
                </span>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: c.textPrimary, marginBottom: 4 }}>New project</div>
                  <div style={{ color: c.textMuted, fontSize: 12 }}>Create a blank canvas.</div>
                </div>
              </button>
              <button className="soft-button starter-action" onClick={handleOpen}>
                <span className="starter-action-icon">
                  <OpenFolderIcon />
                </span>
                <div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: c.textPrimary, marginBottom: 4 }}>Open project</div>
                  <div style={{ color: c.textMuted, fontSize: 12 }}>Load an existing file.</div>
                </div>
              </button>
            </div>
          </div>

        </div>

        <div className="starter-sidebar">
          <div className="panel-title" style={{ marginBottom: 14 }}>Recent Sessions</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recent.length > 0 ? recent.slice(0, 6).map((proj, i) => (
              <button
                key={i}
                className="soft-button"
                onClick={() => handleRecentClick(proj)}
                style={{ width: '100%', justifyContent: 'space-between', padding: 14, textAlign: 'left' }}
              >
                <div>
                  <div style={{ color: c.textPrimary, fontWeight: 600 }}>{proj.name}</div>
                  <div style={{ color: c.textMuted, fontSize: 11 }}>{proj.width} x {proj.height}</div>
                </div>
                <div style={{ color: c.textMuted, fontSize: 11 }}>
                  {new Date(proj.openedAt).toLocaleDateString()}
                </div>
              </button>
            )) : (
              <div
                style={{
                  borderRadius: 8,
                  padding: 18,
                  border: `1px dashed ${c.border}`,
                  color: c.textMuted,
                  background: 'rgba(255,255,255,0.02)',
                }}
              >
                No recent projects yet. Start a canvas and your recent work will appear here.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
