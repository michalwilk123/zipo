"use client";

import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";

interface CenterMarkerProps {
  /** Called when marker gets a new position (on dragend) */
  onNewPosition?: (latlng: [number, number]) => void;
  /** Marker color */
  color?: string;
}

/**
 * CenterMarker - A marker that stays at the map center.
 *
 * Based on Leaflet.CenterMarker plugin:
 * - Marker stays at map center
 * - During drag: real marker hidden, CSS-positioned copy shown at screen center
 * - On dragend: marker position updates, fires onNewPosition
 */
export function CenterMarker({
  onNewPosition,
  color = "#3b82f6",
}: CenterMarkerProps) {
  const map = useMap();
  const markerRef = useRef<L.Marker | null>(null);
  const liftedRef = useRef<HTMLDivElement | null>(null);
  const handlersRef = useRef<{
    dragstart: () => void;
    dragend: () => void;
    move: () => void;
  } | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!map) return;

    let mounted = true;

    import("leaflet").then((L) => {
      if (!mounted) return;

      // Create pin icon using DivIcon
      const pinStyles = `
        background-color: ${color};
        width: 2rem;
        height: 2rem;
        display: block;
        left: -1rem;
        top: -1rem;
        position: relative;
        border-radius: 2rem 2rem 0;
        transform: rotate(45deg);
        border: 2px solid #FFFFFF;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      `;

      const icon = L.divIcon({
        className: "center-marker-pin",
        iconAnchor: [0, 0],
        html: `<span style="${pinStyles}"></span>`,
      });

      // Create marker at map center
      const marker = L.marker(map.getCenter(), { icon }).addTo(map);
      markerRef.current = marker;

      // Create lifted marker container (fixed at screen center)
      const container = document.createElement("div");
      container.style.cssText = `
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        display: none;
        z-index: 1000;
        pointer-events: none;
      `;

      // Clone icon into lifted container
      container.innerHTML = `<span style="${pinStyles}"></span>`;

      // Add to map container
      map.getContainer().appendChild(container);
      liftedRef.current = container;

      // On dragstart: show lifted, hide real marker
      const onDragStart = () => {
        const el = marker.getElement();
        if (el) el.style.display = "none";
        container.style.display = "block";
      };

      // On dragend: update marker position, show real, hide lifted
      const onDragEnd = () => {
        const center = map.getCenter();
        marker.setLatLng(center);
        const el = marker.getElement();
        if (el) el.style.display = "";
        container.style.display = "none";

        console.log(
          "[CenterMarker] Drag end - Center:",
          center.lat.toFixed(6),
          center.lng.toFixed(6),
        );

        if (onNewPosition) {
          onNewPosition([center.lat, center.lng]);
        }
      };

      // Also update position on map move (e.g. flyTo, resize)
      const onMove = () => {
        const center = map.getCenter();
        marker.setLatLng(center);

        // Debug pixel positioning
        const containerPoint = map.latLngToContainerPoint(center);
        const size = map.getSize();
        console.log(
          `[CenterMarker] Move - Map Size: ${size.x}x${size.y}, Center Pixel: ${containerPoint.x.toFixed(1)},${containerPoint.y.toFixed(1)}, Expected: ${size.x / 2},${size.y / 2}`,
        );
      };

      // Store handlers for cleanup
      handlersRef.current = {
        dragstart: onDragStart,
        dragend: onDragEnd,
        move: onMove,
      };

      map.on("dragstart", onDragStart);
      map.on("dragend", onDragEnd);
      map.on("move", onMove);

      // Fire initial position
      if (onNewPosition) {
        const center = map.getCenter();
        onNewPosition([center.lat, center.lng]);
      }

      // Force map resize check for mobile viewports
      // Store timer in ref for cleanup
      timerRef.current = setTimeout(() => {
        map.invalidateSize();
        onMove(); // Update marker position after resize
      }, 100);
    });

    return () => {
      mounted = false;

      // Clear resize timer
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      // Clean up marker
      if (markerRef.current) {
        try {
          map.removeLayer(markerRef.current);
        } catch (e) {
          console.warn("Failed to remove marker layer", e);
        }
        markerRef.current = null;
      }

      // Clean up lifted container
      if (liftedRef.current?.parentNode) {
        liftedRef.current.parentNode.removeChild(liftedRef.current);
        liftedRef.current = null;
      }

      // Clean up event handlers
      if (handlersRef.current) {
        map.off("dragstart", handlersRef.current.dragstart);
        map.off("dragend", handlersRef.current.dragend);
        map.off("move", handlersRef.current.move);
        handlersRef.current = null;
      }
    };
  }, [map, onNewPosition, color]);

  return null;
}
