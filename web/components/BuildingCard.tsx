import Link from "next/link";
import { Building, MapPin, Navigation, Trash2 } from "lucide-react";
import type { Building as BuildingType } from "@/lib/data";

interface BuildingCardProps {
  building: BuildingType;
  onDelete?: (id: string) => void;
}

export default function BuildingCard({
  building,
  onDelete,
}: BuildingCardProps) {
  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigation to building page
    e.stopPropagation(); // Stop event bubbling

    if (
      onDelete &&
      confirm(`Czy na pewno chcesz usunąć budynek "${building.name}"?`)
    ) {
      onDelete(building.id);
    }
  };

  return (
    <Link href={`/building/${building.id}`}>
      <div className="bg-white border border-slate-200 p-4 hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer">
        {/* Header */}
        <div className="flex items-start gap-3 mb-3">
          <div className="w-10 h-10 bg-blue-600 flex items-center justify-center flex-shrink-0">
            <Building className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-slate-900 text-base leading-tight">
              {building.name}
            </h2>
            {building.description && (
              <p className="text-slate-500 text-sm mt-1 line-clamp-2">
                {building.description}
              </p>
            )}
          </div>
          {onDelete && (
            <button
              onClick={handleDelete}
              className="w-8 h-8 flex items-center justify-center hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors rounded"
              title="Usuń budynek"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Details */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-slate-600">
            <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <span className="truncate">{building.address}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-500">
            <Navigation className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <span className="font-mono text-xs">
              {building.coordinates[0].toFixed(6)},{" "}
              {building.coordinates[1].toFixed(6)}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            {building.floors.length}{" "}
            {building.floors.length === 1 ? "piętro" : "piętra"}
          </span>
          <span className="text-xs text-blue-600 font-medium">
            Zobacz mapę →
          </span>
        </div>
      </div>
    </Link>
  );
}
