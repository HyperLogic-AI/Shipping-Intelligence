# API Reference - Shipping Intelligence

> Historical API reference for `server.py`; the current launcher uses `server_simple.py`, so endpoints and metrics below may not apply. The current estimate has not been validated; see `../PERFORMANCE_REPORT.md`.

## Base Configuration

**Base URL**: `http://localhost:5000`  
**Protocol**: HTTP  
**Content-Type**: `application/json`  
**CORS**: Enabled (all origins)  

---

## Endpoints

### 1. Health Check

Verify that the API is running and the model is loaded.

```
GET /api/health
```

**Response (200 OK):**
```json
{
  "status": "healthy",
  "model_loaded": true,
  "service": "Shipping Intelligence API",
  "api_version": "1.0.0"
}
```

**Example:**
```bash
curl http://localhost:5000/api/health
```

---

### 2. Model Information

Get detailed information about the trained model and its performance.

```
GET /api/model/info
```

**Response (200 OK):**
```json
{
  "model_type": "GradientBoostingRegressor",
  "features": [
    "distance_km",
    "traffic_density",
    "package_weight_kg",
    "number_of_stops",
    "weather_encoded",
    "vehicle_encoded",
    "time_encoded"
  ],
  "num_features": 7,
  "performance": {
    "r2_score": 0.9984,
    "mae": 3.932,
    "rmse": 4.359,
    "accuracy": 97.1,
    "training_samples": 25652,
    "testing_samples": 6413
  },
  "hyperparameters": {
    "n_estimators": 200,
    "learning_rate": 0.1,
    "max_depth": 7,
    "min_samples_split": 10,
    "min_samples_leaf": 5
  }
}
```

**Example:**
```bash
curl http://localhost:5000/api/model/info
```

---

### 3. Make Prediction

Predict delivery time for a given route with specified parameters.

```
POST /api/predict
Content-Type: application/json
```

**Request Parameters:**

| Parameter | Type | Required | Range | Description |
|-----------|------|----------|-------|-------------|
| distance_km | float | ✅ | 0-10000 | Route distance in kilometers |
| transport | string | ✅ | air, truck, rail, sea | Vehicle type |
| congestion_score | int | ✅ | 0-10 | Traffic congestion level |
| weather_condition | string | ✅ | clear, cloudy, rainy, stormy | Weather type |
| shipment_month | int | ✅ | 1-12 | Month of shipment |
| operations_hours | float | ✅ | 0-24 | Operating hours available |
| package_weight | float | ✅ | 0-1000 | Package weight in kg |

**Request Example:**
```json
{
  "distance_km": 1500,
  "transport": "truck",
  "congestion_score": 5,
  "weather_condition": "clear",
  "shipment_month": 6,
  "operations_hours": 4,
  "package_weight": 10
}
```

**Response (200 OK):**
```json
{
  "status": "success",
  "prediction_eta_hours": 434.72,
  "prediction_eta_days": 18.11,
  "confidence_interval": {
    "lower_hours": 430.79,
    "upper_hours": 438.65,
    "margin": 3.932
  },
  "model_confidence": 0.971,
  "features_used": {
    "distance_km": 1500,
    "traffic_density": 5.0,
    "package_weight_kg": 10,
    "number_of_stops": 3,
    "weather_encoded": 0,
    "vehicle_encoded": 1,
    "time_encoded": 0.5
  }
}
```

**Error Response (400 Bad Request):**
```json
{
  "status": "error",
  "message": "Invalid input parameters",
  "details": "distance_km must be a number between 0 and 10000"
}
```

**Example using cURL:**
```bash
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "distance_km": 1500,
    "transport": "truck",
    "congestion_score": 5,
    "weather_condition": "clear",
    "shipment_month": 6,
    "operations_hours": 4,
    "package_weight": 10
  }'
```

**Example using Python:**
```python
import requests
import json

url = "http://localhost:5000/api/predict"
payload = {
    "distance_km": 1500,
    "transport": "truck",
    "congestion_score": 5,
    "weather_condition": "clear",
    "shipment_month": 6,
    "operations_hours": 4,
    "package_weight": 10
}

response = requests.post(url, json=payload)
result = response.json()
print(f"Delivery ETA: {result['prediction_eta_hours']} hours")
print(f"Confidence: {result['model_confidence']:.1%}")
```

---

### 4. Feature Insights

Get feature importance and analysis for understanding model decisions.

```
GET /api/insights
```

