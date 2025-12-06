// Type definitions for building data

export interface FloorObject {
  id: string;
  name: string;
  coordinates: [number, number]; // [lat, lng]
  color: string;
}

export interface Floor {
  level: number;
  planUrl: string; // base64 encoded image data URL (e.g., "data:image/png;base64,...")
  rotation: number; // degrees
  scale: number;
  width?: number; // original image width
  height?: number; // original image height
  objects: FloorObject[];
}

export interface Building {
  id: string;
  name: string;
  description?: string;
  address: string;
  coordinates: [number, number]; // [lat, lng]
  floors: Floor[];
}

import { supabase } from "./supabase";

// Import storage functions
import {
  loadAllBuildings,
  loadBuilding,
  deleteBuilding as removeBuilding,
} from "./storage";

// Helper function to get building by ID
export async function getBuildingById(
  id: string,
): Promise<Building | undefined> {
  const building = await loadBuilding(id);
  return building || undefined;
}

// Helper function to load all buildings
export async function refreshBuildings(): Promise<Building[]> {
  const buildings = await loadAllBuildings();
  return buildings;
}

// Helper function to save building to Supabase
export async function saveBuildingToSupabase(
  building: Building,
  userId: string,
): Promise<void> {
  const { error } = await supabase.from("buildings").upsert({
    id: building.id,
    name: building.name,
    description: building.description || null,
    address: building.address,
    coordinates: building.coordinates,
    floors: building.floors,
    author_id: userId,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    console.error("Error saving building to Supabase:", error);
    throw new Error(`Błąd zapisu do bazy danych: ${error.message}`);
  }
}

// Helper function to delete a building
export async function deleteBuilding(id: string): Promise<void> {
  await removeBuilding(id);
  
  // Also try to delete from Supabase
  const { error } = await supabase.from("buildings").delete().eq("id", id);
  if (error) {
    console.error("Error deleting building from Supabase:", error);
    // We don't throw here to not block local deletion success, or maybe we should?
    // For now just log.
  }
}
