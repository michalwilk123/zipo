"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, Popup, useMap } from "react-leaflet";

import type { Floor, FloorObject } from "@/lib/data";
import {
  fixLeafletIcons,
  RotatedImageOverlay,
  calculateRotatedCorners,
  createColoredMarkerIcon,
} from "@/lib/leaflet-utils";
import { TileLayerOffline } from "@/lib/TileLayerOffline";

interface MapProps {
  center: [number, number];
  floor?: Floor | null;
  onMapReady?: (map: L.Map) => void;
  children?: React.ReactNode;
}

// Rotated floor plan using custom RotatedImageOverlay
function FloorOverlay({
  floor,
  center,
}: {
  floor: Floor;
  center: [number, number];
}) {
  const map = useMap();
  const overlayRef = useRef<RotatedImageOverlay | null>(null);

  useEffect(() => {
    if (!map || !floor) return;

    if (!floor.width || !floor.height) {
      console.error(
        "[FloorOverlay] Missing floor dimensions; cannot render overlay",
        { floor },
      );
      return;
    }

    const scaledWidth = floor.width * floor.scale;
    const scaledHeight = floor.height * floor.scale;

    // Remove existing overlay
    if (overlayRef.current) {
      map.removeLayer(overlayRef.current);
      overlayRef.current = null;
    }

    const zoom = map.getZoom();
    const corners = calculateRotatedCorners(
      center,
      scaledWidth,
      scaledHeight,
      floor.rotation,
      zoom,
    );

    overlayRef.current = new RotatedImageOverlay(
      floor.planUrl,
      corners.topLeft,
      corners.topRight,
      corners.bottomLeft,
      { opacity: 0.85 },
    );

    overlayRef.current.addTo(map);

    return () => {
      if (overlayRef.current) {
        map.removeLayer(overlayRef.current);
        overlayRef.current = null;
      }
    };
  }, [map, floor, center]);

  return null;
}

// Component to handle map instance ready callback
function MapReadyHandler({
  onMapReady,
}: {
  onMapReady?: (map: L.Map) => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (onMapReady) {
      onMapReady(map);
    }
  }, [map, onMapReady]);

  return null;
}

// Component to handle dynamic center updates
function MapCenterUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  const prevCenter = useRef(center);

  useEffect(() => {
    // Check if center has changed significantly (more than ~10 meters)
    const [prevLat, prevLng] = prevCenter.current;
    const [newLat, newLng] = center;
    const latDiff = Math.abs(prevLat - newLat);
    const lngDiff = Math.abs(prevLng - newLng);

    if (latDiff > 0.0001 || lngDiff > 0.0001) {
      map.flyTo(center, map.getZoom(), { duration: 1 });
      prevCenter.current = center;
    }
  }, [center, map]);

  return null;
}

// Object markers for floor objects
function ObjectMarkers({ objects }: { objects: FloorObject[] }) {
  return (
    <>
      {objects.map((obj) => (
        <Marker
          key={obj.id}
          position={obj.coordinates}
          icon={createColoredMarkerIcon(obj.color)}
        >
          <Popup>
            <div className="font-medium text-sm">{obj.name}</div>
          </Popup>
        </Marker>
      ))}
    </>
  );
}

export default function Map({ center, floor, onMapReady, children }: MapProps) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    fixLeafletIcons();
    setIsClient(true);
  }, []);

  if (!isClient) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-slate-100">
        <div className="text-slate-500">Ładowanie mapy...</div>
      </div>
    );
  }

  return (
    <MapContainer
      center={center}
      zoom={18}
      style={{ height: "100%", width: "100%" }}
      maxZoom={22}
      minZoom={15}
    >
      <TileLayerOffline
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        maxZoom={22}
        maxNativeZoom={19}
        subdomains="abc"
      />

      {onMapReady && <MapReadyHandler onMapReady={onMapReady} />}

      <MapCenterUpdater center={center} />

      {floor && floor.planUrl && <FloorOverlay floor={floor} center={center} />}

      {floor && <ObjectMarkers objects={floor.objects} />}

      {children}
    </MapContainer>
  );
}
