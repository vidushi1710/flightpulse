
import os
from pathlib import Path

import requests
from dotenv import load_dotenv


PROJECT_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(PROJECT_ROOT / ".env")

API_KEY = os.getenv("AVIATIONSTACK_API_KEY")
BASE_URL = "https://api.aviationstack.com/v1/flights"


def fetch_live_flights(departure_airport="JFK", limit=10):
    if not API_KEY:
        raise RuntimeError("Aviationstack API key not found in .env")

    params = {
        "access_key": API_KEY,
        "dep_iata": departure_airport.upper(),
        "limit": min(max(limit, 1), 100),
    }

    response = requests.get(BASE_URL, params=params, timeout=30)
    response.raise_for_status()

    result = response.json()

    if result.get("error"):
        raise RuntimeError("Aviationstack returned an API error.")

    return result.get("data", [])

FUTURE_BASE_URL = "https://api.aviationstack.com/v1/flightsFuture"


def fetch_future_flights(departure_airport, flight_date):
    if not API_KEY:
        raise RuntimeError("Aviationstack API key not found in .env")

    params = {
        "access_key": API_KEY,
        "iataCode": departure_airport.upper(),
        "type": "departure",
        "date": flight_date,
    }

    response = requests.get(FUTURE_BASE_URL, params=params, timeout=30)

    try:
        result = response.json()
    except ValueError:
        result = {}

    if not isinstance(result, dict):
        raise RuntimeError("Aviationstack returned an invalid future schedule response.")

    if result.get("error"):
        error = result["error"]
        code = error.get("code", "") if isinstance(error, dict) else ""
        info = error.get("info", "") if isinstance(error, dict) else str(error)

        if response.status_code in (401, 403) or code in {
            "function_access_restricted",
            "access_restricted",
        }:
            raise RuntimeError(
                "Aviationstack denied access to future flight schedules. "
                "The /flightsFuture endpoint requires an eligible paid plan; "
                "check the subscription linked to AVIATIONSTACK_API_KEY."
            )

        raise RuntimeError(
            "Aviationstack future schedule request failed: "
            + (info or "Unknown provider error.")
        )

    if not response.ok:
        if response.status_code in (401, 403):
            raise RuntimeError(
                "Aviationstack denied access to future flight schedules. "
                "The /flightsFuture endpoint requires an eligible paid plan."
            )
        raise RuntimeError(
            f"Aviationstack future schedule request failed (HTTP {response.status_code})."
        )

    flights = result.get("data", [])
    if flights is None:
        return []
    if not isinstance(flights, list):
        raise RuntimeError("Aviationstack returned an unexpected future schedule format.")

    return flights

