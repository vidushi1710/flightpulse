import { useState } from "react";
import { fetchLiveFlights, fetchFutureFlights } from "../services/api";
import { toISODate } from "../utils/dates";

// Live flights are requested only after the user explicitly asks.
export default function useLiveFlights(initialAirport = "JFK") {
  const [airport, setAirportState] = useState(initialAirport);
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  function setAirport(code) {
    setAirportState(code);
    setFlights([]);
    setLoaded(false);
    setError("");
  }

  async function load(code = airport, date = toISODate(new Date())) {
    if (!code) return;
    setLoading(true);
    setLoaded(false);
    setError("");

    try {
      const records = date === toISODate(new Date())
        ? await fetchLiveFlights(code)
        : await fetchFutureFlights(code, date);
      setFlights(records);
      setLoaded(true);
      if (!records.length) setError("No scheduled flights were returned for this airport and date.");
      return records;
    } catch (err) {
      setFlights([]);
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }

  return { airport, setAirport, flights, loading, loaded, error, load };
}
