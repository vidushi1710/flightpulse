const API = "http://localhost:8080";

const OFFLINE_MESSAGE =
  "Cannot reach the FlightPulse FastAPI backend on port 8080. Start the backend and try again.";

// fetch() throws a TypeError when the server is unreachable.
async function send(path, options) {
  try {
    return await fetch(`${API}${path}`, options);
  } catch {
    throw new Error(OFFLINE_MESSAGE);
  }
}

export async function checkHealth() {
  try {
    const response = await fetch(`${API}/api/health`);
    return response.ok;
  } catch {
    return false;
  }
}

export async function predictFlight(form) {
  // Keep the existing FastAPI prediction contract unchanged.
  const body = {
    MONTH: Number(form.MONTH),
    DAY_OF_WEEK: Number(form.DAY_OF_WEEK),
    DEP_HOUR: Number(form.DEP_HOUR),
    ARR_HOUR: Number(form.ARR_HOUR),
    DISTANCE: Number(form.DISTANCE),
    AIRLINE: form.AIRLINE,
    ORIGIN_AIRPORT: form.ORIGIN_AIRPORT,
    DESTINATION_AIRPORT: form.DESTINATION_AIRPORT
  };

  const response = await send("/api/flights/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    throw new Error(
      "The prediction service returned an error. Check that the FastAPI backend and database are running."
    );
  }

  return response.json();
}

export async function fetchLiveFlights(airport, limit = 20) {
  const response = await send(
    `/api/flights/live?airport=${encodeURIComponent(airport)}&limit=${limit}`
  );

  if (!response.ok) {
    throw new Error("Unable to retrieve flights from the FastAPI backend.");
  }

  const data = await response.json();
  return Array.isArray(data) ? data : data.flights || data.data || [];
}



export async function fetchFutureFlights(airport, date) {
  const response = await send(
    `/api/flights/future?airport=${encodeURIComponent(airport)}&date=${encodeURIComponent(date)}`
  );

  if (!response.ok) {
    let message = "Unable to retrieve future flight schedules.";
    try {
      const body = await response.json();
      if (typeof body.detail === "string") message = body.detail;
    } catch {
      // Keep the fallback message for non-JSON error responses.
    }
    throw new Error(message);
  }

  const data = await response.json();
  return Array.isArray(data) ? data : data.flights || data.data || [];
}

// The existing live endpoint is airport-based. It does not accept a date.
export const LIVE_FLIGHTS_SUPPORT_DATE_FILTER = false;

// /api/airports is the supported-airport list used by the prediction model.
const AIRPORTS_PATH = "/api/airports";

function readText(value) {
  return value === undefined || value === null ? "" : String(value).trim();
}

function readNumber(min, max, ...values) {
  for (const value of values) {
    if (value === undefined || value === null || value === "") continue;
    const number = Number(value);
    if (Number.isFinite(number) && number >= min && number <= max) return number;
  }
  return null;
}

function normalizeAirport(item) {
  if (typeof item === "string") item = { code: item };
  if (!item || typeof item !== "object") return null;

  const code = readText(
    item.code ?? item.iata ?? item.iata_code ?? item.IATA_CODE ?? item.airport_code
  ).toUpperCase();

  if (!/^[A-Z]{3}$/.test(code)) return null;

  return {
    code,
    name: readText(item.name ?? item.airport ?? item.AIRPORT ?? item.airport_name),
    city: readText(item.city ?? item.CITY),
    state: readText(item.state ?? item.STATE),
    lat: readNumber(-90, 90, item.latitude, item.LATITUDE, item.lat),
    lng: readNumber(-180, 180, item.longitude, item.LONGITUDE, item.lng)
  };
}

export async function fetchSupportedAirports() {
  const response = await send(AIRPORTS_PATH);

  if (!response.ok) {
    throw new Error("Unable to load the supported-airport list.");
  }

  const data = await response.json();
  const records = Array.isArray(data) ? data : data.airports || data.data || [];

  const byCode = new Map();
  records.forEach(record => {
    const airport = normalizeAirport(record);
    if (airport && !byCode.has(airport.code)) byCode.set(airport.code, airport);
  });

  const airports = [...byCode.values()].sort((a, b) =>
    (a.name || a.code).localeCompare(b.name || b.code)
  );

  if (!airports.length) {
    throw new Error("The backend returned no supported airports.");
  }

  return { airports, skipped: records.length - airports.length };
}

export async function fetchPredictionHistory() {
  const response = await send("/api/flights/history");
  if (!response.ok) throw new Error("Unable to load prediction history.");
  return response.json();
}

export async function clearPredictionHistory() {
  const response = await send("/api/flights/history", { method: "DELETE" });
  if (!response.ok) throw new Error("Unable to clear prediction history.");
  return response.json();
}
