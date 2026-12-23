import type { Airport, TerminalInfo } from "./types";

export const airports: Airport[] = [
  {
    code: "ATL",
    name: "Hartsfield-Jackson Atlanta International",
    city: "Atlanta",
    state: "GA",
    terminals: [
      { name: "Main Terminal", shortName: "MAIN", airlines: ["All"] },
      { name: "Concourse A", shortName: "A", airlines: ["Delta domestic"] },
      { name: "Concourse B", shortName: "B", airlines: ["Delta domestic"] },
      { name: "Concourse C", shortName: "C", airlines: ["Delta domestic"] },
      { name: "Concourse D", shortName: "D", airlines: ["Delta domestic"] },
      { name: "Concourse E", shortName: "E", airlines: ["Delta intl", "Other"] },
      { name: "Concourse F", shortName: "F", airlines: ["Southwest"] },
      { name: "Concourse T", shortName: "T", airlines: ["Frontier", "Spirit"] },
    ],
    hasConnectedTerminals: true,
    resecurityNote: null,
  },
  {
    code: "ORD",
    name: "O'Hare International Airport",
    city: "Chicago",
    state: "IL",
    terminals: [
      { name: "Terminal 1", shortName: "T1", airlines: ["United"] },
      { name: "Terminal 2", shortName: "T2", airlines: ["Delta", "American regional"] },
      { name: "Terminal 3", shortName: "T3", airlines: ["American"] },
      { name: "Terminal 5", shortName: "T5", airlines: ["International"] },
    ],
    hasConnectedTerminals: true,
    resecurityNote: "T5 (International) is NOT connected airside to T1/2/3.",
  },
  {
    code: "DEN",
    name: "Denver International Airport",
    city: "Denver",
    state: "CO",
    terminals: [
      { name: "Jeppesen Terminal", shortName: "MAIN", airlines: ["Check-in only"] },
      { name: "Concourse A", shortName: "A", airlines: ["United", "Southwest"] },
      { name: "Concourse B", shortName: "B", airlines: ["United hub"] },
      { name: "Concourse C", shortName: "C", airlines: ["Frontier", "Delta", "American"] },
    ],
    hasConnectedTerminals: true,
    resecurityNote: null,
  },
  {
    code: "SEA",
    name: "Seattle-Tacoma International Airport",
    city: "Seattle",
    state: "WA",
    terminals: [
      { name: "Main Terminal", shortName: "MAIN", airlines: ["All"] },
      { name: "Concourse A", shortName: "A", airlines: ["Alaska", "Horizon"] },
      { name: "Concourse B", shortName: "B", airlines: ["Alaska hub"] },
      { name: "Concourse C", shortName: "C", airlines: ["United", "Delta"] },
      { name: "Concourse D", shortName: "D", airlines: ["Southwest"] },
      { name: "Concourse N", shortName: "N", airlines: ["Alaska"] },
      { name: "Concourse S", shortName: "S", airlines: ["International"] },
    ],
    hasConnectedTerminals: true,
    resecurityNote: null,
  },
  {
    code: "SFO",
    name: "San Francisco International Airport",
    city: "San Francisco",
    state: "CA",
    terminals: [
      { name: "Terminal 1", shortName: "T1", airlines: ["Southwest", "Delta"] },
      { name: "Terminal 2", shortName: "T2", airlines: ["American", "Alaska"] },
      { name: "Terminal 3", shortName: "T3", airlines: ["United"] },
      { name: "International Terminal", shortName: "INTL", airlines: ["International + United"] },
    ],
    hasConnectedTerminals: true,
    resecurityNote: null,
  },
  {
    code: "JFK",
    name: "John F. Kennedy International Airport",
    city: "New York",
    state: "NY",
    terminals: [
      { name: "Terminal 1", shortName: "T1", airlines: ["Lufthansa", "Korean", "Air France"] },
      { name: "Terminal 4", shortName: "T4", airlines: ["Delta hub", "International"] },
      { name: "Terminal 5", shortName: "T5", airlines: ["JetBlue"] },
      { name: "Terminal 7", shortName: "T7", airlines: ["British Airways"] },
      { name: "Terminal 8", shortName: "T8", airlines: ["American", "British Airways"] },
    ],
    hasConnectedTerminals: false,
    resecurityNote:
      "JFK terminals are NOT connected airside. You must exit security and re-enter to change terminals.",
  },
  {
    code: "LAX",
    name: "Los Angeles International Airport",
    city: "Los Angeles",
    state: "CA",
    terminals: [
      { name: "Terminal 1", shortName: "T1", airlines: ["Southwest"] },
      { name: "Terminal 2", shortName: "T2", airlines: ["Delta"] },
      { name: "Terminal 3", shortName: "T3", airlines: ["Delta", "Alaska"] },
      { name: "Terminal 4", shortName: "T4", airlines: ["American"] },
      { name: "Terminal 5", shortName: "T5", airlines: ["American"] },
      { name: "Terminal 6", shortName: "T6", airlines: ["United"] },
      { name: "Terminal 7", shortName: "T7", airlines: ["United"] },
      { name: "Tom Bradley International", shortName: "TBIT", airlines: ["International"] },
    ],
    hasConnectedTerminals: false,
    resecurityNote:
      "LAX terminals are NOT connected airside (connector under construction). Re-entry required between most terminals.",
  },
  {
    code: "MIA",
    name: "Miami International Airport",
    city: "Miami",
    state: "FL",
    terminals: [
      { name: "North Terminal (D)", shortName: "D", airlines: ["American hub"] },
      { name: "Central Terminal (E-H)", shortName: "E-H", airlines: ["International"] },
      { name: "South Terminal (J)", shortName: "J", airlines: ["International"] },
    ],
    hasConnectedTerminals: true,
    resecurityNote: null,
  },
  {
    code: "BOS",
    name: "Logan International Airport",
    city: "Boston",
    state: "MA",
    terminals: [
      { name: "Terminal A", shortName: "A", airlines: ["Delta"] },
      { name: "Terminal B", shortName: "B", airlines: ["United", "Southwest"] },
      { name: "Terminal C", shortName: "C", airlines: ["JetBlue", "Alaska"] },
      { name: "Terminal E", shortName: "E", airlines: ["International"] },
    ],
    hasConnectedTerminals: false,
    resecurityNote: "BOS terminals A/B/C/E are NOT connected airside.",
  },
  {
    code: "DFW",
    name: "Dallas/Fort Worth International Airport",
    city: "Dallas",
    state: "TX",
    terminals: [
      { name: "Terminal A", shortName: "A", airlines: ["American"] },
      { name: "Terminal B", shortName: "B", airlines: ["American"] },
      { name: "Terminal C", shortName: "C", airlines: ["American"] },
      { name: "Terminal D", shortName: "D", airlines: ["American international"] },
      { name: "Terminal E", shortName: "E", airlines: ["Southwest", "other"] },
    ],
    hasConnectedTerminals: true,
    resecurityNote: null,
  },
  {
    code: "ONT",
    name: "Ontario International Airport",
    city: "Ontario",
    state: "CA",
    terminals: [
      {
        name: "Terminal 2",
        shortName: "T2",
        airlines: ["Alaska", "Avianca", "China Airlines", "Delta", "Frontier", "JetBlue", "United", "Volaris"],
      },
      { name: "Terminal 4", shortName: "T4", airlines: ["American", "Southwest", "STARLUX"] },
    ],
    hasConnectedTerminals: false,
    resecurityNote:
      "ONT terminals are NOT connected airside. You must exit security and re-enter to change terminals.",
  },
  {
    code: "PDX",
    name: "Portland International Airport",
    city: "Portland",
    state: "OR",
    terminals: [
      { name: "Main Terminal", shortName: "MAIN", airlines: ["All"] },
      { name: "Concourse B", shortName: "B", airlines: ["Alaska"] },
      { name: "Concourse C", shortName: "C", airlines: ["Alaska", "American", "Hawaiian", "JetBlue"] },
      { name: "Concourse D", shortName: "D", airlines: ["Delta", "International"] },
      { name: "Concourse E", shortName: "E", airlines: ["Southwest", "United"] },
      { name: "North Concession Hall", shortName: "NORTH", airlines: ["Dining"] },
      { name: "South Concession Hall", shortName: "SOUTH", airlines: ["Dining"] },
    ],
    hasConnectedTerminals: true,
    resecurityNote: null,
  },
];

