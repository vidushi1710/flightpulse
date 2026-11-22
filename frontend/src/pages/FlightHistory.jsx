import { Link } from "react-router-dom";
import PageHero from "../components/PageHero";
import PlaneIcon from "../components/PlaneIcon";
import RiskBadge from "../components/RiskBadge";

export default function FlightHistory({ history, onClear }) {
  return (
    <>
      <PageHero
        title="Flight history"
        subtitle="The delay predictions you have checked."
        chip="Saved in this browser only, not in the database yet"
      />

      <div className="page-body">
        <div className="page page-overlap">
          <div className="panel">
            {history.length === 0 ? (
              <div className="empty-hero">
                <span className="float-plane">
                  <PlaneIcon size={64} />
                </span>
                <h3>No predictions yet</h3>
                <p>Check a route and it will appear here.</p>
                <Link className="button button-primary" to="/">Check a route</Link>
              </div>
            ) : (
              <>
                <div className="history-list">
                  {history.map(item => (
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

                <button
                  className="link-action clear-button"
                  onClick={() => {
                    if (window.confirm("Clear all prediction history?")) onClear();
                  }}
                >
                  Clear history
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}