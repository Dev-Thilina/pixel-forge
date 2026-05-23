import { BaseTool } from './BaseTool';
import type { ToolPointerEvent, ToolType } from '@shared/types';
import { PencilTool } from './PencilTool';
import { EraserTool } from './EraserTool';
import { FillTool } from './FillTool';
import { ColorPickerTool } from './ColorPickerTool';
import { LineTool } from './LineTool';
import { RectangleTool } from './RectangleTool';
import { EllipseTool } from './EllipseTool';
import { SelectionTool } from './SelectionTool';
import { MoveTool } from './MoveTool';
import { ShadeTool } from './ShadeTool';

/**
 * ToolRegistry - Factory for creating tool instances.
 * Provides a single point of access for all tools.
 */
export class ToolRegistry {
  private tools: Map<string, BaseTool> = new Map();

  constructor() {
    this.register(new PencilTool());
    this.register(new EraserTool());
    this.register(new FillTool());
    this.register(new ColorPickerTool());
    this.register(new LineTool());
    this.register(new RectangleTool());
    this.register(new EllipseTool());
    this.register(new SelectionTool());
    this.register(new MoveTool());
    this.register(new ShadeTool());
  }

  private register(tool: BaseTool): void {
    this.tools.set(tool.type, tool);
  }

  getTool(type: string): BaseTool | undefined {
    return this.tools.get(type);
  }

  getAllTools(): BaseTool[] {
    return Array.from(this.tools.values());
  }

  initialize(callbacks: import('./BaseTool').ToolCallbacks): void {
    for (const tool of this.tools.values()) {
      tool.setCallbacks(callbacks);
    }
  }
}
