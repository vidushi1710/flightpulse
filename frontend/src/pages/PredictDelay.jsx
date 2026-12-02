import { Link } from "react-router-dom";
import PageHero from "../components/PageHero";
import PredictForm from "../components/PredictForm";
import PredictionResult from "../components/PredictionResult";

export default function PredictDelay({
  form, onFormChange, onRouteChange, prediction, onPredict,
  airports, airportLoading, airportMessage, live, onLoadFlights, selectedFlight, onSelectFlight
}) {
  return (
    <>
      <PageHero
        title="Delay prediction"
        subtitle="Select a departure airport and date, then choose an available flight."
        chip="Experimental · LightGBM model trained on 2015 US flight data"
      />
      <div className="page-body">
        <div className="page page-overlap">
          <div className="search-card search-card-page">
            <div className="tab-panel">
              <PredictForm
                form={form}
                onFormChange={onFormChange}
                onRouteChange={onRouteChange}
                airports={airports}
                airportLoading={airportLoading}
                airportMessage={airportMessage}
                live={live}
                onLoadFlights={onLoadFlights}
                selectedFlight={selectedFlight}
                onSelectFlight={onSelectFlight}
                onSubmit={onPredict}
                loading={prediction.loading}
              />
            </div>
          </div>
          <div className="split">
            <PredictionResult prediction={prediction} showEmpty />
            <div className="panel note-panel">
              <h3>About this estimate</h3>
              <p>
                It comes from the existing LightGBM model trained on 2015 US flight
                records. It is experimental and is not a live status or operational forecast.
              </p>
              <p>
                Prefer the map? <Link className="inline-link" to="/">Return to the home page</Link>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
