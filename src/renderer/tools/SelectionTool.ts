import { BaseTool, drawRectOutline } from './BaseTool';
import type { ToolPointerEvent, ToolType } from '@shared/types';
import { useSelectionStore } from '@renderer/stores/selectionStore';

export class SelectionTool extends BaseTool {
  readonly type: ToolType = 'selection';
  readonly label = 'Selection';
  protected isDrawing = false;
  private startX = 0;
  private startY = 0;

  onPointerDown(event: ToolPointerEvent): boolean {
    this.isDrawing = true;
    this.startX = event.x;
    this.startY = event.y;
    return true;
  }

  onPointerMove(event: ToolPointerEvent): void {
    if (!this.isDrawing) return;
    const x = Math.min(this.startX, event.x);
    const y = Math.min(this.startY, event.y);
    const w = Math.abs(event.x - this.startX);
    const h = Math.abs(event.y - this.startY);
    useSelectionStore.getState().setSelection(x, y, w, h);
  }

  onPointerUp(event: ToolPointerEvent): void {
    if (!this.isDrawing) return;
    this.isDrawing = false;
    const x = Math.min(this.startX, event.x);
    const y = Math.min(this.startY, event.y);
    const w = Math.abs(event.x - this.startX);
    const h = Math.abs(event.y - this.startY);
    useSelectionStore.getState().setSelection(x, y, w, h);
  }

  getCursor(): string {
    return 'crosshair';
  }
}
