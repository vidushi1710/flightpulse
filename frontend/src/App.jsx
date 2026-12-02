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

const CURSOR_KEY = "flightpulse-plane-cursor";
const today = toISODate(new Date());

const initialForm = {
  DATE: today,
  ...modelFieldsFromDate(today),
  DEP_HOUR: 0,
  ARR_HOUR: 0,
  DISTANCE: "",
  AIRLINE: "",
  ORIGIN_AIRPORT: "",
  DESTINATION_AIRPORT: ""
};

function Shell() {
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [history, setHistory] = useState([]);
  const [apiStatus, setApiStatus] = useState("checking");
  const [selectedFlight, setSelectedFlight] = useState(null);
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
  const live = useLiveFlights("JFK");
  const airportList = useAirports();

  const recheckApi = useCallback(async () => {
    setApiStatus("checking");
    setApiStatus((await checkHealth()) ? "online" : "offline");
  }, []);

  useEffect(() => {
    recheckApi();
    addHistory();
  }, [recheckApi, addHistory]);

  useEffect(() => {
    // Preserve the verified distance supplied with a selected live flight.
    if (selectedFlight) return;
    const miles = routeDistance(form.ORIGIN_AIRPORT, form.DESTINATION_AIRPORT);
    if (miles) {
      setForm(previous => previous.DISTANCE === miles ? previous : { ...previous, DISTANCE: miles });
    }
  }, [form.ORIGIN_AIRPORT, form.DESTINATION_AIRPORT, airportList.airports, selectedFlight]);

  useEffect(() => {
    localStorage.setItem(CURSOR_KEY, planeCursor ? "on" : "off");
  }, [planeCursor]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  function updateForm(key, value) {
    setForm(previous => key === "DATE"
      ? { ...previous, DATE: value, ...modelFieldsFromDate(value) }
      : { ...previous, [key]: value });
    if (key === "DATE") chooseFlight(null);
  }

  function changeRoute(origin, destination) {
    const miles = routeDistance(origin, destination);
    setSelectedFlight(null);
    setForm(previous => ({
      ...previous,
      ORIGIN_AIRPORT: origin,
      DESTINATION_AIRPORT: destination,
      DISTANCE: miles ?? ""
    }));
  }

  function loadFlightsForAirport(airport, flightDate = form.DATE) {
    chooseFlight(null);
    prediction.clear();
    live.setAirport(airport);
    live.load(airport, flightDate);
  }

  function chooseFlight(flight) {
    setSelectedFlight(flight);
    if (!flight) {
      prediction.clear();
      setForm(previous => ({
        ...previous,
        DEP_HOUR: 0,
        ARR_HOUR: 0,
        DISTANCE: "",
        AIRLINE: "",
        ORIGIN_AIRPORT: "",
        DESTINATION_AIRPORT: ""
      }));
      return;
    }
    prediction.clear();

    const departureLocal = flight.departure_local;
    const arrivalLocal = flight.arrival_local;
    const distance = Number(flight.distance_miles);
    const departureHour = departureLocal ? Number(departureLocal.slice(11, 13)) : NaN;
    const arrivalHour = arrivalLocal ? Number(arrivalLocal.slice(11, 13)) : NaN;
    const date = departureLocal ? departureLocal.slice(0, 10) : "";

    if (
      flight.status !== "predicted" ||
      !date ||
      !Number.isInteger(departureHour) ||
      !Number.isInteger(arrivalHour) ||
      !Number.isFinite(distance) ||
      distance <= 0 ||
      !flight.airline ||
      !flight.origin ||
      !flight.destination
    ) return;

    setForm(previous => ({
      ...previous,
      DATE: date,
      ...modelFieldsFromDate(date),
      DEP_HOUR: departureHour,
      ARR_HOUR: arrivalHour,
      AIRLINE: flight.airline,
      ORIGIN_AIRPORT: flight.origin,
      DESTINATION_AIRPORT: flight.destination,
      DISTANCE: distance
    }));
  }

  function runPrediction() {
    if (!selectedFlight || selectedFlight.status !== "predicted") return;
    const distance = Number(selectedFlight.distance_miles);
    if (!distance || !form.AIRLINE || !form.ORIGIN_AIRPORT || !form.DESTINATION_AIRPORT) return;
    prediction.run({ ...form, DISTANCE: distance });
  }

  function selectFlightFromTable(flight) {
    chooseFlight(flight);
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
          <Route path="/" element={
            <Home
              form={form}
              onFormChange={updateForm}
              onRouteChange={changeRoute}
              prediction={prediction}
              onPredict={runPrediction}
              live={live}
              history={history}
              apiStatus={apiStatus}
              airports={airportList.airports}
              airportLoading={airportList.status === "loading"}
              airportSource={airportList.source}
              airportMessage={airportList.message}
              selectedFlight={selectedFlight}
              onLoadFlights={loadFlightsForAirport}
              onSelectFlight={chooseFlight}
            />
          } />
          <Route path="/predict" element={
            <PredictDelay
              form={form}
              onFormChange={updateForm}
              prediction={prediction}
              onPredict={runPrediction}
              airports={airportList.airports}
              airportLoading={airportList.status === "loading"}
              airportMessage={airportList.message}
              live={live}
              onLoadFlights={loadFlightsForAirport}
              selectedFlight={selectedFlight}
              onSelectFlight={chooseFlight}
            />
          } />
          <Route path="/flights" element={<LiveFlights live={live} onSelectFlight={selectFlightFromTable} />} />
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
  return <BrowserRouter><Shell /></BrowserRouter>;
}
