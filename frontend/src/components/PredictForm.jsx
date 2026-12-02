import { useMemo, useRef, useState } from "react";
import { describeDate } from "../utils/dates";
import { routeDistance } from "../utils/geo";
import AirportSelect from "./AirportSelect";

function readFlightValue(flight, keys) {
  for (const key of keys) {
    const value = flight?.[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return "";
}

function flightTimes(flight) {
  const departure = readFlightValue(flight, ["departure_local", "departure_time"]);
  const arrival = readFlightValue(flight, ["arrival_local", "arrival_time"]);
  return { departure, arrival };
}

export default function PredictForm({
  form,
  onFormChange,
  onRouteChange,
  airports,
  airportLoading,
  live,
  onLoadFlights,
  onSelectFlight,
  selectedFlight,
  onSubmit,
  loading
}) {
  const dateRef = useRef(null);
  const [airport, setAirport] = useState(form.ORIGIN_AIRPORT || "ATL");
  const date = describeDate(form.DATE);
  const flights = live?.flights || [];

  const matchingFlights = useMemo(() => {
    if (!form.DATE) return [];
    // The current API does not filter by date. Only show actual flights whose
    // returned scheduled departure date exactly matches the user's selection.
    return flights.filter(flight => {
      const timestamp = readFlightValue(flight, ["departure_local", "departure_time"]);
      if (!timestamp) return false;
      const parsed = new Date(timestamp);
      if (Number.isNaN(parsed.getTime())) return false;
      const localDate = timestamp.length >= 10 ? timestamp.slice(0, 10) : "";
      return localDate === form.DATE;
    });
  }, [flights, form.DATE]);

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

  function searchFlights(event) {
    event.preventDefault();
    onFormChange("ORIGIN_AIRPORT", airport);
    onLoadFlights(airport);
  }

  function submit(event) {
    event.preventDefault();
    if (!selectedFlight) return;
    onSubmit();
  }

  return (
    <div className="predict-form">
      <form className="flight-search-controls" onSubmit={searchFlights}>
        <div className="search-grid">
          <div className="pick-field">
            <span className="pick-label">Departure airport</span>
            <AirportSelect
              id="prediction-origin-airport"
              airports={airports || []}
              value={airport}
              onChange={code => {
                setAirport(code);
                onSelectFlight(null);
              }}
              loading={airportLoading}
            />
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
              onChange={event => {
                onFormChange("DATE", event.target.value);
                onSelectFlight(null);
              }}
            />
          </div>
        </div>
        <button className="button button-primary" type="submit" disabled={!airport || live?.loading}>
          {live?.loading ? "Loading flights…" : "Find departing flights"}
        </button>
      </form>

      <div className="route-strip">
        <span>Choose an airport and date, then select an available flight.</span>
        <span className="form-note">The current live-flight API searches by airport only.</span>
      </div>

      {live?.error && <div className="message message-error" role="alert">{live.error}</div>}

      <section className="available-flight-section">
        <h3>Available departing flights</h3>
        {!live?.loaded && !flights.length && (
          <p className="empty-state">Select an airport and date, then load live flights.</p>
        )}
        {live?.loaded && (
          <p className="field-help">
            {matchingFlights.length
              ? `${matchingFlights.length} returned flight(s) match ${form.DATE}.`
              : `No returned flight has a scheduled departure date of ${form.DATE}. The current endpoint cannot search other dates.`}
          </p>
        )}
        {matchingFlights.map((flight, index) => {
          const times = flightTimes(flight);
          const flightId = flight.flight_number || `${flight.origin}-${flight.destination}-${times.departure}-${index}`;
          const active = selectedFlight === flight;
          return (
            <button
              type="button"
              key={flightId}
              className={`available-flight ${active ? "selected" : ""}`}
              onClick={() => {
                const origin = flight.origin || airport;
                const destination = flight.destination || "";
                const airline = flight.airline || "";
                const distance = Number(flight.distance_miles);
                const dep = times.departure ? new Date(times.departure) : null;
                const arr = times.arrival ? new Date(times.arrival) : null;
                onRouteChange(origin, destination);
                onFormChange("AIRLINE", airline);
                if (dep && !Number.isNaN(dep.getTime())) onFormChange("DEP_HOUR", dep.getHours());
                if (arr && !Number.isNaN(arr.getTime())) onFormChange("ARR_HOUR", arr.getHours());
                if (Number.isFinite(distance) && distance > 0) onFormChange("DISTANCE", distance);
                onSelectFlight(flight);
              }}
            >
              <strong>{flight.flight_number || "Flight number unavailable"}</strong>
              <span>{flight.airline || "Airline unavailable"} · {flight.origin || airport} → {flight.destination || "Destination unavailable"}</span>
              <span>Departure: {times.departure ? new Date(times.departure).toLocaleString() : "Unavailable"}</span>
              <span>Arrival: {times.arrival ? new Date(times.arrival).toLocaleString() : "Unavailable"}</span>
              <span>Status: {flight.status || "Unavailable"}</span>
            </button>
          );
        })}
      </section>

      {selectedFlight && (
        <div className="selected-flight-summary">
          <strong>Selected flight</strong>
          <span>{selectedFlight.flight_number || "Flight"} · {selectedFlight.origin} → {selectedFlight.destination}</span>
        </div>
      )}

      <div className="route-strip">
        <span>
          Route distance: <b>{routeDistance(form.ORIGIN_AIRPORT, form.DESTINATION_AIRPORT) || selectedFlight?.distance_miles || "Unavailable"}</b> miles
        </span>
        <span className="form-note">
          Delay estimates use the existing LightGBM model trained on 2015 data.
        </span>
      </div>

      <form onSubmit={submit}>
        <button
          className="search-submit"
          disabled={loading || !selectedFlight || selectedFlight.status !== "predicted"}
        >
          {loading ? "Calculating…" : "Check delay risk"}
        </button>
      </form>
      {selectedFlight && selectedFlight.status !== "predicted" && (
        <div className="message message-warn" role="status">
          This flight does not have all the supported information required by the current prediction model.
        </div>
      )}
    </div>
  );
}
