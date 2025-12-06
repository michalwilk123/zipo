"use client";

import { useCallback } from "react";
import { RotateCw, RotateCcw, Check, X, ZoomIn, ZoomOut } from "lucide-react";

interface PositioningControlsProps {
  /** Show rotation/scale controls (for floor plans) */
  showTransformControls?: boolean;
  /** Current rotation value */
  rotation?: number;
  /** Current scale value */
  scale?: number;
  /** Called when rotation changes */
  onRotationChange?: (rotation: number) => void;
  /** Called when scale changes */
  onScaleChange?: (scale: number) => void;
  /** Instruction text shown at the bottom */
  instruction: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** Optional additional controls to render */
  children?: React.ReactNode;
}

/**
 * PositioningControls - UI controls for positioning mode.
 *
 * This component handles:
 * - Rotation and scale controls (for floor plans)
 * - Confirm/Cancel buttons
 * - Instructions text
 *
 * The actual marker positioning is handled by CenterMarker component.
 */
export function PositioningControls({
  showTransformControls = false,
  rotation = 0,
  scale = 1,
  onRotationChange,
  onScaleChange,
  instruction,
  onConfirm,
  onCancel,
  children,
}: PositioningControlsProps) {
  // Handle rotation
  const rotateBy = useCallback(
    (degrees: number) => {
      if (onRotationChange) {
        onRotationChange((rotation + degrees + 360) % 360);
      }
    },
    [rotation, onRotationChange],
  );

  // Handle scale
  const scaleBy = useCallback(
    (factor: number) => {
      if (onScaleChange) {
        onScaleChange(Math.max(0.1, Math.min(5, scale * factor)));
      }
    },
    [scale, onScaleChange],
  );

  return (
    <>
      {children}

      {/* Controls panel - positioned at bottom, full width */}
      <div className="absolute bottom-0 left-0 right-0 z-[1002]">
        <div className="bg-white/95 backdrop-blur border-t border-slate-200 shadow-lg">
          <div className="px-3 py-3 space-y-3">
            {showTransformControls && (
              <>
                {/* Rotation and Scale controls - stacked on mobile, side-by-side on desktop */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  {/* Rotation controls */}
                  <div className="flex items-center gap-2 flex-1">
                    <span className="text-xs font-medium text-slate-600 w-12">
                      Obrót:
                    </span>
                    <div className="flex items-center gap-1 border border-slate-200 bg-white flex-1">
                      <button
                        onClick={() => rotateBy(-5)}
                        className="p-2 hover:bg-slate-100 transition-colors text-slate-600"
                        title="Obróć w lewo"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      <div className="text-sm text-slate-900 flex-1 text-center font-mono border-x border-slate-200 py-2">
                        {rotation.toFixed(0)}°
                      </div>
                      <button
                        onClick={() => rotateBy(5)}
                        className="p-2 hover:bg-slate-100 transition-colors text-slate-600"
                        title="Obróć w prawo"
                      >
                        <RotateCw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Scale controls */}
                  <div className="flex items-center gap-2 flex-1">
                    <span className="text-xs font-medium text-slate-600 w-12">
                      Skala:
                    </span>
                    <div className="flex items-center gap-1 border border-slate-200 bg-white flex-1">
                      <button
                        onClick={() => scaleBy(0.9)}
                        className="p-2 hover:bg-slate-100 transition-colors text-slate-600"
                        title="Zmniejsz"
                      >
                        <ZoomOut className="w-4 h-4" />
                      </button>
                      <div className="text-sm text-slate-900 flex-1 text-center font-mono border-x border-slate-200 py-2">
                        {(scale * 100).toFixed(0)}%
                      </div>
                      <button
                        onClick={() => scaleBy(1.1)}
                        className="p-2 hover:bg-slate-100 transition-colors text-slate-600"
                        title="Powiększ"
                      >
                        <ZoomIn className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Confirm/Cancel - full width on mobile */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={onCancel}
                className="px-4 py-2.5 border border-slate-300 hover:bg-slate-50 transition-colors text-slate-700 text-sm font-medium flex items-center justify-center gap-1"
              >
                <X className="w-4 h-4" />
                <span>Anuluj</span>
              </button>
              <button
                onClick={onConfirm}
                className="px-4 py-2.5 bg-green-600 hover:bg-green-500 transition-colors text-white text-sm font-medium flex items-center justify-center gap-1"
              >
                <Check className="w-4 h-4" />
                <span>Zatwierdź</span>
              </button>
            </div>

            {/* Instructions */}
            <div className="text-xs text-slate-500 text-center leading-tight">
              {instruction}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// Keep the old export name for backward compatibility during migration
export const CenteredAnchor = PositioningControls;
