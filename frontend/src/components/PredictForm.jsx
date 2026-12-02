import { useMemo } from "react";
import AirportSelect from "./AirportSelect";
import { toISODate } from "../utils/dates";

export default function PredictForm({
  form,
  onFormChange,
  airports,
  airportLoading,
  airportMessage,
  onSubmit,
  loading
}) {
  const today = useMemo(() => toISODate(new Date()), []);

  function submit(event) {
    event.preventDefault();
    if (!form.ORIGIN_AIRPORT || !form.DESTINATION_AIRPORT || !form.DATE) return;
    if (form.ORIGIN_AIRPORT === form.DESTINATION_AIRPORT) return;
    onSubmit();
  }

  return (
    <form className="route-date-form" onSubmit={submit}>
      <div className="route-date-field">
        <label htmlFor="route-origin">Origin airport</label>
        <AirportSelect
          id="route-origin"
          airports={airports || []}
          value={form.ORIGIN_AIRPORT}
          loading={airportLoading || !airports?.length}
          onChange={code => onFormChange("ORIGIN_AIRPORT", code)}
        />
      </div>

      <div className="route-date-field">
        <label htmlFor="route-destination">Destination airport</label>
        <AirportSelect
          id="route-destination"
          airports={airports || []}
          value={form.DESTINATION_AIRPORT}
          loading={airportLoading || !airports?.length}
          onChange={code => onFormChange("DESTINATION_AIRPORT", code)}
        />
      </div>

      <div className="route-date-field">
        <label htmlFor="route-travel-date">Travel date</label>
        <input
          id="route-travel-date"
          type="date"
          value={form.DATE}
          min={today}
          required
          onChange={event => onFormChange("DATE", event.target.value)}
        />
      </div>

      <button
        className="button button-primary route-date-submit"
        type="submit"
        disabled={
          loading ||
          airportLoading ||
          !airports?.length ||
          !form.ORIGIN_AIRPORT ||
          !form.DESTINATION_AIRPORT ||
          !form.DATE ||
          form.ORIGIN_AIRPORT === form.DESTINATION_AIRPORT
        }
      >
        {loading ? "Estimating…" : "Estimate delay risk"}
      </button>

      {!airports?.length && (
        <div className="message message-error route-date-message" role="alert">
          {airportMessage || "The supported airport list is unavailable. Connect to the FlightPulse backend to continue."}
        </div>
      )}

      {form.ORIGIN_AIRPORT && form.DESTINATION_AIRPORT &&
        form.ORIGIN_AIRPORT === form.DESTINATION_AIRPORT && (
          <div className="message message-warn route-date-message" role="alert">
            Choose two different airports.
          </div>
        )}

      <p className="route-date-note">
        One route-level estimate for the selected date. No individual flight, airline, or departure time is required.
      </p>
    </form>
  );
}
