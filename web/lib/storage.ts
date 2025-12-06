// Storage utility functions for managing building data in IndexedDB using Dexie

import Dexie, { type EntityTable, type Table } from "dexie";
import type { Building } from "./data";

// Tile data types
export interface TileInfo {
  key: string;
  url: string;
  urlTemplate: string;
  x: number;
  y: number;
  z: number;
  createdAt: number;
}

export interface StoredTile extends TileInfo {
  blob: Blob;
}

// Define the database schema
class BuildingsDatabase extends Dexie {
  buildings!: EntityTable<Building, "id">;
  tiles!: Table<StoredTile, string>;

  constructor() {
    super("BuildingsDB");
    this.version(1).stores({
      buildings: "id, name, address", // Indexes: id (primary), name, address
    });
    this.version(2).stores({
      buildings: "id, name, address",
      tiles: "key, urlTemplate, z", // Indexes: key (primary), urlTemplate, z
    });
  }
}

// Create database instance
const db = new BuildingsDatabase();

/**
 * Save a building to IndexedDB
 */
export async function saveBuilding(building: Building): Promise<void> {
  console.log(`💾 Saving building to IndexedDB with id: ${building.id}`);
  console.log(
    `📦 Building data size: ${(JSON.stringify(building).length / 1024).toFixed(2)} KB`,
  );

  try {
    await db.buildings.put(building);
    console.log(`✅ Building "${building.name}" saved successfully!`);
  } catch (error) {
    console.error("Failed to save building to IndexedDB:", error);
    throw new Error("Nie udało się zapisać budynku");
  }
}

/**
 * Load a building from IndexedDB by ID
 */
export async function loadBuilding(id: string): Promise<Building | null> {
  try {
    const building = await db.buildings.get(id);
    return building || null;
  } catch (error) {
    console.error("Failed to load building from IndexedDB:", error);
    return null;
  }
}

/**
 * Load all buildings from IndexedDB
 */
export async function loadAllBuildings(): Promise<Building[]> {
  try {
    const buildings = await db.buildings.toArray();
    return buildings;
  } catch (error) {
    console.error("Failed to load buildings from IndexedDB:", error);
    return [];
  }
}

/**
 * Delete a building from IndexedDB
 */
export async function deleteBuilding(id: string): Promise<void> {
  try {
    await db.buildings.delete(id);
    console.log(`🗑️ Building ${id} deleted successfully`);
  } catch (error) {
    console.error("Failed to delete building from IndexedDB:", error);
    throw new Error("Nie udało się usunąć budynku");
  }
}

/**
 * Check if a building exists in IndexedDB
 */
export async function buildingExists(id: string): Promise<boolean> {
  try {
    const building = await db.buildings.get(id);
    return building !== undefined;
  } catch (error) {
    console.error("Failed to check building existence:", error);
    return false;
  }
}

/**
 * Clear all buildings from IndexedDB
 */
export async function clearAllBuildings(): Promise<void> {
  try {
    await db.buildings.clear();
    console.log("🗑️ All buildings cleared from IndexedDB");
  } catch (error) {
    console.error("Failed to clear buildings from IndexedDB:", error);
    throw new Error("Nie udało się wyczyścić bazy danych");
  }
}

// ============================================================================
// Tile Storage Functions
// ============================================================================

/**
 * Download a tile from the network
 */
export async function downloadTile(tileUrl: string): Promise<Blob> {
  const response = await fetch(tileUrl);
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.statusText}`);
  }
  return response.blob();
}

/**
 * Save a tile to IndexedDB
 */
export async function saveTile(
  tileInfo: TileInfo,
  blob: Blob,
): Promise<string> {
  try {
    await db.tiles.put({
      ...tileInfo,
      blob,
    });
    return tileInfo.key;
  } catch (error) {
    console.error("Failed to save tile to IndexedDB:", error);
    throw error;
  }
}

/**
 * Get a tile blob by key
 */
export async function getTileBlob(key: string): Promise<Blob | undefined> {
  try {
    const tile = await db.tiles.get(key);
    return tile?.blob;
  } catch (error) {
    console.error("Failed to get tile from IndexedDB:", error);
    return undefined;
  }
}

/**
 * Check if a tile exists in IndexedDB
 */
export async function hasTile(key: string): Promise<boolean> {
  try {
    const tile = await db.tiles.get(key);
    return tile !== undefined;
  } catch (error) {
    console.error("Failed to check tile existence:", error);
    return false;
  }
}

/**
 * Get tile image source (blob URL if cached, otherwise network URL)
 */
export async function getTileImageSource(
  key: string,
  url: string,
): Promise<string> {
  const shouldUseUrl = !(await hasTile(key));
  if (shouldUseUrl) {
    return url;
  }
  const blob = await getTileBlob(key);
  if (!blob) {
    return url;
  }
  return URL.createObjectURL(blob);
}

/**
 * Get storage length (number of tiles)
 */
export async function getTileCount(): Promise<number> {
  try {
    return await db.tiles.count();
  } catch (error) {
    console.error("Failed to get tile count:", error);
    return 0;
  }
}

/**
 * Clear all tiles from IndexedDB
 */
export async function clearAllTiles(): Promise<void> {
  try {
    await db.tiles.clear();
    console.log("🗑️ All tiles cleared from IndexedDB");
  } catch (error) {
    console.error("Failed to clear tiles from IndexedDB:", error);
    throw new Error("Nie udało się wyczyścić kafelków mapy");
  }
}
