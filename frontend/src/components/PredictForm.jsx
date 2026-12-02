import { useEffect, useMemo, useRef, useState } from "react";
import { describeDate, toISODate } from "../utils/dates";
import AirportSelect from "./AirportSelect";

function formatFlightTime(value) {
  if (!value) return "Unavailable";
  return value.replace("T", " ").slice(0, 16);
}

export default function PredictForm({
  form,
  onFormChange,
  airports,
  airportLoading,
  airportMessage,
  live,
  onLoadFlights,
  selectedFlight,
  onSelectFlight,
  onSubmit,
  loading
}) {
  const dateRef = useRef(null);
  const [airport, setAirport] = useState("JFK");
  const today = toISODate(new Date());
  const latestDate = new Date();
  latestDate.setDate(latestDate.getDate() + 10);
  const maxDate = toISODate(latestDate);
  const date = describeDate(form.DATE);
  const flights = live?.flights || [];

  useEffect(() => {
    if (selectedFlight?.origin) setAirport(selectedFlight.origin);
  }, [selectedFlight]);

  const matchingFlights = useMemo(() => {
    if (!form.DATE) return [];
    // The current API has no date parameter. Filter only the actual records
    // already returned by the live endpoint and never fabricate a match.
    return flights.filter(flight =>
      flight.origin === airport &&
      typeof flight.departure_local === "string" &&
      flight.departure_local.slice(0, 10) === form.DATE
    );
  }, [flights, form.DATE, airport]);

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
    onSelectFlight(null);
    onLoadFlights(airport, form.DATE);
  }

  function submit(event) {
    event.preventDefault();
    if (selectedFlight?.status === "predicted") onSubmit();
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
                live?.setAirport(code);
                onSelectFlight(null);
              }}
              loading={airportLoading || !airports?.length}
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
              min={today}
              max={maxDate}
              onChange={event => {
                onFormChange("DATE", event.target.value);
                onSelectFlight(null);
                live?.setAirport(airport);
              }}
            />
          </div>
        </div>
        {!airportLoading && !airports?.length && (
          <div className="message message-error" role="alert">
            {airportMessage || "The supported airport list is unavailable. Connect to the FlightPulse backend to continue."}
          </div>
        )}
        <button className="button button-primary" type="submit" disabled={!airport || !airports?.length || live?.loading}>
          {live?.loading ? "Loading flights…" : "Find departing flights"}
        </button>
      </form>

      <div className="route-strip">
        <span className="form-note">Choose today or any of the next 10 days. Future dates use scheduled-flight data; delay estimates are based on the 2015-trained model.</span>
      </div>

      {live?.error && <div className="message message-error" role="alert">{live.error}</div>}

      {live?.loaded && (
        <section className="available-flight-section">
          <h3>Flights returned for this airport and date</h3>
          <p className="field-help">
            {matchingFlights.length
              ? `${matchingFlights.length} scheduled flight(s) found for ${form.DATE}. Select one to see its delay estimate.`
              : `No scheduled flights were returned for ${form.DATE}.`}
          </p>
          {matchingFlights.length > 0 && !selectedFlight && (
            <p className="field-help">No flight is selected automatically. Choose a flight below to inspect its estimate.</p>
          )}
          {matchingFlights.map((flight, index) => {
            const flightId = flight.flight_number || `${flight.origin}-${flight.destination}-${flight.departure_local}-${index}`;
            const active = selectedFlight === flight;
            return (
              <button
                type="button"
                key={flightId}
                className={`available-flight ${active ? "selected" : ""}`}
                onClick={() => onSelectFlight(flight)}
              >
                <strong>{flight.flight_number || "Flight number unavailable"}</strong>
                <span>{flight.airline || "Airline unavailable"} · {flight.origin} → {flight.destination || "Destination unavailable"}</span>
                <span>Departure: {formatFlightTime(flight.departure_local)}</span>
                <span>Arrival: {formatFlightTime(flight.arrival_local)}</span>
                <span>Model eligibility: {flight.status === "predicted" ? "Ready for prediction" : "Not available"}</span>
              {flight.prediction && (
                <span>Estimated delay probability: {flight.prediction.delay_percentage}% · {flight.prediction.risk_level} risk</span>
              )}
              </button>
            );
          })}
        </section>
      )}

      {selectedFlight && (
        <div className="selected-flight-summary">
          <strong>Selected flight</strong>
          <span>{selectedFlight.flight_number || "Flight"} · {selectedFlight.origin} → {selectedFlight.destination}</span>
          <span>Distance: {selectedFlight.distance_miles ?? "Unavailable"} miles</span>
          <span>Estimated delay probability: {selectedFlight.prediction?.delay_percentage ?? "Not available"}{selectedFlight.prediction ? "%" : ""}</span>
          <span>Model trained on 2015 historical data; estimate is experimental</span>
        </div>
      )}

      {selectedFlight && (
        <form className="predict-actions" onSubmit={submit}>
          <button
            className="search-submit"
            disabled={loading || selectedFlight.status !== "predicted"}
          >
            {loading ? "Calculating…" : "Check delay risk"}
          </button>
        </form>
      )}
      {selectedFlight && selectedFlight.status !== "predicted" && (
        <div className="message message-warn" role="status">
          This flight does not have all the supported information required by the current prediction model.
        </div>
      )}
    </div>
  );
}
