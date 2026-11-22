import RiskBadge from "./RiskBadge";
import { show } from "../utils/format";

export default function PredictionResult({ prediction, showEmpty = false }) {
  const { result, loading, error } = prediction;

  if (error) {
    return <div className="message message-error" role="alert">{error}</div>;
  }

  if (loading) {
    return (
      <div className="card result-card" aria-live="polite">
        <div className="result-empty">
          <h3>Calculating…</h3>
          <p>Asking the prediction service for an estimate.</p>
        </div>
      </div>
    );
  }

  if (!result) {
    if (!showEmpty) return null;
    return (
      <div className="card result-card" aria-live="polite">
        <div className="result-empty">
          <h3>Your estimate appears here</h3>
          <p>Choose a route and press Check delay risk.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card result-card" aria-live="polite">
      <div className="result-route">{result.origin} to {result.destination}</div>

      <div className="result-number">
        {result.delay_percentage}
        <span>%</span>
      </div>

      <div className="result-meta">
        <RiskBadge level={result.risk_level} suffix=" risk" />
        <b>{result.prediction === 1 ? "Delay predicted" : "No delay predicted"}</b>
      </div>

      <dl className="result-facts">
        <div>
          <dt>Classification threshold</dt>
          <dd>{show(result.classification_threshold)}</dd>
        </div>
        <div>
          <dt>Model training period</dt>
          <dd>{show(result.model_period)}</dd>
        </div>
      </dl>

      <p className="disclaimer">
        Experimental estimate from historical data. It is not a live flight
        status or a forecast.
      </p>
    </div>
  );
}