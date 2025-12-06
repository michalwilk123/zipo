import L from "leaflet";

// Fix for default marker icons in Next.js/Leaflet
export const fixLeafletIcons = () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  delete (L.Icon.Default.prototype as any)._getIconUrl;

  L.Icon.Default.mergeOptions({
    iconRetinaUrl:
      "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
    iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
    shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  });
};

/**
 * Rotated Image Overlay
 * Based on Leaflet.ImageOverlay.Rotated.js - uses three control points for rotation/skew
 */
export class RotatedImageOverlay extends L.Layer {
  private _url: string;
  private _topLeft: L.LatLng;
  private _topRight: L.LatLng;
  private _bottomLeft: L.LatLng;
  private _image: HTMLDivElement | null = null;
  private _rawImage: HTMLImageElement | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  _map: any = null;

  options: L.ImageOverlayOptions & {
    opacity?: number;
    interactive?: boolean;
    alt?: string;
  };

  constructor(
    url: string,
    topLeft: L.LatLngExpression,
    topRight: L.LatLngExpression,
    bottomLeft: L.LatLngExpression,
    options?: L.ImageOverlayOptions,
  ) {
    super();
    this._url = url;
    this._topLeft = L.latLng(topLeft);
    this._topRight = L.latLng(topRight);
    this._bottomLeft = L.latLng(bottomLeft);
    this.options = options || {};
    L.setOptions(this, options);
  }

  onAdd(map: L.Map): this {
    this._map = map;

    if (!this._image) {
      this._initImage();
    }

    if (this.options.opacity !== undefined && this.options.opacity < 1) {
      this._updateOpacity();
    }

    // Use overlayPane explicitly to ensure proper z-ordering
    const pane = map.getPane("overlayPane");
    if (pane && this._image) {
      pane.appendChild(this._image);
    }

    map.on("zoomend", this._reset, this);
    map.on("viewreset", this._reset, this);
    map.on("move", this._reset, this);

    this._reset();
    return this;
  }

  onRemove(map: L.Map): this {
    map.off("zoomend", this._reset, this);
    map.off("viewreset", this._reset, this);
    map.off("move", this._reset, this);

    if (this._image && this._image.parentNode) {
      this._image.parentNode.removeChild(this._image);
    }

    this._map = null;
    return this;
  }

  private _initImage(): void {
    const img = document.createElement("img");
    img.style.display = "none";
    img.style.position = "absolute";
    img.style.left = "0";
    img.style.top = "0";
    img.src = this._url;
    img.className = "leaflet-image-layer";
    this._rawImage = img;

    const div = document.createElement("div");
    div.className = "leaflet-image-layer leaflet-zoom-animated";
    div.appendChild(img);
    div.style.position = "absolute";
    div.style.overflow = "visible"; // Ensure transformed image isn't clipped
    div.style.pointerEvents = "none"; // Don't block map interactions
    this._image = div;

    img.onload = () => {
      this._reset();
      img.style.display = "block";
      this.fire("load");
    };

    img.onerror = () => {
      console.error("Failed to load floor plan image:", this._url);
    };

    if (this.options.alt) {
      img.alt = this.options.alt;
    }
  }

  private _updateOpacity(): void {
    if (this._rawImage && this.options.opacity !== undefined) {
      this._rawImage.style.opacity = String(this.options.opacity);
    }
  }

  private _reset(): void {
    if (!this._map || !this._image || !this._rawImage) return;

    const map = this._map;

    // Project control points to layer pixel coordinates
    const pxTopLeft = map.latLngToLayerPoint(this._topLeft);
    const pxTopRight = map.latLngToLayerPoint(this._topRight);
    const pxBottomLeft = map.latLngToLayerPoint(this._bottomLeft);

    // Infer bottom right from parallelogram
    const pxBottomRight = pxTopRight.subtract(pxTopLeft).add(pxBottomLeft);

    // Calculate bounding box for positioning
    const pxBounds = L.bounds([
      pxTopLeft,
      pxTopRight,
      pxBottomLeft,
      pxBottomRight,
    ]);
    const size = pxBounds.getSize();
    const minPoint = pxBounds.min;

    if (!minPoint) return;

    const pxTopLeftInDiv = pxTopLeft.subtract(minPoint);

    // Position the container div
    L.DomUtil.setPosition(this._image, minPoint);
    this._image.style.width = size.x + "px";
    this._image.style.height = size.y + "px";

    const imgW = this._rawImage.naturalWidth || this._rawImage.width;
    const imgH = this._rawImage.naturalHeight || this._rawImage.height;

    if (!imgW || !imgH) {
      return;
    }

    // Calculate transformation vectors
    const vectorX = pxTopRight.subtract(pxTopLeft);
    const vectorY = pxBottomLeft.subtract(pxTopLeft);

    // Apply CSS matrix transform
    this._rawImage.style.transformOrigin = "0 0";
    this._rawImage.style.transform = `matrix(${vectorX.x / imgW}, ${vectorX.y / imgW}, ${vectorY.x / imgH}, ${vectorY.y / imgH}, ${pxTopLeftInDiv.x}, ${pxTopLeftInDiv.y})`;
  }

  setUrl(url: string): this {
    this._url = url;
    if (this._rawImage) {
      this._rawImage.src = url;
    }
    return this;
  }

  reposition(
    topLeft: L.LatLngExpression,
    topRight: L.LatLngExpression,
    bottomLeft: L.LatLngExpression,
  ): void {
    this._topLeft = L.latLng(topLeft);
    this._topRight = L.latLng(topRight);
    this._bottomLeft = L.latLng(bottomLeft);
    this._reset();
  }
}

/**
 * Calculate three corner points for a rotated overlay
 * Given center, size (in pixels), rotation angle, and zoom level
 * Uses Leaflet's projection system for accurate positioning
 */
export function calculateRotatedCorners(
  center: L.LatLngExpression,
  widthPixels: number,
  heightPixels: number,
  rotationDeg: number,
  zoom: number,
): { topLeft: L.LatLng; topRight: L.LatLng; bottomLeft: L.LatLng } {
  const centerLatLng = L.latLng(center);
  const rotationRad = (rotationDeg * Math.PI) / 180;

  // Project center to pixel coordinates at the specified zoom level
  const centerPoint = L.CRS.EPSG3857.latLngToPoint(centerLatLng, zoom);

  const halfW = widthPixels / 2;
  const halfH = heightPixels / 2;

  // Calculate corners relative to center (before rotation) in pixel space
  const corners = [
    { dx: -halfW, dy: -halfH }, // top-left
    { dx: halfW, dy: -halfH }, // top-right
    { dx: -halfW, dy: halfH }, // bottom-left
  ];

  // Apply rotation around center in pixel space
  const rotatedCorners = corners.map(({ dx, dy }) => {
    const rotX = dx * Math.cos(rotationRad) - dy * Math.sin(rotationRad);
    const rotY = dx * Math.sin(rotationRad) + dy * Math.cos(rotationRad);

    // Convert back to lat/lng
    const point = L.point(centerPoint.x + rotX, centerPoint.y + rotY);
    return L.CRS.EPSG3857.pointToLatLng(point, zoom);
  });

  return {
    topLeft: rotatedCorners[0],
    topRight: rotatedCorners[1],
    bottomLeft: rotatedCorners[2],
  };
}

/**
 * Create a custom colored marker icon
 */
export function createColoredMarkerIcon(color: string): L.DivIcon {
  return L.divIcon({
    className: "custom-marker",
    html: `
      <div style="
        width: 24px;
        height: 24px;
        background-color: ${color};
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      "></div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
  });
}
