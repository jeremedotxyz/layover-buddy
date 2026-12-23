"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { findAirport, terminalMatchingGate } from "@/lib/airports";
import {
  BOARDING_BUFFER_MINUTES,
  DEPLANE_MINUTES,
  reachableSpots,
} from "@/lib/flight";
import { isOpenAt } from "@/lib/hours";
import { restaurants } from "@/lib/restaurants";
import { useStore } from "@/lib/store";
import { useNow } from "./OpenBadge";

export function FlightPlanner() {
  const { airportCode } = useStore();
  const airport = findAirport(airportCode);
  const now = useNow();
  const [flightNumber, setFlightNumber] = useState("");
  const [gate, setGate] = useState("");
  const [layoverMinutes, setLayoverMinutes] = useState(90);
  const [submitted, setSubmitted] = useState(false);

  const departure = airport ? terminalMatchingGate(airport, gate) : undefined;
  const spots = useMemo(() => {
    if (!airport || !now || !submitted) return [];
    return reachableSpots(airport, restaurants, gate, layoverMinutes, now);
  }, [airport, gate, layoverMinutes, now, submitted]);

  const openCount = useMemo(() => {
    if (!airport || !now) return 0;
    return restaurants.filter(
      (restaurant) => restaurant.airportCode === airport.code && isOpenAt(restaurant, now),
    ).length;
  }, [airport, now]);

  if (!airport) return null;

  return (
    <div className="flex flex-col gap-5">
      <section>
        <p className="text-sm text-muted">Time budget</p>
        <h1 className="text-3xl font-semibold tracking-tight">My flight</h1>
        <p className="mt-2 max-w-2xl text-muted">
          {DEPLANE_MINUTES} minutes to deplane, walk there and back, a meal, and a{" "}
          {BOARDING_BUFFER_MINUTES}-minute boarding buffer. Same rules as the iOS app.
        </p>
      </section>

      <form
        className="grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
        }}
      >
        <label className="grid gap-1 text-sm">
          Flight number
          <input
            value={flightNumber}
            onChange={(event) => setFlightNumber(event.target.value)}
            className="rounded-xl border border-line bg-background px-3 py-2"
            placeholder="Optional"
          />
        </label>
        <label className="grid gap-1 text-sm">
          Departing gate
          <input
            value={gate}
            onChange={(event) => setGate(event.target.value)}
            className="rounded-xl border border-line bg-background px-3 py-2"
            placeholder="B22"
          />
        </label>
        <label className="grid gap-1 text-sm sm:col-span-2">
          Layover minutes: {layoverMinutes}
          <input
            type="range"
            min={45}
            max={240}
            step={5}
            value={layoverMinutes}
            onChange={(event) => setLayoverMinutes(Number(event.target.value))}
          />
        </label>
        <button type="submit" className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-black sm:col-span-2">
          See what fits
        </button>
      </form>

      {submitted ? (
        <section className="grid gap-3">
          <p className="text-sm text-muted">
            {flightNumber ? `${flightNumber} · ` : ""}
            {airport.code}
            {gate ? ` · gate ${gate.toUpperCase()}` : ""}
            {departure ? ` · ${departure.name}` : gate ? " · gate did not match a terminal" : ""}
            {" · "}
            {spots.length} of {openCount} open spots fit
          </p>
          {airport.resecurityNote ? (
            <p className="rounded-2xl border border-line bg-surface px-4 py-3 text-sm">
              {airport.resecurityNote}
            </p>
          ) : null}
          {spots.map((spot) => (
            <Link
              key={spot.restaurant.id}
              href={`/eat/${spot.restaurant.id}`}
              className="rounded-2xl border border-line bg-surface p-4"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-semibold">{spot.restaurant.name}</h2>
                <span className="text-sm text-muted">{spot.spare} min spare</span>
              </div>
              <p className="text-sm text-muted">
                {spot.restaurant.terminal}
                {spot.sameTerminal ? " · same terminal" : ""}
                {spot.atGate ? " · near your gate" : ""}
                {spot.resecurity ? " · re-security" : ""}
                {" · "}
                {spot.needed} min needed
              </p>
            </Link>
          ))}
          {spots.length === 0 ? (
            <p className="rounded-2xl border border-line bg-surface px-4 py-6 text-muted">
              Nothing open fits that window. Try a longer layover or a quick bite from Eat.
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
