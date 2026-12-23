"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { findAirport } from "./airports";

type Store = {
  airportCode: string;
  setAirportCode: (code: string) => void;
  favoriteIds: string[];
  toggleFavorite: (id: string) => void;
  ready: boolean;
};

const StoreContext = createContext<Store | null>(null);
const AIRPORT_KEY = "layover-buddy.airport";
const FAVORITES_KEY = "layover-buddy.favorites";
const EMPTY_FAVORITES: string[] = [];

const listeners = new Set<() => void>();
let favoriteRaw: string | null | undefined;
let favoriteCache: string[] = EMPTY_FAVORITES;

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function airportSnapshot(): string {
  const saved = window.localStorage.getItem(AIRPORT_KEY);
  return saved && findAirport(saved) ? saved : "ATL";
}

function favoritesSnapshot(): string[] {
  const raw = window.localStorage.getItem(FAVORITES_KEY);
  if (raw === favoriteRaw) return favoriteCache;
  favoriteRaw = raw;
  if (!raw) {
    favoriteCache = EMPTY_FAVORITES;
    return favoriteCache;
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    favoriteCache = Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : EMPTY_FAVORITES;
  } catch {
    favoriteCache = EMPTY_FAVORITES;
  }
  return favoriteCache;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const airportCode = useSyncExternalStore(subscribe, airportSnapshot, () => "ATL");
  const favoriteIds = useSyncExternalStore(subscribe, favoritesSnapshot, () => EMPTY_FAVORITES);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);

  const setAirportCode = useCallback((code: string) => {
    window.localStorage.setItem(AIRPORT_KEY, code);
    emit();
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    const current = favoritesSnapshot();
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    favoriteRaw = undefined;
    emit();
  }, []);

  const value = useMemo<Store>(
    () => ({ airportCode, favoriteIds, ready, setAirportCode, toggleFavorite }),
    [airportCode, favoriteIds, ready, setAirportCode, toggleFavorite],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside StoreProvider");
  return store;
}
