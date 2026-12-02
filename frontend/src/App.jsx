import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import PlaneCursor from "./components/PlaneCursor";
import Home from "./pages/Home";
import PredictDelay from "./pages/PredictDelay";
import FlightHistory from "./pages/FlightHistory";
import usePrediction from "./hooks/usePrediction";
import useAirports from "./hooks/useAirports";
import { checkHealth, fetchPredictionHistory, clearPredictionHistory } from "./services/api";
import { toISODate } from "./utils/dates";
import "./App.css";

const CURSOR_KEY = "flightpulse-plane-cursor";

const initialForm = {
  ORIGIN_AIRPORT: "",
  DESTINATION_AIRPORT: "",
  DATE: toISODate(new Date())
};

function Shell() {
  const location = useLocation();
  const [form, setForm] = useState(initialForm);
  const [history, setHistory] = useState([]);
  const [apiStatus, setApiStatus] = useState("checking");
  const [routeModelStatus, setRouteModelStatus] = useState("checking");
  const [planeCursor, setPlaneCursor] = useState(
    () => localStorage.getItem(CURSOR_KEY) !== "off"
  );

  const addHistory = useCallback(async () => {
    try {
      const records = await fetchPredictionHistory();
      setHistory(Array.isArray(records) ? records : []);
    } catch (error) {
      console.error("Could not refresh database history:", error);
    }
  }, []);

  const prediction = usePrediction(addHistory);
  const airportList = useAirports();

  const recheckApi = useCallback(async () => {
    setApiStatus("checking");
    setRouteModelStatus("checking");
    const health = await checkHealth();
    setApiStatus(health ? "online" : "offline");
    setRouteModelStatus(health?.route_date_model || "unavailable");
  }, []);

  useEffect(() => {
    recheckApi();
    addHistory();
  }, [recheckApi, addHistory]);

  useEffect(() => {
    localStorage.setItem(CURSOR_KEY, planeCursor ? "on" : "off");
  }, [planeCursor]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  function updateForm(key, value) {
    setForm(previous => ({ ...previous, [key]: value }));
    prediction.clear();
  }

  function runPrediction() {
    if (
      !form.ORIGIN_AIRPORT ||
      !form.DESTINATION_AIRPORT ||
      !form.DATE ||
      form.ORIGIN_AIRPORT === form.DESTINATION_AIRPORT
    ) return;

    prediction.run(form);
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
                history={history}
                apiStatus={apiStatus}
                routeModelStatus={routeModelStatus}
                airports={airportList.airports}
              />
            }
          />
          <Route
            path="/predict"
            element={
              <PredictDelay
                form={form}
                onFormChange={updateForm}
                prediction={prediction}
                onPredict={runPrediction}
                airports={airportList.airports}
                airportLoading={airportList.status === "loading"}
                airportMessage={airportList.message}
                routeModelStatus={routeModelStatus}
              />
            }
          />
          <Route path="/history" element={
            <FlightHistory
              history={history}
              onClear={async () => {
                try {
                  await clearPredictionHistory();
                  setHistory([]);
                } catch (error) {
                  alert(error.message);
                }
              }}
            />
          } />
          <Route path="/flights" element={<Navigate to="/predict" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="footer">
        <strong>FlightPulse</strong>
        <span>© 2026 FlightPulse · Academic project · Experimental historical estimates</span>
      </footer>
      <PlaneCursor enabled={planeCursor} />
    </div>
  );
}

export default function App() {
  return <BrowserRouter><Shell /></BrowserRouter>;
}
