// Utility functions for tile calculations
// Adapted from leaflet.offline TileManager

import L from "leaflet";
import type { TileInfo } from "./storage";

/**
 * Get tile URL from template
 */
export function getTileUrl(urlTemplate: string, data: any): string {
  return L.Util.template(urlTemplate, {
    ...data,
    r: L.Browser.retina ? "@2x" : "",
  });
}

/**
 * Get tile points (grid coordinates) for a bounds and tile size
 */
export function getTilePoints(area: L.Bounds, tileSize: L.Point): L.Point[] {
  const points: L.Point[] = [];
  if (!area.min || !area.max) {
    return points;
  }
  const topLeftTile = area.min.divideBy(tileSize.x).floor();
  const bottomRightTile = area.max.divideBy(tileSize.x).floor();

  for (let j = topLeftTile.y; j <= bottomRightTile.y; j += 1) {
    for (let i = topLeftTile.x; i <= bottomRightTile.x; i += 1) {
      points.push(new L.Point(i, j));
    }
  }
  return points;
}

/**
 * Calculate tile URLs for a given bounds and zoom level
 */
export function getTileUrls(
  urlTemplate: string,
  bounds: L.LatLngBounds,
  zoom: number,
  tileSize: number = 256,
  subdomains?: string[],
  zoomOffset: number = 0,
): TileInfo[] {
  const tiles: TileInfo[] = [];

  // Project bounds to pixel coordinates at the given zoom
  const pixelBounds = L.bounds(
    L.CRS.EPSG3857.latLngToPoint(bounds.getNorthWest(), zoom),
    L.CRS.EPSG3857.latLngToPoint(bounds.getSouthEast(), zoom),
  );

  const tilePoints = getTilePoints(
    pixelBounds,
    new L.Point(tileSize, tileSize),
  );

  for (let index = 0; index < tilePoints.length; index += 1) {
    const tilePoint = tilePoints[index];
    const data = {
      x: tilePoint.x,
      y: tilePoint.y,
      z: zoom + zoomOffset,
      s: subdomains?.[0] || "a",
    };

    const key = getTileUrl(urlTemplate, data);
    const url = getTileUrl(urlTemplate, {
      ...data,
      s:
        subdomains?.[Math.abs(tilePoint.x + tilePoint.y) % subdomains.length] ||
        "a",
    });

    tiles.push({
      key,
      url,
      urlTemplate,
      x: tilePoint.x,
      y: tilePoint.y,
      z: zoom,
      createdAt: Date.now(),
    });
  }

  return tiles;
}
