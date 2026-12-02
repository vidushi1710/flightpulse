import { useState } from "react";
import { fetchLiveFlights } from "../services/api";

// Legacy live-flight view, kept separate from route/date prediction.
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

  async function load(code = airport) {
    if (!code) return [];
    setLoading(true);
    setLoaded(false);
    setError("");

    try {
      const records = await fetchLiveFlights(code);
      setFlights(records);
      setLoaded(true);
      if (!records.length) setError("No flights were returned for this airport.");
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
