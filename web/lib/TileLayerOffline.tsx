"use client";

import { useEffect } from "react";
import L from "leaflet";
import { useMap } from "react-leaflet";
import { getTileUrl } from "./tile-utils";
import { getTileImageSource } from "./storage";

interface TileLayerOfflineProps {
  url: string;
  attribution?: string;
  maxZoom?: number;
  maxNativeZoom?: number;
  subdomains?: string | string[];
}

/**
 * Offline-capable TileLayer component for React-Leaflet
 * Checks IndexedDB cache before fetching from network
 */
export function TileLayerOffline({
  url,
  attribution,
  maxZoom = 22,
  maxNativeZoom = 19,
  subdomains = "abc",
}: TileLayerOfflineProps) {
  const map = useMap();

  useEffect(() => {
    // Create custom tile layer that checks cache
    const TileLayerWithCache = L.TileLayer.extend({
      createTile: function (coords: L.Coords, done: L.DoneCallback) {
        const tile = document.createElement("img");

        L.DomEvent.on(
          tile,
          "load",
          L.Util.bind(this._tileOnLoad, this, done, tile),
        );
        L.DomEvent.on(
          tile,
          "error",
          L.Util.bind(this._tileOnError, this, done, tile),
        );

        if (this.options.crossOrigin || this.options.crossOrigin === "") {
          tile.crossOrigin =
            this.options.crossOrigin === true ? "" : this.options.crossOrigin;
        }

        tile.alt = "";
        tile.setAttribute("role", "presentation");

        // Get storage key
        const storageKey = getTileUrl(url, {
          ...coords,
          s: Array.isArray(subdomains) ? subdomains[0] : subdomains[0],
        });

        // Get tile URL (with subdomain rotation)
        const tileUrl = this.getTileUrl(coords);

        // Load from cache or network
        getTileImageSource(storageKey, tileUrl)
          .then((src) => {
            tile.src = src;
          })
          .catch(() => {
            tile.src = tileUrl;
          });

        return tile;
      },
    });

    // @ts-ignore - Extended TileLayer constructor
    const tileLayer = new TileLayerWithCache(url, {
      attribution,
      maxZoom,
      maxNativeZoom,
      subdomains: Array.isArray(subdomains) ? subdomains : subdomains.split(""),
    });

    tileLayer.addTo(map);

    return () => {
      map.removeLayer(tileLayer);
    };
  }, [map, url, attribution, maxZoom, maxNativeZoom, subdomains]);

  return null;
}
