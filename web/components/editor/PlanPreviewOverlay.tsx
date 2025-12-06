"use client";

import { RefObject } from "react";

interface PlanPreviewOverlayProps {
  imageUrl: string;
  rotation: number;
  scale: number;
  imageRef?: RefObject<HTMLImageElement | null>;
}

/**
 * PlanPreviewOverlay - Shows a floor plan image centered on screen during positioning.
 *
 * The image is displayed with pointer-events: none so the map underneath remains interactive.
 * Rotation and scale can be controlled externally via props.
 */
export function PlanPreviewOverlay({
  imageUrl,
  rotation,
  scale,
  imageRef,
}: PlanPreviewOverlayProps) {
  console.log(
    "[PlanPreviewOverlay] Rendering with rotation:",
    rotation,
    "scale:",
    scale,
  );
  return (
    <div className="absolute inset-0 z-[1001] pointer-events-none overflow-hidden">
      <div
        className="absolute left-1/2 top-1/2 origin-center"
        style={{
          transform: `translate(-50%, -50%) rotate(${rotation}deg) scale(${scale})`,
        }}
      >
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imageRef}
            src={imageUrl}
            alt="Plan do pozycjonowania"
            className="max-w-[70vw] max-h-[70vh] opacity-70 border-2 border-dashed border-amber-500 shadow-2xl block"
            draggable={false}
          />
          {/* Center crosshair on image */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8">
            <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-amber-500 -translate-x-1/2" />
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-amber-500 -translate-y-1/2" />
          </div>
        </div>
      </div>
    </div>
  );
}
