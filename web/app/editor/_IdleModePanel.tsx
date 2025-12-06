"use client";

import { RefObject } from "react";
import {
  Building,
  MapPin,
  Layers,
  Upload,
  Plus,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import type { Building as BuildingType, Floor } from "@/lib/data";

const COLOR_PALETTE = [
  "#FF0000", // Red
  "#FF8C00", // Orange
  "#FFFF00", // Yellow
  "#00FF00", // Green
  "#0080FF", // Blue
  "#8B00FF", // Purple
  "#FF1493", // Pink
];

interface IdleModePanelProps {
  showPanel: boolean;
  building: BuildingType;
  currentFloor: Floor | null;
  currentFloorIndex: number;
  fileInputRef: RefObject<HTMLInputElement | null>;
  newObjectName: string;
  newObjectColor: string;
  onTogglePanel: () => void;
  onUpdateBuilding: (updates: Partial<BuildingType>) => void;
  onAddFloor: () => void;
  onRemoveFloor: (index: number) => void;
  onUpdateFloor: (index: number, updates: Partial<Floor>) => void;
  onSelectFloor: (index: number) => void;
  onPlanUploadClick: () => void;
  onPlanUpload: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onNewObjectNameChange: (name: string) => void;
  onNewObjectColorChange: (color: string) => void;
  onStartAddObject: () => void;
  onRemoveObject: (floorIndex: number, objectIndex: number) => void;
}

export function IdleModePanel({
  showPanel,
  building,
  currentFloor,
  currentFloorIndex,
  fileInputRef,
  newObjectName,
  newObjectColor,
  onTogglePanel,
  onUpdateBuilding,
  onAddFloor,
  onRemoveFloor,
  onUpdateFloor,
  onSelectFloor,
  onPlanUploadClick,
  onPlanUpload,
  onNewObjectNameChange,
  onNewObjectColorChange,
  onStartAddObject,
  onRemoveObject,
}: IdleModePanelProps) {
  if (!showPanel) {
    return (
      <button
        onClick={onTogglePanel}
        className="absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 py-2 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors z-[1000]"
      >
        <ChevronUp className="w-4 h-4" />
      </button>
    );
  }

  return (
    <div className="bg-white border-t border-slate-200 z-[1000]">
      {/* Panel toggle button */}
      <button
        onClick={onTogglePanel}
        className="w-full py-1 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-colors border-b border-slate-100"
      >
        <ChevronDown className="w-4 h-4" />
      </button>

      <div className="max-h-[50vh] overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 py-3">
          {/* Building Info */}
          <section className="mb-4">
            <div className="flex items-center gap-2 mb-2">
              <Building className="w-4 h-4 text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-900">
                Informacje o budynku
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Nazwa
                </label>
                <input
                  type="text"
                  value={building.name}
                  onChange={(e) => onUpdateBuilding({ name: e.target.value })}
                  placeholder="np. Szkoła podstawowa nr 1"
                  className="w-full px-2 py-1.5 bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">
                  Adres
                </label>
                <input
                  type="text"
                  value={building.address}
                  onChange={(e) =>
                    onUpdateBuilding({ address: e.target.value })
                  }
                  placeholder="np. ul. Szkolna 1"
                  className="w-full px-2 py-1.5 bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </section>

          {/* Floors */}
          <section className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-slate-400" />
                <h2 className="text-sm font-semibold text-slate-900">Piętra</h2>
              </div>
              <button
                onClick={onAddFloor}
                className="flex items-center gap-1 px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
              >
                <Plus className="w-3 h-3" />
                Dodaj piętro
              </button>
            </div>

            {building.floors.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-3 border border-dashed border-slate-200">
                Brak pięter. Dodaj pierwsze piętro.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {building.floors
                  .slice()
                  .sort((a, b) => b.level - a.level)
                  .map((floor) => {
                    const actualIndex = building.floors.findIndex(
                      (f) => f.level === floor.level,
                    );
                    return (
                      <div
                        key={floor.level}
                        onClick={() => onSelectFloor(actualIndex)}
                        className={`group p-2 border cursor-pointer transition-all ${
                          currentFloorIndex === actualIndex
                            ? "bg-blue-50 border-blue-500"
                            : "bg-white border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-start justify-between mb-1">
                          <div className="font-medium text-sm text-slate-900">
                            {floor.level === 0
                              ? "Parter"
                              : `Piętro ${floor.level}`}
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveFloor(actualIndex);
                            }}
                            className="p-0.5 text-slate-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-xs text-slate-500">
                          {floor.planUrl ? "✓ Plan" : "Brak planu"} ·{" "}
                          {floor.objects.length} obiektów
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </section>

          {/* Active Floor Details */}
          {currentFloor && (
            <section className="border-t border-slate-200 pt-4">
              <div className="flex items-center gap-2 mb-3">
                <MapPin className="w-4 h-4 text-slate-400" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Edycja:{" "}
                  {currentFloor.level === 0
                    ? "Parter"
                    : `Piętro ${currentFloor.level}`}
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Plan Upload */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-2">
                    Plan ewakuacyjny
                  </label>
                  {currentFloor.planUrl ? (
                    <div className="flex gap-2">
                      <button
                        onClick={onPlanUploadClick}
                        className="flex-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm transition-colors"
                      >
                        Zmień plan
                      </button>
                      <button
                        onClick={() =>
                          onUpdateFloor(currentFloorIndex, { planUrl: "" })
                        }
                        className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 text-sm transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={onPlanUploadClick}
                      className="w-full py-3 border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50 flex flex-col items-center gap-1.5 text-slate-400 hover:text-blue-500 transition-all"
                    >
                      <Upload className="w-5 h-5" />
                      <span className="text-xs font-medium">
                        Wgraj obraz planu
                      </span>
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={onPlanUpload}
                    className="hidden"
                  />
                </div>

                {/* Objects List */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-medium text-slate-600">
                      Obiekty
                    </label>
                  </div>

                  {/* New Object Input */}
                  <div className="mb-3 p-3 bg-slate-50 border border-slate-200 space-y-2">
                    <label className="block text-xs font-medium text-slate-700">
                      Nazwa obiektu
                    </label>
                    <input
                      type="text"
                      value={newObjectName}
                      onChange={(e) => onNewObjectNameChange(e.target.value)}
                      placeholder="np. Gaśnica"
                      className="w-full px-2 py-1.5 bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                    />
                    <label className="block text-xs font-medium text-slate-700">
                      Kolor znacznika
                    </label>
                    <div className="flex gap-1.5">
                      {COLOR_PALETTE.map((color) => (
                        <button
                          key={color}
                          onClick={() => onNewObjectColorChange(color)}
                          className={`w-6 h-6 border-2 transition-all ${
                            newObjectColor === color
                              ? "border-slate-900 scale-110"
                              : "border-slate-300 hover:scale-105"
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <button
                      onClick={onStartAddObject}
                      className="w-full mt-2 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
                    >
                      Ustaw pozycję obiektu
                    </button>
                  </div>

                  {currentFloor.objects.length === 0 ? (
                    <div className="py-3 border border-dashed border-slate-200 text-center">
                      <p className="text-xs text-slate-400">Brak obiektów</p>
                    </div>
                  ) : (
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {currentFloor.objects.map((obj, idx) => (
                        <div
                          key={obj.id}
                          className="flex items-center gap-2 p-2 bg-slate-50 border border-slate-100"
                        >
                          <div
                            className="w-3 h-3 border border-white shadow-sm"
                            style={{ backgroundColor: obj.color }}
                          />
                          <span className="flex-1 text-xs text-slate-700 truncate">
                            {obj.name}
                          </span>
                          <button
                            onClick={() =>
                              onRemoveObject(currentFloorIndex, idx)
                            }
                            className="text-slate-400 hover:text-red-500 transition-colors"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
