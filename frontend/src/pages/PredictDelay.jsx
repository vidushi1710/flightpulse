import { Link } from "react-router-dom";
import PageHero from "../components/PageHero";
import PredictForm from "../components/PredictForm";
import PredictionResult from "../components/PredictionResult";

export default function PredictDelay({ form, onFormChange, onRouteChange, prediction }) {
  return (
    <>
      <PageHero
        title="Delay prediction"
        subtitle="Choose a route, date and times to estimate the chance of delay."
        chip="Experimental · trained on 2015 US flight data"
      />

      <div className="page-body">
        <div className="page page-overlap">
          <div className="search-card search-card-page">
            <div className="tab-panel">
              <PredictForm
                form={form}
                onFormChange={onFormChange}
                onRouteChange={onRouteChange}
                onSubmit={() => prediction.run(form)}
                loading={prediction.loading}
              />
            </div>
          </div>

          <div className="split">
            <PredictionResult prediction={prediction} showEmpty />

            <div className="panel note-panel">
              <h3>About this estimate</h3>
              <p>
                It comes from a model trained on 2015 US flight records, so it
                describes how similar flights behaved then. It is experimental and
                is not a live status or an operational forecast.
              </p>
              <p>
                Prefer the map?{" "}
                <Link className="inline-link" to="/">Pick your route on the home page</Link>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}