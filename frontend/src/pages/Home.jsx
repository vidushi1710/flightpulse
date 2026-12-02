import { Link } from "react-router-dom";
import { Activity, History, Plane } from "lucide-react";
import FlightMap from "../components/FlightMap";

const API_LABELS = {
  checking: "Checking…",
  online: "Connected",
  offline: "Offline"
};

export default function Home({ history, apiStatus, routeModelStatus, airports }) {
  return (
    <div className="home-page">
      <header className="hero home-hero">
        <div className="hero-map">
          <FlightMap origin="" destination="" />
        </div>
        <div className="hero-shade" />
        <div className="hero-title home-hero-title">
          <h1>Know your route’s delay risk before you travel.</h1>
          <p>Choose where and when you are travelling. FlightPulse estimates route-level delay risk from historical flight data.</p>
        </div>
        <div className="hero-content home-hero-content">
          <div className="home-hero-actions">
            <Link className="button button-primary home-hero-button" to="/predict">
              <Activity size={17} aria-hidden="true" />
              Estimate route delay risk
            </Link>
            <span>Origin · Destination · Travel date</span>
          </div>
        </div>
      </header>

      <div className="home-body">
        <section className="home-section home-overview">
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
              <span className="stat-value">{airports.length || "—"}</span>
              <span className="stat-sub">Available in the historical model</span>
            </div>
            <div className="stat">
              <span className="stat-label">Saved estimates</span>
              <span className="stat-value">{history.length}</span>
              <span className="stat-sub">Latest records from PostgreSQL (maximum 30)</span>
            </div>
            <div className="stat">
              <span className="stat-label">Route/date model</span>
              <span className="stat-value">
                {routeModelStatus === "ready" ? "Ready" : routeModelStatus === "training_required" ? "Training required" : routeModelStatus === "checking" ? "Checking" : "Unavailable"}
              </span>
              <span className="stat-sub">LightGBM · 2015 historical flight data</span>
            </div>
          </div>
        </section>

        <section className="home-section home-section-last">
          <h2 className="section-title">Plan with historical insight</h2>
          <p className="section-sub">
            FlightPulse gives one overall estimate for the route and travel date. It does not require a flight number or airline schedule.
          </p>
          <div className="feature-grid">
            <Link className="feature" to="/predict">
              <span className="feature-icon"><Plane size={22} aria-hidden="true" /></span>
              <strong>Estimate a route</strong>
              <span>Enter origin, destination and date to see the estimated chance of a 15-minute-or-more departure delay.</span>
            </Link>
            <Link className="feature" to="/history">
              <span className="feature-icon"><History size={22} aria-hidden="true" /></span>
              <strong>Prediction history</strong>
              <span>Review the route estimates you have previously saved.</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
