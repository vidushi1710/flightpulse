import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Activity, History, Plane, Radio, Search } from "lucide-react";
import FlightMap from "../components/FlightMap";
import FlightTable from "../components/FlightTable";
import PredictionResult from "../components/PredictionResult";
import RiskBadge from "../components/RiskBadge";
import SearchCard from "../components/SearchCard";

const API_LABELS = {
  checking: "Checking…",
  online: "Connected",
  offline: "Offline"
};

export default function Home({
  form,
  onFormChange,
  onRouteChange,
  prediction,
  onPredict,
  live,
  history,
  apiStatus,
  airports,
  airportLoading,
  airportSource,
  airportMessage,
  selectedFlight,
  onLoadFlights,
  onSelectFlight
}) {
  const navigate = useNavigate();
  const resultRef = useRef(null);
  const liveRef = useRef(null);
  const justRan = useRef(false);

  const origin = form.ORIGIN_AIRPORT;
  const destination = form.DESTINATION_AIRPORT;

  function handleMapSelect(code) {
    if (!origin || destination) onRouteChange(code, "");
    else if (code === origin) onRouteChange("", "");
    else onRouteChange(origin, code);
  }

  function handlePredict() {
    justRan.current = true;
    onPredict();
  }

  function handleSelectLiveFlight(flight) {
    onSelectFlight(flight);
    navigate("/predict");
  }

  function handleLoadLive() {
    live.load();
    liveRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  useEffect(() => {
    if (justRan.current && resultRef.current) {
      justRan.current = false;
      resultRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [prediction.loading]);

  const showResult = prediction.loading || prediction.result || prediction.error;

  const features = [
    {
      icon: Activity,
      title: "Delay prediction",
      text: "Select an airport and date, then choose a returned flight to estimate its delay risk.",
      to: "/predict"
    },
    {
      icon: Radio,
      title: "Live flights",
      text: "Browse actual flight records returned for a departure airport.",
      to: "/flights"
    },
    {
      icon: History,
      title: "Flight history",
      text: "Review predictions saved in the FlightPulse database.",
      to: "/history"
    }
  ];

  return (
    <div className="home-page">
      <header className="hero">
        <div className="hero-map">
          <FlightMap origin={origin} destination={destination} onSelect={handleMapSelect} />
        </div>
        <div className="hero-shade" />
        <div className="hero-title">
          <h1>Know your flight’s delay risk before you go.</h1>
          <p>Choose a departure airport and date, then select an available flight.</p>
        </div>
        <div className="hero-content">
          <SearchCard
            form={form}
            onFormChange={onFormChange}
            onRouteChange={onRouteChange}
            onPredict={handlePredict}
            predicting={prediction.loading}
            airports={airports}
            airportLoading={airportLoading}
            airportMessage={airportMessage}
            live={live}
            onLoadFlights={onLoadFlights}
            selectedFlight={selectedFlight}
            onSelectFlight={onSelectFlight}
            liveAirport={live.airport}
            onLiveAirportChange={live.setAirport}
            onLoadLive={handleLoadLive}
            liveLoading={live.loading}
            historyCount={history.length}
            onOpenHistory={() => navigate("/history")}
          />
        </div>
      </header>

      <div className="home-body">
        {showResult && (
          <section className="home-section" ref={resultRef}>
            <h2 className="section-title">Your delay estimate</h2>
            <div className="split">
              <PredictionResult prediction={prediction} />
              <div className="panel note-panel">
                <h3>About this estimate</h3>
                <p>
                  It comes from the LightGBM model trained on 2015 US flight records.
                  It is experimental and is not a live status or operational forecast.
                </p>
                <p>Check your airline for the current status of your flight.</p>
              </div>
            </div>
          </section>
        )}

        <section className="home-section">
          <div className="stat-grid">
            <div className="stat">
              <span className="stat-label">Backend</span>
              <span className="stat-value">
                <span className={`status-dot-inline ${apiStatus}`} aria-hidden="true" />
                {API_LABELS[apiStatus]}
              </span>
              <span className="stat-sub">Python FastAPI · Port 8080</span>
            </div>
            <div className="stat">
              <span className="stat-label">Supported airports</span>
              <span className="stat-value">{airportSource === "backend" ? airports.length : "—"}</span>
              <span className="stat-sub">{airportLoading ? "Loading from backend" : airportSource === "backend" ? "Returned by /api/airports" : "Unavailable until backend responds"}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Recent predictions</span>
              <span className="stat-value">{history.length}</span>
              <span className="stat-sub">Latest records returned (maximum 30)</span>
            </div>
            <div className="stat">
              <span className="stat-label">Model training data</span>
              <span className="stat-value">2015</span>
              <span className="stat-sub">US DOT flight delay records</span>
            </div>
          </div>
        </section>

        <section className="home-section" ref={liveRef}>
          <h2 className="section-title">Live flights</h2>
          <p className="section-sub">
            Flights returned by the connected aviation data service. Missing details are not inferred.
          </p>
          <div className="panel">
            <div className="panel-toolbar">
              <label className="visually-hidden" htmlFor="home-airport">Departure airport</label>
              <select
                id="home-airport"
                value={live.airport}
                onChange={event => live.setAirport(event.target.value)}
              >
                {(airports || []).map(airport => (
                  <option key={airport.code} value={airport.code}>{airport.name ? `${airport.code} · ${airport.name}` : airport.code}</option>
                ))}
              </select>
              <button className="button button-primary" onClick={handleLoadLive} disabled={live.loading || !airports?.length}>
                <Search size={15} aria-hidden="true" />
                {live.loading ? "Loading…" : live.flights.length ? "Refresh" : "Get flights"}
              </button>
              {live.flights.length > 0 && <Link className="inline-link" to="/flights">Open the full table</Link>}
            </div>
            {!airports?.length && <div className="message message-error" role="alert">{airportMessage || "Supported airports are unavailable until the backend responds."}</div>}
            {live.error && <div className="message message-error" role="alert">{live.error}</div>}
            <FlightTable flights={live.flights} limit={6} onSelect={handleSelectLiveFlight} />
          </div>
        </section>

        <section className="home-section">
          <h2 className="section-title">Explore FlightPulse</h2>
          <div className="feature-grid">
            {features.map(feature => {
              const Icon = feature.icon;
              return (
                <Link className="feature" to={feature.to} key={feature.title}>
                  <span className="feature-icon"><Icon size={22} aria-hidden="true" /></span>
                  <strong>{feature.title}</strong>
                  <span>{feature.text}</span>
                </Link>
              );
            })}
            <button type="button" className="feature" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
              <span className="feature-icon"><Plane size={22} aria-hidden="true" /></span>
              <strong>Route map</strong>
              <span>Explore major US airport locations. Prediction airport choices come from the backend-supported list.</span>
            </button>
          </div>
        </section>

        <section className="home-section home-section-last">
          <div className="split">
            <div className="panel">
              <h3 className="panel-title">Recent predictions</h3>
              {history.length === 0 ? (
                <p className="empty-state">No predictions yet.</p>
              ) : (
                <div className="history-list history-compact">
                  {history.slice(0, 4).map(item => (
                    <div className="history-item" key={item.id}>
                      <div>
                        <strong>{item.origin} to {item.destination}</strong>
                        <small>{item.airline} · {item.date}</small>
                      </div>
                      <div className="history-result">
                        <strong>{item.probability}%</strong>
                        <RiskBadge level={item.risk} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {history.length > 0 && <Link className="inline-link panel-link" to="/history">View all history</Link>}
            </div>
            <div className="panel">
              <h3 className="panel-title">How to read an estimate</h3>
              <ul className="risk-guide">
                <li><RiskBadge level="Low" /><span>The model sees a smaller chance of delay.</span></li>
                <li><RiskBadge level="Medium" /><span>The chance of delay is noticeable.</span></li>
                <li><RiskBadge level="High" /><span>The model sees a larger chance of delay.</span></li>
              </ul>
              <p className="disclaimer">Estimates are experimental and based on 2015 data. They are not live flight status.</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
