"use client";

import { useStore } from "@/lib/store";

export function FavoriteButton({ id }: { id: string }) {
  const { favoriteIds, toggleFavorite } = useStore();
  const saved = favoriteIds.includes(id);
  return (
    <button
      type="button"
      onClick={() => toggleFavorite(id)}
      className={`rounded-full px-4 py-2 text-sm font-medium ${
        saved ? "bg-accent text-black" : "border border-line bg-surface"
      }`}
    >
      {saved ? "Saved" : "Save"}
    </button>
  );
}
