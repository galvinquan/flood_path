
import numpy as np
import pandas as pd
import joblib
from functools import lru_cache

from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    accuracy_score
)

# ==========================================
# 1. CONFIGURATION
# ==========================================
@lru_cache(maxsize=1)
def load_trained_model():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(
            "Model not found. Run: python ml_model.py"
        )

    return joblib.load(MODEL_PATH)


RANDOM_STATE = 42
N_SAMPLES = 15000

BASE_DIR = Path(__file__).resolve().parent

DATA_PATH = BASE_DIR / "flood_dataset.csv"
MODEL_PATH = BASE_DIR / "flood_rf_model.joblib"

FEATURES = [
    "initial_depth_cm",
    "rate_cm_min",
    "time_min",
    "distance_m",
    "radius_m",
    "vehicle_max_cm",
    "road_length_m",
    "water_depth_cm",
]

# Ngưỡng chịu ngập hiện tại của FloodPath
VEHICLE_LIMITS = {
    "motorbike": 2.0,
    "vf3": 3.0,
    "car": 5.0,
}


# ==========================================
# 2. GENERATE SYNTHETIC DATASET
# ==========================================

def generate_dataset(n_samples=N_SAMPLES):

    rng = np.random.default_rng(RANDOM_STATE)

    initial_depth = rng.uniform(0, 100, n_samples)
    rate = rng.uniform(-1, 1, n_samples)
    time = rng.uniform(0, 70, n_samples)

    distance = rng.uniform(0, 400, n_samples)
    radius = np.full(n_samples, 250.0)

    road_length = rng.uniform(10, 500, n_samples)

    vehicles = rng.choice(
        list(VEHICLE_LIMITS.keys()),
        size=n_samples
    )

    vehicle_max = np.array([
        VEHICLE_LIMITS[v] for v in vehicles
    ])

    # Mực nước tại thời điểm được xét
    water_at_point = np.maximum(
        0,
        initial_depth + rate * time
    )

    # Mô hình lan ngập tuyến tính
    spread_factor = np.maximum(
        0,
        1 - distance / radius
    )

    water_depth = water_at_point * spread_factor

    # ======================================
    # 3. CREATE RISK LABELS
    # ======================================

    risk_ratio = water_depth / vehicle_max

    labels = np.where(
        risk_ratio < 0.5,
        "LOW",
        np.where(
            risk_ratio < 1.0,
            "MEDIUM",
            "HIGH"
        )
    )

    df = pd.DataFrame({
        "initial_depth_cm": initial_depth,
        "rate_cm_min": rate,
        "time_min": time,
        "distance_m": distance,
        "radius_m": radius,
        "vehicle_max_cm": vehicle_max,
        "road_length_m": road_length,
        "water_depth_cm": water_depth,
        "vehicle": vehicles,
        "risk_level": labels
    })

    df.to_csv(DATA_PATH, index=False)

    print(f"Dataset created: {DATA_PATH}")
    print(f"Total samples: {len(df)}")

    print("\nRisk distribution:")
    print(df["risk_level"].value_counts())

    return df


# ==========================================
# 4. TRAIN RANDOM FOREST
# ==========================================

def train_model():

    df = generate_dataset()

    X = df[FEATURES]
    y = df["risk_level"]

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=RANDOM_STATE,
        stratify=y
    )

    model = RandomForestClassifier(
        n_estimators=200,
        max_depth=12,
        min_samples_split=5,
        min_samples_leaf=2,
        class_weight="balanced",
        random_state=RANDOM_STATE,
        n_jobs=-1
    )

    model.fit(X_train, y_train)

    # ======================================
    # 5. EVALUATION
    # ======================================

    predictions = model.predict(X_test)

    print("\n========== MODEL EVALUATION ==========")

    print(
        "Accuracy:",
        round(accuracy_score(y_test, predictions), 4)
    )

    print("\nClassification Report:")
    print(classification_report(y_test, predictions))

    print("\nConfusion Matrix:")
    print(confusion_matrix(
        y_test,
        predictions,
        labels=["LOW", "MEDIUM", "HIGH"]
    ))

    # Feature importance
    importance = pd.Series(
        model.feature_importances_,
        index=FEATURES
    ).sort_values(ascending=False)

    print("\nFeature Importance:")
    print(importance)

    # Save model and metadata
    joblib.dump(
        {
            "model": model,
            "features": FEATURES,
            "vehicle_limits": VEHICLE_LIMITS,
            "classes": list(model.classes_)
        },
        MODEL_PATH
    )

    print(f"\nModel saved: {MODEL_PATH}")

    return model


# ==========================================
# 6. PREDICT RISK FOR A ROAD SEGMENT
# ==========================================

def predict_risk(
    initial_depth_cm,
    rate_cm_min,
    time_min,
    distance_m,
    vehicle,
    road_length_m,
    radius_m=250
):

    saved = load_trained_model()
    model = saved["model"]

    if vehicle not in VEHICLE_LIMITS:
        raise ValueError(f"Unsupported vehicle: {vehicle}")

    vehicle_max = VEHICLE_LIMITS[vehicle]

    water_at_point = max(
        0,
        initial_depth_cm + rate_cm_min * time_min
    )

    spread_factor = max(
        0,
        1 - distance_m / radius_m
    )

    water_depth = water_at_point * spread_factor

    input_data = pd.DataFrame([{
        "initial_depth_cm": initial_depth_cm,
        "rate_cm_min": rate_cm_min,
        "time_min": time_min,
        "distance_m": distance_m,
        "radius_m": radius_m,
        "vehicle_max_cm": vehicle_max,
        "road_length_m": road_length_m,
        "water_depth_cm": water_depth,
    }])

    prediction = model.predict(input_data)[0]

    probabilities = model.predict_proba(input_data)[0]

    risk_probabilities = {
        label: round(float(prob), 4)
        for label, prob in zip(model.classes_, probabilities)
    }

    return {
        "risk_level": prediction,
        "probabilities": risk_probabilities,
        "water_depth_cm": round(water_depth, 2)
    }


# ==========================================
# 7. MAIN
# ==========================================

if __name__ == "__main__":
    train_model()
