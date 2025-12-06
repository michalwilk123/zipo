"use client";

import { useState, useRef } from "react";
import { PositioningControls } from "@/components/editor/CenteredAnchor";
import { PlanPreviewOverlay } from "@/components/editor/PlanPreviewOverlay";

interface PositionPlanOverlayProps {
  imageUrl: string;
  initialRotation: number;
  initialScale: number;
  onConfirm: (data: { rotation: number; scale: number; width: number; height: number }) => void;
  onCancel: () => void;
}

/**
 * PositionPlanOverlay - Overlay for positioning a floor plan on the map.
 *
 * Shows the plan image centered on screen with rotation/scale controls.
 * The actual center position is tracked by CenterMarker in the map.
 */
export function PositionPlanOverlay({
  imageUrl,
  initialRotation,
  initialScale,
  onConfirm,
  onCancel,
}: PositionPlanOverlayProps) {
  const [rotation, setRotation] = useState(initialRotation);
  const [scale, setScale] = useState(initialScale);
  const imageRef = useRef<HTMLImageElement | null>(null);

  const handleConfirm = () => {
    if (!imageRef.current) {
      console.error("[PositionPlanOverlay] Missing imageRef on confirm");
      return;
    }

    const { offsetWidth, naturalWidth, naturalHeight } = imageRef.current;

    if (!naturalWidth || !naturalHeight) {
      console.error("[PositionPlanOverlay] Missing image natural dimensions");
      return;
    }

    // Calculate effective scale to preserve visual size
    // displayed_pixels = offsetWidth * current_scale
    // We want: naturalWidth * saved_scale = displayed_pixels
    // So: saved_scale = (offsetWidth * current_scale) / naturalWidth
    const effectiveScale = (offsetWidth * scale) / naturalWidth;

    onConfirm({
      rotation,
      scale: effectiveScale,
      width: naturalWidth,
      height: naturalHeight,
    });
  };

  return (
    <>
      {/* Plan image preview */}
      <PlanPreviewOverlay
        imageUrl={imageUrl}
        rotation={rotation}
        scale={scale}
        imageRef={imageRef}
      />

      {/* Controls */}
      <PositioningControls
        showTransformControls
        rotation={rotation}
        scale={scale}
        onRotationChange={setRotation}
        onScaleChange={setScale}
        instruction="Przesuń mapę aby ustawić pozycję planu."
        onConfirm={handleConfirm}
        onCancel={onCancel}
      />
    </>
  );
}
