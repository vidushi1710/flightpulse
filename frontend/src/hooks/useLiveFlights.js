import { useState } from "react";
import { fetchLiveFlights } from "../services/api";

// Loads live flights only when asked, to protect the monthly request limit.
export default function useLiveFlights(initialAirport = "ATL") {
  const [airport, setAirport] = useState(initialAirport);
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load(code = airport) {
    setLoading(true);
    setError("");

    try {
      const records = await fetchLiveFlights(code);
      setFlights(records);
      if (!records.length) setError("No flights were returned for this airport.");
    } catch (err) {
      setFlights([]);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return { airport, setAirport, flights, loading, error, load };
}