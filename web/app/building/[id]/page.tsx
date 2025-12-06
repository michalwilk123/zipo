"use client";

import { use, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  Building,
  MapPin,
  Info,
  X,
  Layers,
  Edit,
} from "lucide-react";

import { refreshBuildings, getBuildingById } from "@/lib/data";
import type { Building as BuildingType, Floor } from "@/lib/data";

// Dynamic import for Map component (no SSR for Leaflet)
const Map = dynamic(() => import("@/components/Map"), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center bg-slate-100">
      <div className="text-slate-500">Ładowanie mapy...</div>
    </div>
  ),
});

interface InfoPanelProps {
  building: BuildingType;
  showInfo: boolean;
  onClose: () => void;
  selectedLevel: number;
  selectedFloor: Floor | undefined;
  onLevelChange: (level: number) => void;
}

function InfoPanel({
  building,
  showInfo,
  onClose,
  selectedLevel,
  selectedFloor,
  onLevelChange,
}: InfoPanelProps) {
  if (!showInfo) return null;

  return (
    <div className="absolute top-14 right-0 bottom-0 w-full max-w-sm z-[1000]">
      <div className="h-full bg-white border-l border-slate-200 shadow-xl overflow-y-auto">
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-900">
              Informacje o budynku
            </h2>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          <div className="space-y-4">
            {/* Building info */}
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Building className="w-5 h-5 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    {building.name}
                  </div>
                  {building.description && (
                    <div className="text-sm text-slate-500 mt-1">
                      {building.description}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-slate-400 mt-0.5" />
                <div>
                  <div className="text-sm text-slate-600">
                    {building.address}
                  </div>
                  <div className="text-xs text-slate-400 font-mono mt-1">
                    {building.coordinates[0].toFixed(6)},{" "}
                    {building.coordinates[1].toFixed(6)}
                  </div>
                </div>
              </div>
            </div>

            {/* Divider */}
            <div className="border-t border-slate-100" />

            {/* Level selector */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Layers className="w-4 h-4 text-slate-400" />
                <h3 className="text-sm font-medium text-slate-900">Poziom</h3>
              </div>
              <select
                value={selectedLevel}
                onChange={(e) => onLevelChange(Number(e.target.value))}
                className="w-full p-2 border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:border-blue-500"
              >
                {building.floors
                  .slice()
                  .sort((a, b) => b.level - a.level)
                  .map((floor) => (
                    <option key={floor.level} value={floor.level}>
                      {floor.level === 0 ? "Parter" : `Piętro ${floor.level}`}
                    </option>
                  ))}
              </select>
            </div>

            {/* Divider */}
            <div className="border-t border-slate-100" />

            {/* Floor info */}
            <div>
              <h3 className="text-sm font-medium text-slate-900 mb-3">
                Obiekty na poziomie
              </h3>
              {selectedFloor ? (
                <div className="space-y-2">
                  {selectedFloor.objects.map((obj) => (
                    <div
                      key={obj.id}
                      className="flex items-center gap-3 p-2 bg-slate-50 border border-slate-100"
                    >
                      <div
                        className="w-6 h-6 rounded-full flex-shrink-0"
                        style={{ backgroundColor: obj.color }}
                      />
                      <div>
                        <div className="text-sm font-medium text-slate-700">
                          {obj.name}
                        </div>
                        <div className="text-xs text-slate-400 font-mono">
                          {obj.coordinates[0].toFixed(6)},{" "}
                          {obj.coordinates[1].toFixed(6)}
                        </div>
                      </div>
                    </div>
                  ))}
                  {selectedFloor.objects.length === 0 && (
                    <div className="text-sm text-slate-500">
                      Brak obiektów na tym piętrze
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-sm text-slate-500">
                  Wybierz piętro aby zobaczyć obiekty
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface BuildingPageProps {
  params: Promise<{ id: string }>;
}

export default function BuildingPage({ params }: BuildingPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { id } = use(params);
  const [building, setBuilding] = useState<BuildingType | undefined>();

  const levelParam = searchParams.get("level");
  const selectedLevel = levelParam !== null ? Number(levelParam) : 0;

  const infoParam = searchParams.get("info");
  const showInfo = infoParam === "true";

  useEffect(() => {
    // Load building from IndexedDB
    const loadBuilding = async () => {
      const loadedBuilding = await getBuildingById(id);
      setBuilding(loadedBuilding);

      if (!loadedBuilding) {
        router.push("/");
      }
    };
    loadBuilding();
  }, [id, router]);

  if (!building) {
    return null;
  }

  const selectedFloor = building.floors.find((f) => f.level === selectedLevel);

  const handleLevelChange = (level: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("level", String(level));
    router.push(`/building/${id}?${params.toString()}`);
  };

  const handleToggleInfo = () => {
    const params = new URLSearchParams(searchParams.toString());
    if (showInfo) {
      params.delete("info");
    } else {
      params.set("info", "true");
    }
    router.push(`/building/${id}?${params.toString()}`);
  };

  return (
    <div className="h-screen w-screen relative overflow-hidden bg-slate-100">
      {/* Map */}
      <div className="absolute inset-0">
        <Map center={building.coordinates} floor={selectedFloor} />
      </div>

      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 z-[1000]">
        <div className="bg-white/95 backdrop-blur border-b border-slate-200 px-3 py-2 flex items-center gap-3">
          <Link
            href="/"
            className="w-9 h-9 flex items-center justify-center bg-slate-100 hover:bg-slate-200 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </Link>
          <div className="flex-1 min-w-0">
            <h1 className="font-semibold text-slate-900 text-sm truncate">
              {building.name}
            </h1>
            <p className="text-xs text-slate-500 truncate">
              {building.address}
            </p>
          </div>
          <Link
            href={`/editor?id=${building.id}`}
            className="w-9 h-9 flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
            title="Edytuj budynek"
          >
            <Edit className="w-5 h-5" />
          </Link>
          <button
            onClick={handleToggleInfo}
            className={`w-9 h-9 flex items-center justify-center transition-colors ${
              showInfo
                ? "bg-blue-600 text-white"
                : "bg-slate-100 hover:bg-slate-200 text-slate-600"
            }`}
          >
            <Info className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Info panel (slide out) */}
      <InfoPanel
        building={building}
        showInfo={showInfo}
        onClose={handleToggleInfo}
        selectedLevel={selectedLevel}
        selectedFloor={selectedFloor}
        onLevelChange={handleLevelChange}
      />
    </div>
  );
}
