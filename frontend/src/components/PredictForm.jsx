import { useRef } from "react";
import { AIRPORTS, AIRPORT_BY_CODE, routeDistance } from "../utils/geo";
import { describeDate } from "../utils/dates";

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const hourLabel = hour => `${String(hour).padStart(2, "0")}:00`;

export function airportOptions(current) {
  if (current && !AIRPORT_BY_CODE[current]) {
    return [{ code: current, name: "Airport outside the sample list" }, ...AIRPORTS];
  }
  return AIRPORTS;
}

// A big, tappable field. The real <select> sits invisibly on top, so the
// browser's own dropdown (and keyboard support) still work.
export function PickerField({ label, value, sub, className = "", children }) {
  return (
    <div className={`pick-field ${className}`}>
      <span className="pick-label">{label}</span>
      <span className="pick-value">{value}</span>
      <span className="pick-sub">{sub}</span>
      {children}
    </div>
  );
}

export default function PredictForm({
  form,
  onFormChange,
  onRouteChange,
  onSubmit,
  loading
}) {
  const dateRef = useRef(null);
  const origin = form.ORIGIN_AIRPORT;
  const destination = form.DESTINATION_AIRPORT;
  const from = AIRPORT_BY_CODE[origin];
  const to = AIRPORT_BY_CODE[destination];
  const miles = routeDistance(origin, destination);
  const date = describeDate(form.DATE);

  function submit(event) {
    event.preventDefault();
    onSubmit();
  }

  function swap() {
    if (origin || destination) onRouteChange(destination, origin);
  }

  function openDatePicker() {
    const input = dateRef.current;
    if (!input) return;
    if (typeof input.showPicker === "function") {
      try {
        input.showPicker();
        return;
      } catch {
        // Fall through to focus.
      }
    }
    input.focus();
  }

  return (
    <form className="predict-form" onSubmit={submit}>
      <div className="search-grid">
        <div className="route-pair">
          <PickerField
            label="From"
            value={origin || "—"}
            sub={from?.name ?? (origin ? "Airport outside the sample list" : "Select airport")}
          >
            <select
              className="pick-select"
              aria-label="From airport"
              required
              value={origin}
              onChange={event =>
                onRouteChange(
                  event.target.value,
                  event.target.value === destination ? "" : destination
                )
              }
            >
              <option value="">Select airport</option>
              {airportOptions(origin).map(airport => (
                <option key={airport.code} value={airport.code}>
                  {airport.code} · {airport.name}
                </option>
              ))}
            </select>
          </PickerField>

          <button
            type="button"
            className="swap-btn"
            onClick={swap}
            aria-label="Swap origin and destination"
          >
            ⇄
          </button>

          <PickerField
            label="To"
            value={destination || "—"}
            sub={to?.name ?? (destination ? "Airport outside the sample list" : "Select airport")}
          >
            <select
              className="pick-select"
              aria-label="To airport"
              required
              value={destination}
              onChange={event => onRouteChange(origin, event.target.value)}
            >
              <option value="">Select airport</option>
              {airportOptions(destination)
                .filter(airport => airport.code !== origin)
                .map(airport => (
                  <option key={airport.code} value={airport.code}>
                    {airport.code} · {airport.name}
                  </option>
                ))}
            </select>
          </PickerField>
        </div>

        <div className="pick-field" onClick={openDatePicker}>
          <span className="pick-label">Departure date</span>
          <span className="pick-value">
            <span className="pick-day">{date.day}</span>{" "}
            <span className="pick-month">{date.monthYear}</span>
          </span>
          <span className="pick-sub">{date.weekday}</span>
          <input
            ref={dateRef}
            className="pick-date-input"
            type="date"
            required
            aria-label="Departure date"
            value={form.DATE}
            onChange={event => onFormChange("DATE", event.target.value)}
            onKeyDown={event => {
              if (event.key === "Enter") {
                event.preventDefault();
                openDatePicker();
              }
            }}
          />
        </div>

        <div className="pick-field">
          <label className="pick-label" htmlFor="airline">Airline code</label>
          <input
            id="airline"
            className="pick-input"
            required
            maxLength={3}
            placeholder="DL"
            value={form.AIRLINE}
            onChange={event => onFormChange("AIRLINE", event.target.value.toUpperCase())}
          />
          <span className="pick-sub">For example DL, AA, UA</span>
        </div>

        <PickerField
          label="Departure time"
          value={hourLabel(Number(form.DEP_HOUR))}
          sub="Hour of day"
        >
          <select
            className="pick-select"
            aria-label="Departure hour"
            value={form.DEP_HOUR}
            onChange={event => onFormChange("DEP_HOUR", event.target.value)}
          >
            {HOURS.map(hour => (
              <option key={hour} value={hour}>{hourLabel(hour)}</option>
            ))}
          </select>
        </PickerField>

        <PickerField
          label="Arrival time"
          value={hourLabel(Number(form.ARR_HOUR))}
          sub="Hour of day"
        >
          <select
            className="pick-select"
            aria-label="Arrival hour"
            value={form.ARR_HOUR}
            onChange={event => onFormChange("ARR_HOUR", event.target.value)}
          >
            {HOURS.map(hour => (
              <option key={hour} value={hour}>{hourLabel(hour)}</option>
            ))}
          </select>
        </PickerField>
      </div>

      <div className="route-strip">
        {miles ? (
          <span>
            Route distance: <b>about {miles} miles</b>, estimated from airport coordinates.
          </span>
        ) : origin && destination ? (
          <label className="distance-label">
            Route distance (miles)
            <input
              className="distance-input"
              type="number"
              min="1"
              required
              value={form.DISTANCE}
              onChange={event => onFormChange("DISTANCE", event.target.value)}
            />
          </label>
        ) : (
          <span>Choose two airports to set the route.</span>
        )}

        <span className="form-note">
          The date sets the month and weekday only. The model learned from 2015 data.
        </span>
      </div>

      <button className="search-submit" disabled={loading}>
        {loading ? "Calculating…" : "Check delay risk"}
      </button>
    </form>
  );
}