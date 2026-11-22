
import { ChevronRight } from "lucide-react";
import { show } from "../utils/format";

export default function FlightTable({
  flights,
  onSelect,
  limit,
  emptyText = "Load an airport to see available flights."
}) {
  const rows = limit ? flights.slice(0, limit) : flights;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Flight</th>
            <th>Origin</th>
            <th>Destination</th>
            <th>Departure</th>
            <th>Delay probability</th>
            <th>Risk</th>
            <th><span className="visually-hidden">Action</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((flight, index) => {
            const prediction = flight.prediction || {};
            const probability = prediction.delay_percentage;
            const departure = flight.departure_local
              ? new Date(flight.departure_local).toLocaleString()
              : flight.departure_time || flight.DEP_HOUR;

            return (
              <tr key={flight.id || flight.flight_number || index}>
                <td>
                  <strong>{show(flight.flight_number || flight.AIRLINE || flight.airline)}</strong>
                  {flight.airline && flight.flight_number && (
                    <div className="muted">{flight.airline}</div>
                  )}
                </td>
                <td>{show(flight.ORIGIN_AIRPORT || flight.origin)}</td>
                <td>{show(flight.DESTINATION_AIRPORT || flight.destination)}</td>
                <td>{show(departure)}</td>
                <td>
                  {probability != null
                    ? `${Number(probability).toFixed(2)}%`
                    : "—"}
                </td>
                <td>{show(prediction.risk_level || flight.status || flight.flight_status)}</td>
                <td className="cell-action">
                  <button className="link-action" onClick={() => onSelect(flight)}>
                    Predict <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            );
          })}

          {!rows.length && (
            <tr>
              <td colSpan="7" className="empty-state">{emptyText}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
