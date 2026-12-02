import { useEffect, useState } from "react";
import { fetchSupportedAirports } from "../services/api";
import { registerAirportCoordinates } from "../utils/geo";

// Keep the supported-airport list cached for the current app session.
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

// Do not replace a failed backend response with a hardcoded sample airport list.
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
          airports: [],
          skipped: 0,
          source: "unavailable",
          status: "error",
          message: error.message
        });
      });

    return () => {
      active = false;
    };
  }, []);

  return state;
}
