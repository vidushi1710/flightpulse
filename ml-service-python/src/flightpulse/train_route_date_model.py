from pathlib import Path

import joblib
import pandas as pd
from lightgbm import LGBMClassifier, early_stopping, log_evaluation
from sklearn.metrics import (
    accuracy_score,
    brier_score_loss,
    log_loss,
    roc_auc_score,
)

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_FILE = PROJECT_ROOT / "data" / "processed" / "flights_cleaned.csv"
MODEL_FILE = PROJECT_ROOT / "models" / "flightpulse_route_date_model.pkl"

FEATURES = [
    "MONTH",
    "DAY_OF_WEEK",
    "DISTANCE",
    "ORIGIN_AIRPORT",
    "DESTINATION_AIRPORT",
]
CATEGORICAL = ["ORIGIN_AIRPORT", "DESTINATION_AIRPORT"]
TARGET = "IS_DELAYED"

TRAIN_SAMPLE_SIZE = 500_000
VALIDATION_SAMPLE_SIZE = 100_000
TEST_SAMPLE_SIZE = 100_000
RANDOM_STATE = 42


def main():
    if not DATA_FILE.exists():
        raise FileNotFoundError(
            f"Cleaned dataset not found: {DATA_FILE}. "
            "Run the FlightPulse data pipeline first."
        )

    print("Loading cleaned 2015 flight data...")
    columns = ["FLIGHT_DATE", *FEATURES, TARGET]
    flights = pd.read_csv(
        DATA_FILE,
        usecols=columns,
        low_memory=False,
        dtype={
            "ORIGIN_AIRPORT": "string",
            "DESTINATION_AIRPORT": "string",
        },
    )

    flights["FLIGHT_DATE"] = pd.to_datetime(flights["FLIGHT_DATE"], errors="coerce")
    flights["MONTH"] = pd.to_numeric(flights["MONTH"], errors="coerce")
    flights["DAY_OF_WEEK"] = pd.to_numeric(flights["DAY_OF_WEEK"], errors="coerce")
    flights["DISTANCE"] = pd.to_numeric(flights["DISTANCE"], errors="coerce")
    flights[TARGET] = pd.to_numeric(flights[TARGET], errors="coerce")
    flights.dropna(subset=["FLIGHT_DATE", *FEATURES, TARGET], inplace=True)

    for column in CATEGORICAL:
        flights[column] = flights[column].astype("category")

    train = flights[flights["FLIGHT_DATE"] < "2015-10-01"].copy()
    validation = flights[
        (flights["FLIGHT_DATE"] >= "2015-10-01")
        & (flights["FLIGHT_DATE"] < "2015-12-01")
    ].copy()
    test = flights[flights["FLIGHT_DATE"] >= "2015-12-01"].copy()

    if train.empty or validation.empty or test.empty:
        raise ValueError("The chronological train, validation, or test split is empty.")

    print("Chronological split:")
    print("Training:", len(train))
    print("Validation:", len(validation))
    print("Testing:", len(test))

    train = train.sample(
        n=min(TRAIN_SAMPLE_SIZE, len(train)),
        random_state=RANDOM_STATE,
    )
    validation = validation.sample(
        n=min(VALIDATION_SAMPLE_SIZE, len(validation)),
        random_state=RANDOM_STATE,
    )
    test = test.sample(
        n=min(TEST_SAMPLE_SIZE, len(test)),
        random_state=RANDOM_STATE,
    )

    # Keep the same category vocabulary across all splits and future inference.
    for column in CATEGORICAL:
        categories = flights[column].cat.categories
        dtype = pd.CategoricalDtype(categories=categories)
        for split in (train, validation, test):
            split[column] = split[column].astype(dtype)

    X_train = train[FEATURES]
    y_train = train[TARGET].astype(int)
    X_validation = validation[FEATURES]
    y_validation = validation[TARGET].astype(int)
    X_test = test[FEATURES]
    y_test = test[TARGET].astype(int)

    print("Training route-and-date LightGBM model...")
    model = LGBMClassifier(
        objective="binary",
        n_estimators=1200,
        learning_rate=0.05,
        num_leaves=31,
        min_child_samples=100,
        subsample=0.8,
        subsample_freq=1,
        colsample_bytree=0.8,
        reg_lambda=1.0,
        random_state=RANDOM_STATE,
        n_jobs=-1,
        verbosity=-1,
    )

    model.fit(
        X_train,
        y_train,
        categorical_feature=CATEGORICAL,
        eval_set=[(X_validation, y_validation)],
        eval_metric="binary_logloss",
        callbacks=[
            early_stopping(100),
            log_evaluation(100),
        ],
    )

    probabilities = model.predict_proba(X_test)[:, 1]
    predictions = (probabilities >= 0.5).astype(int)

    metrics = {
        "accuracy": float(accuracy_score(y_test, predictions)),
        "roc_auc": float(roc_auc_score(y_test, probabilities)),
        "brier_score": float(brier_score_loss(y_test, probabilities)),
        "log_loss": float(log_loss(y_test, probabilities)),
        "test_delay_rate": float(y_test.mean()),
        "best_iteration": int(model.best_iteration_ or model.n_estimators),
    }

    print("\nRoute/date model test metrics:")
    for name, value in metrics.items():
        print(f"{name}: {value:.4f}" if isinstance(value, float) else f"{name}: {value}")

    bundle = {
        "model": model,
        "features": FEATURES,
        "categorical_features": CATEGORICAL,
        "global_delay_rate": float(y_train.mean()),
        "training_period": "2015-01-01 to 2015-09-30",
        "validation_period": "2015-10-01 to 2015-11-30",
        "test_period": "2015-12-01 to 2015-12-31",
        "metrics": metrics,
        "target_definition": "Departure delay of 15 minutes or more",
    }

    MODEL_FILE.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(bundle, MODEL_FILE)

    print("\nRoute/date model saved:", MODEL_FILE)
    print("Only route, date-derived calendar fields, and historical route distance are required at prediction time.")


if __name__ == "__main__":
    main()
