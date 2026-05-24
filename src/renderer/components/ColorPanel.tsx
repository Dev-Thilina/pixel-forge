import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useColorStore } from '@renderer/stores/colorStore';
import { hsvToRgb, rgbToHsv, rgbToHex, hexToRgb, rgbaToColor } from '@shared/color';
import type { Color as ColorType, RGBA } from '@shared/types';
import { useTheme } from '@renderer/hooks/useTheme';

const SWATCH_SIZE = 20;

export const ColorPanel: React.FC = () => {
  const theme = useTheme();
  const c = theme.colors;
  const primaryColor = useColorStore((s) => s.primaryColor);
  const secondaryColor = useColorStore((s) => s.secondaryColor);
  const palette = useColorStore((s) => s.palette);
  const recentColors = useColorStore((s) => s.recentColors);
  const setPrimaryColor = useColorStore((s) => s.setPrimaryColor);
  const setSecondaryColor = useColorStore((s) => s.setSecondaryColor);
  const swapColors = useColorStore((s) => s.swapColors);
  const addToPalette = useColorStore((s) => s.addToPalette);
  const removeFromPalette = useColorStore((s) => s.removeFromPalette);
  const setPalette = useColorStore((s) => s.setPalette);

  const shadingRange = useColorStore((s) => s.shadingRange);
  const setShadingRange = useColorStore((s) => s.setShadingRange);
  const clearShadingRange = useColorStore((s) => s.clearShadingRange);

  const [hexInput, setHexInput] = useState(primaryColor.hex);
  const [hsvValues, setHsvValues] = useState({ h: primaryColor.hsv.h, s: primaryColor.hsv.s, v: primaryColor.hsv.v });
  const [activeColorTab, setActiveColorTab] = useState<'sliders' | 'wheel'>('wheel');
  const [rangePicking, setRangePicking] = useState(false);

  // Classic color wheel state
  const wheelRef = useRef<HTMLCanvasElement>(null);
  const wheelPicking = useRef(false);
  const wheelSize = 180;

  const handleColorClick = useCallback((color: RGBA, isPrimary: boolean) => {
    if (isPrimary) setPrimaryColor(color);
    else setSecondaryColor(color);
  }, [setPrimaryColor, setSecondaryColor]);

  const handleHSVChange = useCallback((field: 'h' | 's' | 'v', value: number) => {
    const newHsv = { ...hsvValues, [field]: value };
    setHsvValues(newHsv);
    const rgb = hsvToRgb(newHsv.h, newHsv.s, newHsv.v);
    const color = rgbaToColor(rgb.r, rgb.g, rgb.b, primaryColor.a);
    setPrimaryColor(color);
    setHexInput(color.hex);
  }, [hsvValues, primaryColor.a, setPrimaryColor]);

  const handleHexChange = useCallback((hex: string) => {
    setHexInput(hex);
    const rgb = hexToRgb(hex);
    if (rgb) {
      const color = rgbaToColor(rgb.r, rgb.g, rgb.b, primaryColor.a);
      setPrimaryColor(color);
      setHsvValues(color.hsv);
    }
  }, [primaryColor.a, setPrimaryColor]);

  const handleRGBChange = useCallback((field: 'r' | 'g' | 'b', value: number) => {
    const newR = field === 'r' ? value : primaryColor.r;
    const newG = field === 'g' ? value : primaryColor.g;
    const newB = field === 'b' ? value : primaryColor.b;
    const color = rgbaToColor(newR, newG, newB, primaryColor.a);
    setPrimaryColor(color);
    setHexInput(color.hex);
    setHsvValues(color.hsv);
  }, [primaryColor, setPrimaryColor]);

  const handleAlphaChange = useCallback((value: number) => {
    const color = rgbaToColor(primaryColor.r, primaryColor.g, primaryColor.b, value);
    setPrimaryColor(color);
  }, [primaryColor, setPrimaryColor]);

  // ─── Color Wheel ───
  useEffect(() => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const cx = wheelSize / 2;
    const cy = wheelSize / 2;
    const radius = wheelSize / 2 - 4;

    ctx.clearRect(0, 0, wheelSize, wheelSize);

    for (let angle = 0; angle < 360; angle += 1) {
      const rad = (angle * Math.PI) / 180;
      const x1 = cx + (radius - 2) * Math.cos(rad);
      const y1 = cy + (radius - 2) * Math.sin(rad);
      const x2 = cx + radius * Math.cos(rad);
      const y2 = cy + radius * Math.sin(rad);
      ctx.strokeStyle = `hsl(${angle}, 100%, 50%)`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    const imgData = ctx.createImageData(radius - 6, radius - 6);
    for (let y = 0; y < imgData.height; y++) {
      for (let x = 0; x < imgData.width; x++) {
        const dx = x - (imgData.width / 2);
        const dy = y - (imgData.height / 2);
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > imgData.width / 2) continue;
        const hue = hsvValues.h;
        const sat = (x / imgData.width) * 100;
        const val = 100 - (y / imgData.height) * 100;
        const rgb = hsvToRgb(hue, sat, val);
        const i = (y * imgData.width + x) * 4;
        imgData.data[i] = rgb.r;
        imgData.data[i + 1] = rgb.g;
        imgData.data[i + 2] = rgb.b;
        imgData.data[i + 3] = 255;
      }
    }
    ctx.putImageData(imgData, cx - (radius - 6) / 2, cy - (radius - 6) / 2);

    const indicatorAngle = (hsvValues.h * Math.PI) / 180;
    const ix = cx + (radius - 1) * Math.cos(indicatorAngle);
    const iy = cy + (radius - 1) * Math.sin(indicatorAngle);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ix, iy, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(ix, iy, 5, 0, Math.PI * 2);
    ctx.stroke();
  }, [hsvValues.h]);

  const handleWheelMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    wheelPicking.current = true;
    handleWheelPick(e);
  }, [hsvValues]);

  const handleWheelMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!wheelPicking.current) return;
    handleWheelPick(e);
  }, [hsvValues]);

  const handleWheelPick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const cx = wheelSize / 2;
    const cy = wheelSize / 2;
    const dx = mx - cx;
    const dy = my - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const radius = wheelSize / 2 - 4;

    if (dist > radius - 4 && dist < radius + 4) {
      let angle = Math.atan2(dy, dx) * (180 / Math.PI);
      if (angle < 0) angle += 360;
      setHsvValues(prev => ({ ...prev, h: Math.round(angle) }));
      const rgb = hsvToRgb(Math.round(angle), hsvValues.s, hsvValues.v);
      const color = rgbaToColor(rgb.r, rgb.g, rgb.b, primaryColor.a);
      setPrimaryColor(color);
      setHexInput(color.hex);
    } else if (dist < radius - 6) {
      const sat = Math.round(((mx - (cx - (radius - 6) / 2)) / (radius - 6)) * 100);
      const val = Math.round(100 - ((my - (cy - (radius - 6) / 2)) / (radius - 6)) * 100);
      const clampedSat = Math.max(0, Math.min(100, sat));
      const clampedVal = Math.max(0, Math.min(100, val));
      setHsvValues(prev => ({ ...prev, s: clampedSat, v: clampedVal }));
      const rgb = hsvToRgb(hsvValues.h, clampedSat, clampedVal);
      const color = rgbaToColor(rgb.r, rgb.g, rgb.b, primaryColor.a);
      setPrimaryColor(color);
      setHexInput(color.hex);
    }
  }, [hsvValues, primaryColor.a, setPrimaryColor]);

  const handleWheelUp = useCallback(() => {
    wheelPicking.current = false;
    useColorStore.getState().addRecentColor({ r: primaryColor.r, g: primaryColor.g, b: primaryColor.b, a: primaryColor.a });
  }, [primaryColor]);

  // ─── Palette Save/Load ───
  const handleExportPalette = useCallback(() => {
    const paletteData = palette.map(c => `${c.r},${c.g},${c.b},${c.a}`).join('\n');
    const blob = new Blob([paletteData], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'palette.txt';
    a.click();
    URL.revokeObjectURL(url);
  }, [palette]);

  const handleImportPalette = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.txt,.hex,.pal,.gpl';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      const lines = text.split('\n').filter(l => l.trim() && !l.startsWith('#') && !l.startsWith('GIMP') && !l.startsWith('Name:') && !l.startsWith('Columns:'));
      const colors: RGBA[] = [];
      for (const line of lines) {
        const parts = line.trim().split(/[\s,]+/);
        if (parts.length >= 3) {
          const r = parseInt(parts[0]);
          const g = parseInt(parts[1]);
          const b = parseInt(parts[2]);
          const a = parts.length >= 4 ? parseInt(parts[3]) : 255;
          if (!isNaN(r) && !isNaN(g) && !isNaN(b)) colors.push({ r, g, b, a });
        }
      }
      if (colors.length > 0) setPalette(colors);
    };
    input.click();
  }, [setPalette]);

  const handlePaletteClick = useCallback((index: number) => {
    const pal = useColorStore.getState().palette;
    if (rangePicking) {
      if (shadingRange === null) {
        setShadingRange(index, index);
      } else {
        setShadingRange(Math.min(shadingRange.start, index), Math.max(shadingRange.end, index));
        setRangePicking(false);
      }
    } else {
      setPrimaryColor(pal[index]);
    }
  }, [rangePicking, shadingRange, setShadingRange, setPrimaryColor]);

  const inputBaseStyle: React.CSSProperties = {
    background: c.bgPrimary,
    border: `1px solid ${c.border}`,
    color: c.textPrimary,
    fontSize: 11,
    padding: '2px 4px',
    outline: 'none',
    borderRadius: 4,
  };

  return (
    <div style={{
      width: 240,
      backgroundColor: c.bgSecondary,
      borderLeft: `1px solid ${c.border}`,
      display: 'flex',
      flexDirection: 'column',
      userSelect: 'none',
      overflowY: 'auto',
    }}>
      {/* Color Swatches */}
      <div style={{ padding: '8px 8px 4px 8px' }}>
        <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
          <div
            onClick={() => handleColorClick(primaryColor, true)}
            style={{
              width: 32, height: 32, borderRadius: 4,
              backgroundColor: `rgba(${primaryColor.r},${primaryColor.g},${primaryColor.b},${primaryColor.a / 255})`,
              border: '2px solid #fff', cursor: 'pointer',
              boxShadow: `0 0 0 1px ${c.border}`,
            }}
            title="Primary color"
          />
          <div
            onClick={() => handleColorClick(secondaryColor, false)}
            style={{
              width: 28, height: 28, borderRadius: 4,
              backgroundColor: `rgba(${secondaryColor.r},${secondaryColor.g},${secondaryColor.b},${secondaryColor.a / 255})`,
              border: '2px solid #ccc', cursor: 'pointer',
              marginLeft: -12, marginTop: 8,
              boxShadow: `0 0 0 1px ${c.border}`,
            }}
            title="Secondary color"
          />
          <button onClick={swapColors} style={{
            marginLeft: 8, padding: '2px 6px', fontSize: 10,
            background: c.bgPrimary, border: `1px solid ${c.border}`, color: c.textSecondary,
            cursor: 'pointer', borderRadius: 4,
          }}>↔</button>
        </div>

        {/* Tab: Sliders / Wheel */}
        <div style={{ display: 'flex', marginBottom: 8, gap: 2 }}>
          {(['wheel', 'sliders'] as const).map(tab => (
            <button key={tab} onClick={() => setActiveColorTab(tab)} style={{
              flex: 1, padding: '3px 0', fontSize: 10,
              background: activeColorTab === tab ? c.bgTertiary : 'transparent',
              border: `1px solid ${activeColorTab === tab ? c.border : 'transparent'}`,
              color: activeColorTab === tab ? c.textPrimary : c.textMuted,
              cursor: 'pointer', borderRadius: 4, textTransform: 'uppercase',
            }}>
              {tab === 'wheel' ? 'Wheel' : 'Sliders'}
            </button>
          ))}
        </div>

        {activeColorTab === 'wheel' ? (
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
            <canvas
              ref={wheelRef}
              width={wheelSize}
              height={wheelSize}
              onMouseDown={handleWheelMouseDown}
              onMouseMove={handleWheelMouseMove}
              onMouseUp={handleWheelUp}
              onMouseLeave={handleWheelUp}
              style={{ borderRadius: 4, cursor: 'crosshair', display: 'block' }}
            />
          </div>
        ) : (
          <>
            <div style={{ fontSize: 10, color: c.textMuted, marginBottom: 2 }}>H</div>
            <input type="range" min={0} max={360} value={hsvValues.h}
              onChange={(e) => handleHSVChange('h', Number(e.target.value))}
              style={{ width: '100%', height: 14 }} />
            <div style={{ fontSize: 10, color: c.textMuted, marginBottom: 2 }}>S</div>
            <input type="range" min={0} max={100} value={hsvValues.s}
              onChange={(e) => handleHSVChange('s', Number(e.target.value))}
              style={{ width: '100%', height: 14 }} />
            <div style={{ fontSize: 10, color: c.textMuted, marginBottom: 2 }}>V</div>
            <input type="range" min={0} max={100} value={hsvValues.v}
              onChange={(e) => handleHSVChange('v', Number(e.target.value))}
              style={{ width: '100%', height: 14 }} />
          </>
        )}

        {/* RGB inputs */}
        <div style={{ display: 'flex', gap: 4, marginTop: 8 }}>
          {(['r', 'g', 'b'] as const).map((ch) => (
            <div key={ch} style={{ flex: 1 }}>
              <div style={{ fontSize: 9, color: c.textMuted, textTransform: 'uppercase' }}>{ch}</div>
              <input type="number" min={0} max={255} value={primaryColor[ch]}
                onChange={(e) => handleRGBChange(ch, Number(e.target.value))}
                style={inputBaseStyle} />
            </div>
          ))}
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 9, color: c.textMuted }}>A</div>
            <input type="number" min={0} max={255} value={primaryColor.a}
              onChange={(e) => handleAlphaChange(Number(e.target.value))}
              style={inputBaseStyle} />
          </div>
        </div>

        {/* Hex input */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 6 }}>
          <span style={{ fontSize: 10, color: c.textMuted }}>#</span>
          <input value={hexInput.replace('#', '')}
            onChange={(e) => handleHexChange('#' + e.target.value)}
            style={{
              flex: 1, ...inputBaseStyle, fontFamily: 'monospace',
            }} maxLength={6} />
        </div>
      </div>

      {/* Palette */}
      <div style={{
        padding: '4px 8px 0', fontSize: 10, color: c.textMuted, fontWeight: 600,
        borderTop: `1px solid ${c.border}`, paddingTop: 6,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span>Palette</span>
        <div style={{ display: 'flex', gap: 2 }}>
          <button onClick={handleImportPalette} style={smBtn(c)}>Load</button>
          <button onClick={handleExportPalette} style={smBtn(c)}>Save</button>
          <button onClick={() => addToPalette({ r: primaryColor.r, g: primaryColor.g, b: primaryColor.b, a: primaryColor.a })} style={smBtn(c)}>
            + Add
          </button>
        </div>
      </div>
      <div style={{ padding: '4px 8px 8px', display: 'flex', flexWrap: 'wrap', gap: 2 }}>
        {palette.map((color, i) => {
          const inRange = shadingRange !== null && i >= Math.min(shadingRange.start, shadingRange.end) && i <= Math.max(shadingRange.start, shadingRange.end);
          return (
            <div key={i}
              onClick={() => handlePaletteClick(i)}
              onContextMenu={(e) => { e.preventDefault(); removeFromPalette(i); }}
              style={{
                width: SWATCH_SIZE, height: SWATCH_SIZE,
                backgroundColor: `rgba(${color.r},${color.g},${color.b},${(color.a ?? 255) / 255})`,
                border: inRange ? `2px solid ${c.borderActive}` : `1px solid ${c.border}`,
                borderRadius: 4, cursor: 'pointer',
                boxShadow: inRange ? `0 0 4px ${c.borderActive}66` : 'none',
                transition: 'border-color 0.1s',
              }}
              title={`RGB(${color.r},${color.g},${color.b})`}
            />
          );
        })}
      </div>

      {/* Shading Range */}
      <div style={{
        padding: '4px 8px 0', fontSize: 10, color: c.textMuted,
        borderTop: `1px solid ${c.border}`, paddingTop: 6,
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <span>Shade Range</span>
        <div style={{ display: 'flex', gap: 2 }}>
          <button onClick={() => setRangePicking(!rangePicking)}
            style={{
              fontSize: 9, padding: '1px 4px',
              background: rangePicking ? c.bgActive : c.bgPrimary,
              border: rangePicking ? `1px solid ${c.borderActive}` : `1px solid ${c.border}`,
              color: rangePicking ? c.borderActive : c.textSecondary,
              cursor: 'pointer', borderRadius: 4,
            }}>
            {rangePicking ? 'Picking...' : 'Set'}
          </button>
          <button onClick={clearShadingRange} style={smBtn(c)}>Clear</button>
        </div>
      </div>
      <div style={{ padding: '0 8px 4px', fontSize: 9, color: c.textMuted }}>
        {shadingRange
          ? `Range: palette[${Math.min(shadingRange.start, shadingRange.end)}] → palette[${Math.max(shadingRange.start, shadingRange.end)}] (${Math.abs(shadingRange.end - shadingRange.start) + 1} colors)`
          : rangePicking ? 'Click first color in palette' : 'Set range, then use Shade tool (H)'
        }
      </div>

      {/* Recent Colors */}
      {recentColors.length > 0 && (
        <>
          <div style={{
            padding: '0 8px', fontSize: 10, color: c.textMuted, fontWeight: 600,
            borderTop: `1px solid ${c.border}`, paddingTop: 6, marginTop: 4,
          }}>
            Recent
          </div>
          <div style={{ padding: '4px 8px 8px', display: 'flex', flexWrap: 'wrap', gap: 2 }}>
            {recentColors.map((color, i) => (
              <div key={i} onClick={() => setPrimaryColor(color)}
                style={{
                  width: 14, height: 14,
                  backgroundColor: `rgba(${color.r},${color.g},${color.b},${(color.a ?? 255) / 255})`,
                  border: `1px solid ${c.border}`, borderRadius: 4, cursor: 'pointer',
                }} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const smBtn = (c: any): React.CSSProperties => ({
  fontSize: 9,
  padding: '1px 4px',
  background: c.bgPrimary,
  border: `1px solid ${c.border}`,
  color: c.textSecondary,
  cursor: 'pointer',
  borderRadius: 4,
});
