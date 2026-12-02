import RiskBadge from "./RiskBadge";

function formatDate(value) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

export default function PredictionResult({ prediction, showEmpty = false }) {
  const { result, loading, error } = prediction;

  if (error) {
    return <div className="message message-error" role="alert">{error}</div>;
  }

  if (loading) {
    return (
      <div className="card result-card" aria-live="polite">
        <div className="result-empty">
          <h3>Calculating route risk…</h3>
          <p>Analysing historical delay patterns for this route and date.</p>
        </div>
      </div>
    );
  }

  if (!result) {
    if (!showEmpty) return null;
    return (
      <div className="card result-card" aria-live="polite">
        <div className="result-empty">
          <h3>Your route estimate will appear here</h3>
          <p>Enter an origin, destination and travel date, then select Estimate delay risk.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card result-card route-result-card" aria-live="polite">
      <div className="result-route">
        {result.origin} to {result.destination}
      </div>
      <p className="route-result-date">{formatDate(result.date)}</p>

      <div className="result-number">
        {result.delay_percentage}
        <span>%</span>
      </div>

      <p className="route-result-label">
        Estimated chance of a departure delay of 15 minutes or more
      </p>

      <div className="result-meta">
        <RiskBadge level={result.risk_level} suffix=" historical risk" />
        <b>{result.comparison}</b>
      </div>

      <dl className="result-facts">
        <div>
          <dt>2015 historical average</dt>
          <dd>{result.historical_average_percentage}%</dd>
        </div>
        <div>
          <dt>Route distance</dt>
          <dd>{Math.round(result.distance_miles).toLocaleString("en-US")} miles</dd>
        </div>
        <div>
          <dt>Historical training period</dt>
          <dd>2015 US flight records</dd>
        </div>
      </dl>

      <p className="disclaimer">
        This is an experimental route-level estimate based on historical data.
        It is not a live flight status or a guarantee for a specific flight.
      </p>
    </div>
  );
}
