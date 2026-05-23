/**
 * IPC bridge for file operations between renderer and Electron main process.
 * Uses electron's ipcRenderer (available via nodeIntegration: true).
 */

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { ipcRenderer } = require('electron');

export async function openFileDialog(): Promise<{ buffer: ArrayBuffer; filePath: string } | null> {
  return ipcRenderer.invoke('open-file');
}

export async function saveFile(data: { buffer: ArrayBuffer; filePath: string }): Promise<boolean> {
  return ipcRenderer.invoke('save-file', data);
}

export async function saveFileAs(data: { buffer: ArrayBuffer; defaultName: string }): Promise<string | null> {
  return ipcRenderer.invoke('save-file-as', data);
}

export async function readProjectFile(filePath: string): Promise<{ buffer: ArrayBuffer; filePath: string } | null> {
  return ipcRenderer.invoke('read-project-file', filePath);
}
