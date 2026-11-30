import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import PlaneCursor from "./components/PlaneCursor";
import Home from "./pages/Home";
import PredictDelay from "./pages/PredictDelay";
import LiveFlights from "./pages/LiveFlights";
import FlightHistory from "./pages/FlightHistory";
import usePrediction from "./hooks/usePrediction";
import useLiveFlights from "./hooks/useLiveFlights";
import useAirports from "./hooks/useAirports";
import { checkHealth, fetchPredictionHistory, clearPredictionHistory } from "./services/api";
import { routeDistance } from "./utils/geo";
import { modelFieldsFromDate, toISODate } from "./utils/dates";
import "./App.css";

const HISTORY_KEY = "flightpulse-history";
const CURSOR_KEY = "flightpulse-plane-cursor";

const today = toISODate(new Date());

const initialForm = {
  DATE: today,
  ...modelFieldsFromDate(today),
  DEP_HOUR: 8,
  ARR_HOUR: 11,
  DISTANCE: routeDistance("ATL", "JFK") ?? 760,
  AIRLINE: "DL",
  ORIGIN_AIRPORT: "ATL",
  DESTINATION_AIRPORT: "JFK"
};

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

function Shell() {
  const location = useLocation();
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [history, setHistory] = useState([]);
  const [apiStatus, setApiStatus] = useState("checking");
  const [planeCursor, setPlaneCursor] = useState(
    () => localStorage.getItem(CURSOR_KEY) !== "off"
  );

  const addHistory = useCallback(async () => {
    try {
      const records = await fetchPredictionHistory();
      setHistory(records);
    } catch (error) {
      console.error("Could not refresh database history:", error);
    }
  }, []);

  const prediction = usePrediction(addHistory);
  const live = useLiveFlights("ATL");
  const airportList = useAirports();

  const recheckApi = useCallback(async () => {
    setApiStatus("checking");
    setApiStatus((await checkHealth()) ? "online" : "offline");
  }, []);

  useEffect(() => {
    recheckApi();
    addHistory();
  }, [recheckApi, addHistory]);

  // Keep the route distance filled in for any route whose airports have coordinates,
  // including airports that only become known once the backend list has loaded.
  useEffect(() => {
    const miles = routeDistance(form.ORIGIN_AIRPORT, form.DESTINATION_AIRPORT);
    if (miles) {
      setForm(previous =>
        previous.DISTANCE === miles ? previous : { ...previous, DISTANCE: miles }
      );
    }
  }, [form.ORIGIN_AIRPORT, form.DESTINATION_AIRPORT, airportList.airports]);

  useEffect(() => {
    localStorage.setItem(CURSOR_KEY, planeCursor ? "on" : "off");
  }, [planeCursor]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Changing the date also updates the month and weekday the model needs.
  function updateForm(key, value) {
    setForm(previous =>
      key === "DATE"
        ? { ...previous, DATE: value, ...modelFieldsFromDate(value) }
        : { ...previous, [key]: value }
    );
  }

  // Set the route and fill in the estimated distance when both airports are known.
  function changeRoute(origin, destination) {
    const miles = routeDistance(origin, destination);
    setForm(previous => ({
      ...previous,
      ORIGIN_AIRPORT: origin,
      DESTINATION_AIRPORT: destination,
      DISTANCE: miles ?? (origin && destination ? "" : previous.DISTANCE)
    }));
  }

  // The distance always comes from the airports, never from a leftover value.
  function runPrediction() {
    const miles = routeDistance(form.ORIGIN_AIRPORT, form.DESTINATION_AIRPORT);
    if (!miles) return;
    prediction.run({ ...form, DISTANCE: miles });
  }

  function selectFlight(flight) {
    changeRoute(
      flight.ORIGIN_AIRPORT || flight.origin || live.airport,
      flight.DESTINATION_AIRPORT || flight.destination || ""
    );
    navigate("/predict");
  }

  return (
    <div className="app">
      <Navbar
        dark
        apiStatus={apiStatus}
        onRecheck={recheckApi}
        planeCursor={planeCursor}
        onTogglePlaneCursor={() => setPlaneCursor(value => !value)}
      />

      <main>
        <Routes>
          <Route
            path="/"
            element={
              <Home
                form={form}
                onFormChange={updateForm}
                onRouteChange={changeRoute}
                prediction={prediction}
                onPredict={runPrediction}
                live={live}
                history={history}
                apiStatus={apiStatus}
                onSelectFlight={selectFlight}
              />
            }
          />
          <Route
            path="/predict"
            element={
              <PredictDelay
                form={form}
                onFormChange={updateForm}
                onRouteChange={changeRoute}
                prediction={prediction}
                onPredict={runPrediction}
              />
            }
          />
          <Route
            path="/flights"
            element={<LiveFlights live={live} onSelectFlight={selectFlight} />}
          />
          <Route
            path="/history"
            element={<FlightHistory
              history={history}
              onClear={async () => {
                try {
                  await clearPredictionHistory();
                  setHistory([]);
                } catch (error) {
                  alert(error.message);
                }
              }}
            />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer className="footer">
        <strong>FlightPulse</strong>
        <span>© 2026 FlightPulse · Academic project · Estimates are experimental</span>
      </footer>

      <PlaneCursor enabled={planeCursor} />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}