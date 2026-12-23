export type PriceRange = 1 | 2 | 3 | 4;

export type DayHours = {
  dayIndex: number;
  openHour: number;
  openMinute: number;
  closeHour: number;
  closeMinute: number;
};

export type Restaurant = {
  id: string;
  name: string;
  airportCode: string;
  terminal: string;
  nearGates: string[];
  cuisine: string;
  cuisineTags: string[];
  priceRange: PriceRange;
  rating: number;
  reviewCount: number;
  walkMinutesFromSecurity: number | null;
  latitude: number;
  longitude: number;
  logoURL: string | null;
  photoURLs?: string[] | null;
  openingHours: DayHours[];
  isMobileOrder: boolean;
  isLocalFavorite: boolean;
  isCelebrityChef: boolean;
  isQuickBite: boolean;
  editorialNote: string | null;
  chefName?: string | null;
};

export type TerminalInfo = {
  name: string;
  shortName: string;
  airlines: string[];
};

export type Airport = {
  code: string;
  name: string;
  city: string;
  state: string;
  terminals: TerminalInfo[];
  hasConnectedTerminals: boolean;
  resecurityNote: string | null;
};

export type DiscoverFilter =
  | "openNow"
  | "quickBite"
  | "localFavorite"
  | "celebrityChef"
  | "mobileOrder";
