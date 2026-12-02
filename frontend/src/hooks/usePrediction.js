import { useCallback, useState } from "react";
import { predictFlight } from "../services/api";

// Runs a delay prediction and remembers the latest result.
export default function usePrediction(onSaved) {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const run = useCallback(
    async form => {
      setLoading(true);
      setError("");
      setResult(null);

      try {
        const data = await predictFlight(form);
        setResult({
          ...data,
          origin: form.ORIGIN_AIRPORT,
          destination: form.DESTINATION_AIRPORT
        });

        onSaved?.({
          id: Date.now(),
          origin: form.ORIGIN_AIRPORT,
          destination: form.DESTINATION_AIRPORT,
          airline: form.AIRLINE,
          probability: data.delay_percentage,
          risk: data.risk_level,
          date: new Date().toLocaleString()
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [onSaved]
  );

  const clear = useCallback(() => {
    setResult(null);
    setError("");
  }, []);

  return { result, loading, error, run, clear };
}