import { Link } from "react-router-dom";
import PageHero from "../components/PageHero";
import PredictForm from "../components/PredictForm";
import PredictionResult from "../components/PredictionResult";

export default function PredictDelay({
  form,
  onFormChange,
  prediction,
  onPredict,
  airports,
  airportLoading,
  airportMessage
}) {
  return (
    <>
      <PageHero
        title="Route delay prediction"
        subtitle="Choose an origin, destination and travel date to estimate the route's historical delay risk."
        chip="LightGBM · Historical US flight data · 2015"
      />

      <div className="page-body">
        <div className="page page-overlap route-prediction-page">
          <div className="search-card search-card-page">
            <div className="tab-panel route-date-panel">
              <PredictForm
                form={form}
                onFormChange={onFormChange}
                airports={airports}
                airportLoading={airportLoading}
                airportMessage={airportMessage}
                onSubmit={onPredict}
                loading={prediction.loading}
              />
            </div>
          </div>

          <div className="route-prediction-result">
            <PredictionResult prediction={prediction} showEmpty />
            <div className="panel note-panel">
              <h3>What this estimate means</h3>
              <p>
                FlightPulse estimates the chance of a departure delay of 15 minutes or more
                for the selected route and date, using patterns learned from 2015 historical flights.
              </p>
              <p>
                It is a route-level estimate, not a prediction for a particular airline or scheduled flight.
                It cannot account for weather, air traffic, or real-time operational changes.
              </p>
              <p>
                <Link className="inline-link" to="/">Return to the home page</Link>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
