import { useEffect, useState } from "react";
import { fetchSupportedAirports } from "../services/api";
import { AIRPORTS, registerAirportCoordinates } from "../utils/geo";

// Kept for the session, so the list loads once, however many components ask for it.
let cached = null;
let pending = null;

function loadAirports() {
  if (cached) return Promise.resolve(cached);

  if (!pending) {
    pending = fetchSupportedAirports()
      .then(({ airports, skipped }) => {
        registerAirportCoordinates(airports);
        cached = { airports, skipped, source: "backend" };
        return cached;
      })
      .finally(() => {
        pending = null;
      });
  }

  return pending;
}

// Loads the backend's supported-airport list. If it is unavailable, falls back to
// the short built-in sample list and says so, so the page still works.
export default function useAirports() {
  const [state, setState] = useState(() =>
    cached
      ? { ...cached, status: "ready", message: "" }
      : { airports: [], skipped: 0, source: "", status: "loading", message: "" }
  );

  useEffect(() => {
    if (cached) return undefined;

    let active = true;

    loadAirports()
      .then(result => {
        if (active) setState({ ...result, status: "ready", message: "" });
      })
      .catch(error => {
        if (!active) return;
        setState({
          airports: AIRPORTS.map(airport => ({
            code: airport.code,
            name: airport.name,
            city: "",
            state: ""
          })),
          skipped: 0,
          source: "sample",
          status: "ready",
          message: error.message
        });
      });

    return () => {
      active = false;
    };
  }, []);

  return state;
}