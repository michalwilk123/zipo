"use client";

import { useState, useCallback, useRef, useEffect, Suspense } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Save, AlertCircle } from "lucide-react";
import L from "leaflet";

import type { Building as BuildingType, Floor, FloorObject } from "@/lib/data";
import { saveBuildingToSupabase, getBuildingById } from "@/lib/data";
import { saveBuilding, saveTile, downloadTile, hasTile } from "@/lib/storage";
import { getTileUrls } from "@/lib/tile-utils";
import { useAuth } from "@/hooks/useAuth";
import { PositionPlanOverlay } from "./_PositionPlanOverlay";
import { IdleModePanel } from "./_IdleModePanel";
import { CenterMarker } from "@/components/editor/CenterMarker";
import { PositioningControls } from "@/components/editor/CenteredAnchor";

// Dynamic import for Map component (no SSR for Leaflet)
const Map = dynamic(() => import("@/components/Map"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center bg-slate-100">
      <div className="text-slate-500">Ładowanie mapy...</div>
    </div>
  ),
});

// Generate unique IDs
const generateId = () => Math.random().toString(36).substring(2, 11);

// Default building coordinates (Leszno city center)
const DEFAULT_CENTER: [number, number] = [51.8474003, 16.5760809];

type EditorMode = "idle" | "position-plan" | "position-object";

function EditorContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, role, loading: authLoading } = useAuth();

  // Building state
  const [building, setBuilding] = useState<BuildingType>({
    id: generateId(),
    name: "",
    description: "",
    address: "",
    coordinates: DEFAULT_CENTER,
    floors: [],
  });

  // Load existing building if id is provided
  useEffect(() => {
    const id = searchParams.get("id");
    if (id && !authLoading) {
      const loadBuilding = async () => {
        const existingBuilding = await getBuildingById(id);
        if (existingBuilding) {
          setBuilding(existingBuilding);
          setCurrentMapCenter(existingBuilding.coordinates);
        }
      };
      loadBuilding();
    }
  }, [searchParams, authLoading]);

  // UI state
  const [currentFloorIndex, setCurrentFloorIndex] = useState<number>(-1);
  const [editorMode, setEditorMode] = useState<EditorMode>("idle");
  const [pendingPlanImage, setPendingPlanImage] = useState<string | null>(null);
  const [newObjectColor, setNewObjectColor] = useState("#FF0000");
  const [newObjectName, setNewObjectName] = useState("");
  const [showPanel, setShowPanel] = useState(true);
  const [isLoadingLocation, setIsLoadingLocation] = useState(true);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "success" | "error"
  >("idle");
  const [currentMapCenter, setCurrentMapCenter] =
    useState<[number, number]>(DEFAULT_CENTER);
  const [tileProgress, setTileProgress] = useState<{
    current: number;
    total: number;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  // Check role
  useEffect(() => {
    if (!authLoading) {
      // If user is not editor (or admin, if we had one), they shouldn't be here
      if (role !== "editor") {
        router.push("/");
      }
    }
  }, [authLoading, role, user, router]);

  // Get user's current location on mount
  useEffect(() => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setIsLoadingLocation(false);
      return;
    }

    const timeoutId = setTimeout(() => {
      setIsLoadingLocation(false);
    }, 1000);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        clearTimeout(timeoutId);
        const userLocation: [number, number] = [
          position.coords.latitude,
          position.coords.longitude,
        ];
        setBuilding((prev) => ({
          ...prev,
          coordinates: userLocation,
        }));
        setIsLoadingLocation(false);
      },
      (error) => {
        clearTimeout(timeoutId);
        console.log(
          "Geolocation error, using default location:",
          error.message,
        );
        setIsLoadingLocation(false);
      },
      {
        enableHighAccuracy: false,
        timeout: 1000,
        maximumAge: 300000,
      },
    );

    return () => clearTimeout(timeoutId);
  }, []);

  // Get current floor
  const currentFloor =
    currentFloorIndex >= 0 ? building.floors[currentFloorIndex] : null;

  // Update building field
  const updateBuilding = useCallback((updates: Partial<BuildingType>) => {
    setBuilding((prev) => ({ ...prev, ...updates }));
  }, []);

  // Add new floor
  const addFloor = useCallback(() => {
    const nextLevel =
      building.floors.length > 0
        ? Math.max(...building.floors.map((f) => f.level)) + 1
        : 0;

    const newFloor: Floor = {
      level: nextLevel,
      planUrl: "",
      rotation: 0,
      scale: 1,
      objects: [],
    };

    setBuilding((prev) => ({
      ...prev,
      floors: [...prev.floors, newFloor],
    }));
    setCurrentFloorIndex(building.floors.length);
  }, [building.floors]);

  // Remove floor
  const removeFloor = useCallback(
    (index: number) => {
      setBuilding((prev) => ({
        ...prev,
        floors: prev.floors.filter((_, i) => i !== index),
      }));
      if (currentFloorIndex >= index) {
        setCurrentFloorIndex((prev) => Math.max(-1, prev - 1));
      }
    },
    [currentFloorIndex],
  );

  // Update floor
  const updateFloor = useCallback((index: number, updates: Partial<Floor>) => {
    setBuilding((prev) => ({
      ...prev,
      floors: prev.floors.map((f, i) =>
        i === index ? { ...f, ...updates } : f,
      ),
    }));
  }, []);

  // Handle plan image upload
  const handlePlanUpload = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file || currentFloorIndex < 0) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        setPendingPlanImage(dataUrl);
        setEditorMode("position-plan");
        setShowPanel(false);
      };
      reader.readAsDataURL(file);

      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [currentFloorIndex],
  );

  // Confirm plan position
  const confirmPlanPosition = useCallback(
    (data: { rotation: number; scale: number; width?: number; height?: number }) => {
      if (currentFloorIndex < 0 || !pendingPlanImage) return;

      console.log(
        "💾 [DEBUG] Saving floor plan with center:",
        currentMapCenter,
      );

      updateFloor(currentFloorIndex, {
        planUrl: pendingPlanImage,
        rotation: data.rotation,
        scale: data.scale,
        width: data.width,
        height: data.height,
      });

      // Update building coordinates to map center
      updateBuilding({ coordinates: currentMapCenter });

      setPendingPlanImage(null);
      setEditorMode("idle");
      setShowPanel(true);
    },
    [
      currentFloorIndex,
      pendingPlanImage,
      currentMapCenter,
      updateFloor,
      updateBuilding,
    ],
  );

  // Start adding new object
  const startAddObject = useCallback(() => {
    if (currentFloorIndex < 0) return;

    setEditorMode("position-object");
    setShowPanel(false);
  }, [currentFloorIndex]);

  // Confirm object position
  const confirmObjectPosition = useCallback(() => {
    if (currentFloorIndex < 0) return;

    console.log("💾 [DEBUG] Saving object with center:", currentMapCenter);

    const newObject: FloorObject = {
      id: generateId(),
      name: newObjectName || "Nowy obiekt",
      coordinates: currentMapCenter,
      color: newObjectColor,
    };

    setBuilding((prev) => ({
      ...prev,
      floors: prev.floors.map((f, i) =>
        i === currentFloorIndex
          ? { ...f, objects: [...f.objects, newObject] }
          : f,
      ),
    }));

    setNewObjectName("");
    setEditorMode("idle");
    setShowPanel(true);
  }, [currentFloorIndex, currentMapCenter, newObjectName, newObjectColor]);

  // Remove object
  const removeObject = useCallback(
    (floorIndex: number, objectIndex: number) => {
      setBuilding((prev) => ({
        ...prev,
        floors: prev.floors.map((f, i) =>
          i === floorIndex
            ? { ...f, objects: f.objects.filter((_, oi) => oi !== objectIndex) }
            : f,
        ),
      }));
    },
    [],
  );

  // Save building data to IndexedDB and Supabase
  const handleSaveBuilding = useCallback(async () => {
    if (!user || role !== "editor") {
      alert("Brak uprawnień do zapisywania.");
      return;
    }

    console.log("💾 Saving building:", building.id, building.name);
    setSaveStatus("saving");
    setTileProgress(null);

    try {
      // 1. Save to local IndexedDB (offline support)
      await saveBuilding(building);
      console.log("✅ Building saved successfully to IndexedDB");

      // 2. Save to Supabase
      await saveBuildingToSupabase(building, user.id);
      console.log("✅ Building saved successfully to Supabase");

      // 3. Download map tiles for offline use
      if (mapRef.current) {
        console.log("🗺️ Downloading map tiles for offline use...");

        const map = mapRef.current;
        const bounds = map.getBounds();
        const urlTemplate =
          "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
        const zoomLevels = [16, 17, 18, 19]; // Comfortable viewing range

        // Calculate all tiles needed
        const allTiles = [];
        for (const zoom of zoomLevels) {
          const tilesForZoom = getTileUrls(urlTemplate, bounds, zoom, 256, [
            "a",
            "b",
            "c",
          ]);
          allTiles.push(...tilesForZoom);
        }

        console.log(`📦 Total tiles to cache: ${allTiles.length}`);

        // Filter out already cached tiles
        const tilesToDownload = [];
        for (const tile of allTiles) {
          if (!(await hasTile(tile.key))) {
            tilesToDownload.push(tile);
          }
        }

        console.log(`⬇️ New tiles to download: ${tilesToDownload.length}`);

        if (tilesToDownload.length > 0) {
          setTileProgress({ current: 0, total: tilesToDownload.length });

          // Download tiles in parallel (batches of 10)
          const batchSize = 10;
          let downloaded = 0;

          for (let i = 0; i < tilesToDownload.length; i += batchSize) {
            const batch = tilesToDownload.slice(i, i + batchSize);

            await Promise.all(
              batch.map(async (tile) => {
                try {
                  const blob = await downloadTile(tile.url);
                  await saveTile(tile, blob);
                  downloaded++;
                  setTileProgress({
                    current: downloaded,
                    total: tilesToDownload.length,
                  });
                } catch (error) {
                  console.error(`Failed to download tile ${tile.key}:`, error);
                  // Continue with other tiles even if one fails
                }
              }),
            );
          }

          console.log(`✅ Downloaded ${downloaded} tiles`);
        }
      }

      setSaveStatus("success");
      setTileProgress(null);

      // Reset status after 3 seconds
      setTimeout(() => {
        setSaveStatus("idle");
      }, 3000);
    } catch (error) {
      setSaveStatus("error");
      setTileProgress(null);
      console.error("❌ Save error:", error);

      // Reset status after 3 seconds
      setTimeout(() => {
        setSaveStatus("idle");
      }, 3000);
    }
  }, [building, user, role]);

  // Handle map ready to track center changes
  const onMapReady = useCallback((map: L.Map) => {
    // Store map reference
    mapRef.current = map;
    // Initialize center
    const center = map.getCenter();
    setCurrentMapCenter([center.lat, center.lng]);
  }, []);

  // Render loading or access denied states
  if (authLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-100">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
          <div className="text-slate-500">Sprawdzanie uprawnień...</div>
        </div>
      </div>
    );
  }

  // Block access for non-editors
  if (role !== "editor") {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-100 p-4">
        <div className="bg-white p-8 rounded-lg shadow-lg max-w-md text-center">
          <div className="mx-auto w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-4">
            <AlertCircle className="w-6 h-6 text-red-600" />
          </div>
          <h2 className="text-xl font-semibold text-slate-900 mb-2">
            Brak dostępu
          </h2>
          <p className="text-slate-600 mb-6">
            Nie masz uprawnień do tworzenia i edycji budynków. Ta sekcja jest dostępna tylko dla użytkowników z rolą edytora.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium"
          >
            Wróć na stronę główną
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen relative overflow-hidden bg-slate-100 flex flex-col">
      {/* Top bar */}
      <header className="bg-white border-b border-slate-200 px-3 py-2.5 flex items-center gap-3 z-[1000]">
        <Link
          href="/"
          className="w-8 h-8 flex items-center justify-center bg-slate-100 hover:bg-slate-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-slate-600" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="font-semibold text-slate-900 text-sm truncate">
            {building.name || "Nowy budynek"}
          </h1>
          <p className="text-xs text-slate-500 truncate">
            {building.address || "Edytor planu ewakuacji"}
          </p>
        </div>
        <button
          onClick={handleSaveBuilding}
          disabled={!building.name || saveStatus === "saving"}
          title={
            !building.name
              ? "Wprowadź nazwę budynku aby zapisać"
              : "Zapisz budynek do pamięci lokalnej i chmury"
          }
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-xs font-medium text-white transition-colors"
        >
          <Save className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">
            {saveStatus === "saving"
              ? "Zapisywanie..."
              : saveStatus === "success"
                ? "Zapisano!"
                : "Zapisz"}
          </span>
        </button>
      </header>

      {/* Map area */}
      <main className="flex-1 relative">
        {isLoadingLocation ? (
          <div className="h-full w-full flex items-center justify-center bg-slate-100">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
              <div className="text-slate-500 text-sm">
                Pobieranie lokalizacji...
              </div>
            </div>
          </div>
        ) : (
          <Map
            center={building.coordinates}
            floor={currentFloor}
            onMapReady={onMapReady}
          >
            {/* Show center marker when positioning */}
            {(editorMode === "position-plan" ||
              editorMode === "position-object") && (
              <CenterMarker onNewPosition={setCurrentMapCenter} />
            )}
          </Map>
        )}

        {/* Position plan mode overlay */}
        {editorMode === "position-plan" && pendingPlanImage && (
          <PositionPlanOverlay
            imageUrl={pendingPlanImage}
            initialRotation={currentFloor?.rotation ?? 0}
            initialScale={currentFloor?.scale ?? 1}
            onConfirm={confirmPlanPosition}
            onCancel={() => {
              setPendingPlanImage(null);
              setEditorMode("idle");
              setShowPanel(true);
            }}
          />
        )}

        {/* Position object mode overlay */}
        {editorMode === "position-object" && (
          <PositioningControls
            instruction="Przesuń mapę aby ustawić pozycję znacznika."
            onConfirm={confirmObjectPosition}
            onCancel={() => {
              setEditorMode("idle");
              setShowPanel(true);
            }}
          />
        )}

        {/* Save status notification */}
        {saveStatus === "success" && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[900] pointer-events-none animate-fadeIn">
            <div className="bg-green-50 border border-green-200 text-green-900 px-4 py-2 text-sm font-medium shadow-lg">
              ✓ Budynek zapisany pomyślnie
            </div>
          </div>
        )}
        {saveStatus === "error" && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[900] pointer-events-none animate-fadeIn">
            <div className="bg-red-50 border border-red-200 text-red-900 px-4 py-2 text-sm font-medium shadow-lg">
              ✗ Błąd podczas zapisywania
            </div>
          </div>
        )}
        {/* Tile download progress */}
        {tileProgress && (
          <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[900] pointer-events-none animate-fadeIn">
            <div className="bg-blue-50 border border-blue-200 text-blue-900 px-4 py-3 text-sm font-medium shadow-lg min-w-[280px]">
              <div className="flex items-center gap-2 mb-1">
                <div className="inline-block animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600"></div>
                <span>Pobieranie map offline...</span>
              </div>
              <div className="w-full bg-blue-200 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-blue-600 h-1.5 transition-all duration-300"
                  style={{
                    width: `${(tileProgress.current / tileProgress.total) * 100}%`,
                  }}
                />
              </div>
              <div className="text-xs mt-1 text-blue-700">
                {tileProgress.current} / {tileProgress.total} kafelków
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Idle mode panel */}
      {editorMode === "idle" && (
        <IdleModePanel
          showPanel={showPanel}
          building={building}
          currentFloor={currentFloor}
          currentFloorIndex={currentFloorIndex}
          fileInputRef={fileInputRef}
          newObjectName={newObjectName}
          newObjectColor={newObjectColor}
          onTogglePanel={() => setShowPanel(!showPanel)}
          onUpdateBuilding={updateBuilding}
          onAddFloor={addFloor}
          onRemoveFloor={removeFloor}
          onUpdateFloor={updateFloor}
          onSelectFloor={setCurrentFloorIndex}
          onPlanUploadClick={() => fileInputRef.current?.click()}
          onPlanUpload={handlePlanUpload}
          onNewObjectNameChange={setNewObjectName}
          onNewObjectColorChange={setNewObjectColor}
          onStartAddObject={startAddObject}
          onRemoveObject={removeObject}
        />
      )}
    </div>
  );
}

export default function EditorPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen w-screen flex items-center justify-center bg-slate-100">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
            <div className="text-slate-500">Ładowanie edytora...</div>
          </div>
        </div>
      }
    >
      <EditorContent />
    </Suspense>
  );
}
