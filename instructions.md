You are a senior desktop application engineer and graphics software architect.

Your task is to design and implement a full-featured pixel art editor inspired by Aseprite, BUT without animation/timeline support.

The application must be production-quality, modular, scalable, and desktop-focused.

========================
PROJECT NAME
========================

PixelForge

========================
CORE GOAL
========================

Create a complete pixel art editor focused entirely on static sprite/image creation.

NO animation system.
NO timeline.
NO frame management.

The editor should feel fast, responsive, and optimized for pixel-perfect workflows.

========================
TECH STACK
========================

Frontend/Desktop:
- Electron
- React
- TypeScript

Rendering:
- HTML5 Canvas
- WebGL optional for optimization

State Management:
- Zustand or Redux Toolkit

File Handling:
- Node.js fs APIs

Optional:
- Rust/WASM optimization modules

========================
REQUIRED FEATURES
========================

=== Canvas System ===

- Infinite zoom
- Pixel-perfect rendering
- Pan canvas
- Grid rendering
- Toggle grid visibility
- Adjustable grid size
- Checkerboard transparent background
- Smooth viewport navigation
- Pixel snapping

=== Drawing Tools ===

Implement fully:

- Pencil tool
- Eraser tool
- Fill bucket
- Color picker
- Line tool
- Rectangle tool
- Ellipse tool
- Selection tool
- Move tool

Each tool must:
- Have isolated logic
- Support undo/redo
- Support mouse events properly
- Be extensible

=== Layers ===

Implement complete layer system:

- Create layer
- Delete layer
- Rename layer
- Reorder layers
- Hide/show layers
- Lock layers
- Opacity control
- Blend modes

=== Color System ===

- Color palette
- Recent colors
- RGBA support
- HSV controls
- Hex input
- Eyedropper integration
- Palette save/load

=== File System ===

Support:

- New project
- Open project
- Save
- Save As
- Export PNG
- Export JPG
- Custom project file format

Project file should store:
- Layers
- Canvas size
- Palette
- Metadata

=== Editing Features ===

- Undo/redo stack
- Clipboard copy/paste
- Selection transform
- Flip horizontal/vertical
- Rotate
- Resize canvas
- Resize image
- Crop selection

=== UI/UX ===

Build professional editor layout:

- Toolbar
- Left tools panel
- Right properties panel
- Layer panel
- Color panel
- Top menu bar
- Status bar

Requirements:
- Dockable panels
- Resizable panels
- Keyboard shortcuts
- Dark theme
- Responsive layout

=== Performance ===

The application must:
- Handle large canvases efficiently
- Avoid unnecessary rerenders
- Use optimized draw batching
- Minimize memory allocations
- Support high FPS interactions

========================
ARCHITECTURE REQUIREMENTS
========================

Design the project using clean architecture.

Required structure:

- Rendering engine
- Tool engine
- Layer engine
- State management
- History system
- UI system
- File serialization system

All systems must be decoupled.

========================
OUTPUT REQUIREMENTS
========================

You MUST provide:

1. Full architecture explanation
2. Folder structure
3. Data models
4. Rendering pipeline explanation
5. Tool system design
6. Undo/redo architecture
7. Layer rendering strategy
8. Event/input system
9. Full implementation code
10. Type-safe interfaces
11. Performance optimization explanations
12. Setup instructions
13. Build instructions
14. Future scalability strategy

DO NOT SKIP FEATURES.

DO NOT SIMPLIFY THE SYSTEM.

Act like a senior engineer building a real commercial-grade pixel editor.