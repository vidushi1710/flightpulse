import { useState } from "react";
import { Activity, History, Radio } from "lucide-react";
import PredictForm from "./PredictForm";

const TABS = [
  { id: "predict", label: "Delay prediction", icon: Activity },
  { id: "live", label: "Live flights", icon: Radio },
  { id: "history", label: "Flight history", icon: History }
];

export default function SearchCard({
  form,
  onFormChange,
  onRouteChange,
  onPredict,
  predicting,
  airports,
  airportLoading,
  airportMessage,
  live,
  onLoadFlights,
  selectedFlight,
  onSelectFlight,
  liveAirport,
  onLiveAirportChange,
  onLoadLive,
  liveLoading,
  historyCount,
  onOpenHistory
}) {
  const [tab, setTab] = useState("predict");

  return (
    <div className="search-card">
      <div className="search-tabs" role="tablist" aria-label="What would you like to do?">
        {TABS.map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={`search-tab ${tab === item.id ? "active" : ""}`}
              onClick={() => setTab(item.id)}
            >
              <Icon size={17} aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "predict" && (
        <div className="tab-panel" role="tabpanel">
          <PredictForm
            form={form}
            onFormChange={onFormChange}
            onRouteChange={onRouteChange}
            airports={airports}
            airportLoading={airportLoading}
            airportMessage={airportMessage}
            live={live}
            onLoadFlights={onLoadFlights}
            selectedFlight={selectedFlight}
            onSelectFlight={onSelectFlight}
            onSubmit={onPredict}
            loading={predicting}
          />
        </div>
      )}

      {tab === "live" && (
        <div className="tab-panel tab-simple" role="tabpanel">
          <div className="tab-copy">
            <h3>Live flights</h3>
            <p>
              View flights actually returned by the connected aviation data service.
              Flights are fetched only when you press the button.
            </p>
          </div>
          <div className="tab-controls">
            <div className="tab-picker">
              <label className="pick-label" htmlFor="live-airport-home">Departure airport</label>
              <select
                id="live-airport-home"
                className="pick-input"
                value={liveAirport}
                disabled={!airports?.length || airportLoading}
                onChange={event => onLiveAirportChange(event.target.value)}
              >
                {(airports || []).map(airport => (
                  <option key={airport.code} value={airport.code}>{airport.name ? `${airport.code} · ${airport.name}` : airport.code}</option>
                ))}
              </select>
              {!airports?.length && <p className="field-help">{airportMessage || "Supported airports are unavailable until the backend responds."}</p>}
            </div>
            <button type="button" className="button button-primary" onClick={onLoadLive} disabled={liveLoading || !airports?.length}>
              {liveLoading ? "Loading…" : "Load live flights"}
            </button>
          </div>
        </div>
      )}

      {tab === "history" && (
        <div className="tab-panel tab-simple" role="tabpanel">
          <div className="tab-copy">
            <h3>Flight history</h3>
            <p>
              {historyCount === 0
                ? "No predictions yet. Check a flight and it will appear here."
                : `${historyCount} prediction${historyCount === 1 ? "" : "s"} currently returned by the database.`}
              {" "}History is stored in the FlightPulse database.
            </p>
          </div>
          <div className="tab-controls">
            <button type="button" className="button button-primary" onClick={onOpenHistory}>
              Open history
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
