// ─── Core Color ───
export interface RGBA {
  r: number; // 0-255
  g: number;
  b: number;
  a: number; // 0-255
}

export interface HSV {
  h: number; // 0-360
  s: number; // 0-100
  v: number; // 0-100
}

export interface Color extends RGBA {
  hex: string;
  hsv: HSV;
}

// ─── Pixel Data ───
// Stored as a flat Uint8ClampedArray of RGBA values.
// width * height * 4 bytes. This is the canonical pixel storage format.
export type PixelData = Uint8ClampedArray;

export function createPixelData(width: number, height: number): PixelData {
  return new Uint8ClampedArray(width * height * 4);
}

export function clonePixelData(data: PixelData): PixelData {
  return new Uint8ClampedArray(data);
}

export function getPixelIndex(x: number, y: number, width: number): number {
  return (y * width + x) * 4;
}

export function getPixel(data: PixelData, x: number, y: number, width: number): RGBA {
  const i = getPixelIndex(x, y, width);
  return { r: data[i], g: data[i + 1], b: data[i + 2], a: data[i + 3] };
}

export function setPixel(data: PixelData, x: number, y: number, width: number, color: RGBA): void {
  const i = getPixelIndex(x, y, width);
  data[i] = color.r;
  data[i + 1] = color.g;
  data[i + 2] = color.b;
  data[i + 3] = color.a;
}

// ─── Blend Modes ───
export type BlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color_dodge'
  | 'color_burn'
  | 'difference'
  | 'exclusion';

export const BLEND_MODES: BlendMode[] = [
  'normal', 'multiply', 'screen', 'overlay', 'darken',
  'lighten', 'color_dodge', 'color_burn', 'difference', 'exclusion',
];

export const BLEND_MODE_LABELS: Record<BlendMode, string> = {
  normal: 'Normal',
  multiply: 'Multiply',
  screen: 'Screen',
  overlay: 'Overlay',
  darken: 'Darken',
  lighten: 'Lighten',
  color_dodge: 'Color Dodge',
  color_burn: 'Color Burn',
  difference: 'Difference',
  exclusion: 'Exclusion',
};

// ─── Layer ───
export interface Layer {
  id: string;
  name: string;
  width: number;
  height: number;
  pixels: PixelData;
  opacity: number; // 0-255
  visible: boolean;
  locked: boolean;
  blendMode: BlendMode;
  index: number;
}

export function createLayer(id: string, name: string, width: number, height: number, index: number): Layer {
  return {
    id,
    name,
    width,
    height,
    pixels: createPixelData(width, height),
    opacity: 255,
    visible: true,
    locked: false,
    blendMode: 'normal',
    index,
  };
}

// ─── Project ───
export interface ProjectMetadata {
  name: string;
  createdAt: string;
  modifiedAt: string;
  version: number;
}

export interface Project {
  metadata: ProjectMetadata;
  width: number;
  height: number;
  layers: Layer[];
  palette: RGBA[];
  currentLayerId: string | null;
}

export const PROJECT_FILE_VERSION = 1;

// ─── Tools ───
export type ToolType =
  | 'pencil'
  | 'eraser'
  | 'fill'
  | 'color_picker'
  | 'line'
  | 'rectangle'
  | 'ellipse'
  | 'selection'
  | 'move'
  | 'shade';

export const TOOLS: ToolType[] = [
  'pencil', 'eraser', 'fill', 'color_picker',
  'line', 'rectangle', 'ellipse', 'selection', 'move',
  'shade',
];

export const TOOL_LABELS: Record<ToolType, string> = {
  pencil: 'Pencil',
  eraser: 'Eraser',
  fill: 'Fill Bucket',
  color_picker: 'Color Picker',
  line: 'Line',
  rectangle: 'Rectangle',
  ellipse: 'Ellipse',
  selection: 'Selection',
  move: 'Move',
  shade: 'Shade',
};

export const TOOL_SHORTCUTS: Record<ToolType, string> = {
  pencil: 'P',
  eraser: 'E',
  fill: 'G',
  color_picker: 'I',
  line: 'L',
  rectangle: 'R',
  ellipse: 'O',
  selection: 'S',
  move: 'V',
  shade: 'H',
};

// ─── Tool Events ───
export interface ToolPointerEvent {
  x: number;          // canvas pixel coordinates
  y: number;
  screenX: number;     // screen coordinates
  screenY: number;
  pressure: number;
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  button: number;
}

// ─── Viewport ───
export interface Viewport {
  zoom: number;       // 0.1 to 32
  panX: number;
  panY: number;
}

// ─── Selection ───
export interface Selection {
  x: number;
  y: number;
  width: number;
  height: number;
  active: boolean;
}

// ─── History ───
export type HistoryActionType =
  | 'draw'
  | 'layer_create'
  | 'layer_delete'
  | 'layer_reorder'
  | 'layer_rename'
  | 'layer_opacity'
  | 'layer_blend'
  | 'layer_visibility'
  | 'fill'
  | 'erase'
  | 'transform'
  | 'resize'
  | 'flip'
  | 'rotate';

export interface HistoryEntry {
  id: string;
  action: HistoryActionType;
  timestamp: number;
  width: number;
  height: number;
  layerSnapshots: Array<{
    layerId: string;
    pixels: PixelData;
  }>;
  description: string;
}

// ─── Canvas ───
export interface CanvasSize {
  width: number;
  height: number;
}

// ─── UI State ───
export interface PanelState {
  layersOpen: boolean;
  colorsOpen: boolean;
  propertiesOpen: boolean;
  paletteOpen: boolean;
}

// ─── Drawing state for tools that need it ───
export interface ToolStrokeState {
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  isActive: boolean;
  previewPixels: PixelData | null; // for live preview of shape tools
}

// ─── Clipboard ───
export interface ClipboardData {
  pixels: PixelData;
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
}
