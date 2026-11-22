import { Search, RefreshCw } from "lucide-react";
import AirportSelect from "../components/AirportSelect";
import FlightTable from "../components/FlightTable";
import PageHero from "../components/PageHero";
import useAirports from "../hooks/useAirports";

export default function LiveFlights({ live, onSelectFlight }) {
  const { airports, skipped, source, status, message } = useAirports();

  return (
    <>
      <PageHero
        title="Live flights"
        subtitle="Flights returned by the connected aviation data service for an airport."
        chip="Loads only when you ask · protects your monthly request limit"
      />

      <div className="page-body">
        <div className="page page-overlap">
          <div className="panel">
            <div className="search-row search-row-airports">
              <label className="visually-hidden" htmlFor="live-airport">Airport</label>
              <AirportSelect
                id="live-airport"
                airports={airports}
                value={live.airport}
                onChange={live.setAirport}
                loading={status === "loading"}
                allowCustomCode={source === "sample"}
              />

              <button
                className="button button-primary"
                onClick={() => live.load()}
                disabled={live.loading || !live.airport}
              >
                {live.flights.length ? (
                  <RefreshCw size={15} aria-hidden="true" />
                ) : (
                  <Search size={15} aria-hidden="true" />
                )}
                {live.loading ? "Loading…" : live.flights.length ? "Refresh" : "Get flights"}
              </button>
            </div>

            {source === "backend" && (
              <p className="field-help">
                {airports.length} supported airports. Choosing one does not load
                flights; press the button when you are ready.
                {skipped > 0 &&
                  ` ${skipped} entries were left out (no valid 3-letter IATA code, or duplicates).`}
              </p>
            )}

            {source === "sample" && (
              <div className="message message-warn" role="status">
                {message} Showing a short sample list instead of every supported
                airport. You can still type any 3-letter airport code.
              </div>
            )}

            {live.error && (
              <div className="message message-error" role="alert">{live.error}</div>
            )}

            <FlightTable flights={live.flights} onSelect={onSelectFlight} />

            {live.flights.length > 0 && (
              <p className="disclaimer">{live.flights.length} flights retrieved.</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}