export function findAirport(code: string | null | undefined): Airport | undefined {
  if (!code) return undefined;
  return airports.find((airport) => airport.code === code.toUpperCase());
}

function gateMatches(code: string, gate: string): boolean {
  if (!code || !gate.startsWith(code)) return false;
  const rest = gate.slice(code.length);
  const next = rest[0];
  if (!next) return true;
  if ([...code].some((ch) => ch >= "0" && ch <= "9")) {
    return !/[0-9A-Za-z]/.test(next);
  }
  return /[0-9]/.test(next);
}

/** Same gate-to-terminal rules as the iOS app. */
export function terminalMatchingGate(
  airport: Airport,
  rawGate: string,
): TerminalInfo | undefined {
  const gate = rawGate.trim().toUpperCase();
  if (!gate) return undefined;
  const byCode = airport.terminals.find((terminal) =>
    gateMatches(terminal.shortName.toUpperCase(), gate),
  );
  if (byCode) return byCode;
  const first = gate[0];
  if (!first || !/[A-Z]/.test(first)) return undefined;
  return airport.terminals.find((terminal) => {
    const name = terminal.name.toLowerCase();
    return name.includes(`concourse ${first.toLowerCase()}`) || name.includes(`terminal ${first.toLowerCase()}`);
  });
}