**Response (200 OK):**
```json
{
  "status": "success",
  "feature_importance": {
    "distance_km": 0.351,
    "traffic_density": 0.254,
    "number_of_stops": 0.152,
    "vehicle_encoded": 0.124,
    "weather_encoded": 0.082,
    "package_weight_kg": 0.028,
    "time_encoded": 0.009
  },
  "top_factors": [
    "distance_km",
    "traffic_density",
    "number_of_stops"
  ],
  "insights": {
    "distance_impact": "Distance is the primary driver of delivery time (35.1%)",
    "traffic_impact": "Traffic congestion is the second most important factor (25.4%)",
    "stops_impact": "Number of stops significantly affects delivery time (15.2%)"
  }
}
```

**Example:**
```bash
curl http://localhost:5000/api/insights
```

---

## HTTP Status Codes

| Code | Meaning | Example |
|------|---------|---------|
| 200 | Success | Prediction returned successfully |
| 400 | Bad Request | Invalid parameters or missing required fields |
| 500 | Server Error | Model loading failed or internal error |

---

## Error Handling

All errors follow this format:

```json
{
  "status": "error",
  "message": "Human-readable error message",
  "details": "Additional technical details if applicable"
}
```

**Common Errors:**

### Missing Required Parameter
```json
{
  "status": "error",
  "message": "Missing required parameter: distance_km"
}
```

### Invalid Parameter Value
```json
{
  "status": "error",
  "message": "Invalid value for distance_km",
  "details": "Must be a number between 0 and 10000, got: -100"
}
```

### Invalid Transport Type
```json
{
  "status": "error",
  "message": "Invalid transport type",
  "details": "Must be one of: air, truck, rail, sea. Got: helicopter"
}
```

---

## Usage Examples

### Example 1: Short Local Delivery
```bash
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "distance_km": 50,
    "transport": "truck",
    "congestion_score": 3,
    "weather_condition": "clear",
    "shipment_month": 6,
    "operations_hours": 8,
    "package_weight": 5
  }'
```

**Expected Response:**
```json
{
  "prediction_eta_hours": 4.5,
  "prediction_eta_days": 0.19,
  "model_confidence": 0.985
}
```

### Example 2: Long International Delivery
```bash
curl -X POST http://localhost:5000/api/predict \
  -H "Content-Type: application/json" \
  -d '{
    "distance_km": 8000,
    "transport": "sea",
    "congestion_score": 2,
    "weather_condition": "rainy",
    "shipment_month": 1,
    "operations_hours": 24,
    "package_weight": 500
  }'
```

**Expected Response:**
```json
{
  "prediction_eta_hours": 720.5,
  "prediction_eta_days": 30.02,
  "model_confidence": 0.967
}
```

### Example 3: Batch Predictions (Python)
```python
import requests

predictions = [
    {
        "distance_km": 100,
        "transport": "truck",
        "congestion_score": 5,
        "weather_condition": "clear",
        "shipment_month": 6,
        "operations_hours": 8,
        "package_weight": 10
    },
    {
        "distance_km": 500,
        "transport": "air",
        "congestion_score": 2,
        "weather_condition": "cloudy",
        "shipment_month": 6,
        "operations_hours": 24,
        "package_weight": 50
    }
]

url = "http://localhost:5000/api/predict"
for pred in predictions:
    response = requests.post(url, json=pred)
    result = response.json()
    print(f"Distance: {pred['distance_km']}km → ETA: {result['prediction_eta_hours']:.1f} hours")
```

---

## Rate Limiting

No rate limiting is implemented in the current version. For production deployment, consider implementing rate limiting based on your requirements.

---

## Authentication

No authentication is required in the current version. For production, consider adding API key authentication or JWT tokens.

---

## Versioning

**Current API Version**: 1.0.0

API endpoints are versioned with `/api/v1/` prefix for future compatibility:
- `/api/v1/health`
- `/api/v1/predict`
- `/api/v1/model/info`
- `/api/v1/insights`

---

## Performance Notes

- **Prediction Time**: ~10-50ms per request
- **Model Loading Time**: ~2-3 seconds at startup
- **Memory Usage**: ~200MB for model and runtime
- **Concurrent Requests**: Limited by system resources

---

## Support

For API issues or questions, check:
1. **START_HERE.md** - Quick start guide
2. **README.md** - Full documentation
3. **DATA_DICTIONARY.md** - Feature definitions
4. **ALGORITHMS.md** - Model explanation
