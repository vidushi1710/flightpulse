# FlightPulse Python Backend

Unified FastAPI backend for FlightPulse, integrating flight delay prediction, PostgreSQL history, and AviationStack live flight data.

## Tech Stack
- Python
- FastAPI
- Uvicorn
- LightGBM
- PostgreSQL
- AviationStack
- Pandas, NumPy and Scikit-learn

## Architecture
React (Vite) → FastAPI → PostgreSQL

FastAPI also loads the existing LightGBM model and retrieves live flight data through AviationStack.

## Setup

### 1. Create virtual environment
From the project root:

    python3 -m venv .venv
    source .venv/bin/activate

### 2. Install dependencies

    pip install -r backend-python/requirements.txt

### 3. Configure environment variables

Create backend-python/.env using .env.example as a reference.

Configure DB_HOST, DB_PORT, DB_NAME, DB_USERNAME and DB_PASSWORD.

Keep the AviationStack API key in ml-service-python/.env.

### 4. Start backend

    cd backend-python
    python -m uvicorn main:app --host 127.0.0.1 --port 8080

Backend: http://127.0.0.1:8080

API documentation: http://127.0.0.1:8080/docs

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/health | Backend and database health |
| POST | /api/flights/predict | Predict flight delay risk |
| GET | /api/flights/live | Retrieve live flights and predictions |
| GET | /api/airports | Get supported airports |
| GET | /api/flights/history | Retrieve prediction history |
| DELETE | /api/flights/history | Clear prediction history |

## Prediction Input

- MONTH
- DAY_OF_WEEK
- DEP_HOUR
- ARR_HOUR
- DISTANCE
- AIRLINE
- ORIGIN_AIRPORT
- DESTINATION_AIRPORT

## Notes

- The LightGBM model uses 2015 historical flight data.
- Live flight information comes from AviationStack.
- Live flight predictions are experimental estimates, not guaranteed forecasts.
- Prediction history is stored in PostgreSQL.
- The existing React frontend API contract remains unchanged.
- Keep ml-service-python and its model files in place because this backend imports them.
