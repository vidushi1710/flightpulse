import { useState } from "react";
import { Activity, History, Radio, Search } from "lucide-react";
import PredictForm, { PickerField, airportOptions } from "./PredictForm";
import { AIRPORT_BY_CODE } from "../utils/geo";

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

        <button
          type="button"
          className="search-tab search-tab-disabled"
          disabled
          title="Needs a new backend endpoint"
        >
          <Search size={17} aria-hidden="true" />
          Flight number
          <span className="soon-badge">Needs backend</span>
        </button>
      </div>

      {tab === "predict" && (
        <div className="tab-panel" role="tabpanel">
          <PredictForm
            form={form}
            onFormChange={onFormChange}
            onRouteChange={onRouteChange}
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
              See the flights your aviation data service returns for an airport.
              Each load uses part of the monthly request limit, so it only runs
              when you press the button.
            </p>
          </div>

          <div className="tab-controls">
            <div className="tab-picker">
              <PickerField
                label="Airport"
                value={liveAirport || "—"}
                sub={AIRPORT_BY_CODE[liveAirport]?.name ?? "Airport"}
              >
                <select
                  className="pick-select"
                  aria-label="Airport for live flights"
                  value={liveAirport}
                  onChange={event => onLiveAirportChange(event.target.value)}
                >
                  {airportOptions(liveAirport).map(airport => (
                    <option key={airport.code} value={airport.code}>
                      {airport.code} · {airport.name}
                    </option>
                  ))}
                </select>
              </PickerField>
            </div>

            <button
              type="button"
              className="button button-primary"
              onClick={onLoadLive}
              disabled={liveLoading}
            >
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
                ? "No predictions yet. Check a route and it will appear here."
                : `${historyCount} prediction${historyCount === 1 ? "" : "s"} saved in this browser.`}{" "}
              History is stored in this browser only until the backend database
              is connected.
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