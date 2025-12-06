import { useState, useEffect, useCallback } from "react";
import { refreshBuildings, deleteBuilding } from "@/lib/data";
import { saveBuilding } from "@/lib/storage";
import type { Building, Floor } from "@/lib/data";
import { supabase, type SupabaseBuilding } from "@/lib/supabase";

export function useBuildings() {
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadBuildings = useCallback(async () => {
    const loadedBuildings = await refreshBuildings();
    setBuildings(loadedBuildings);
    return loadedBuildings;
  }, []);

  useEffect(() => {
    loadBuildings();
  }, [loadBuildings]);

  const handleDeleteBuilding = useCallback(
    async (id: string) => {
      try {
        await deleteBuilding(id);
        await loadBuildings();
      } catch (error) {
        console.error("Failed to delete building:", error);
        throw new Error("Nie udało się usunąć budynku");
      }
    },
    [loadBuildings],
  );

  const handleLoadDatabase = useCallback(async () => {
    setIsLoading(true);
    try {
      // Fetch buildings from Supabase
      const { data, error } = await supabase
        .from("buildings")
        .select("*")
        .order("updated_at", { ascending: false });

      if (error) {
        throw new Error(`Błąd pobierania danych: ${error.message}`);
      }

      if (!data || data.length === 0) {
        console.log("No buildings found in Supabase");
        await loadBuildings();
        return;
      }

      // Transform Supabase format to Building format and save to IndexedDB
      let savedCount = 0;
      for (const supabaseBuilding of data as SupabaseBuilding[]) {
        try {
          const building: Building = {
            id: supabaseBuilding.id,
            name: supabaseBuilding.name,
            description: supabaseBuilding.description || undefined,
            address: supabaseBuilding.address,
            coordinates: [
              supabaseBuilding.coordinates[0],
              supabaseBuilding.coordinates[1],
            ] as [number, number],
            floors: (supabaseBuilding.floors as Floor[]) || [],
          };

          // Save to IndexedDB (will override if duplicate)
          await saveBuilding(building);
          savedCount++;
        } catch (buildingError) {
          console.error(
            `Failed to save building ${supabaseBuilding.id}:`,
            buildingError,
          );
        }
      }

      console.log(`✅ Successfully saved ${savedCount} buildings to IndexedDB`);

      // Reload buildings from IndexedDB
      await loadBuildings();
    } catch (error) {
      console.error("Failed to load database:", error);
      throw new Error("Nie udało się załadować bazy danych");
    } finally {
      setIsLoading(false);
    }
  }, [loadBuildings]);

  return {
    buildings,
    isLoading,
    loadBuildings,
    handleDeleteBuilding,
    handleLoadDatabase,
  };
}
