# Performance Report - Shipping Intelligence

## Current dashboard status

The launcher serves a formula-based estimate, not the saved model. Its accuracy has not been evaluated. The dashboard shows the historical test metrics below and illustrative charts; those charts do not describe the saved model. Its displayed prediction window is a fixed estimate, not a validated confidence interval.

The metrics below were reproduced on the included Amazon delivery dataset using its 80/20 split (random state 42), with an experimental compatibility workaround to load the saved model under a different scikit-learn version. They are not an independent external validation. R² is variance explained, not a percentage of correct predictions. This local-delivery dataset does not establish performance for long-distance routes; it includes negative distance values that need investigation.

## Model Performance

| Metric | Value |
|--------|-------|
| R² Score | 0.9832 |
| MAE | 0.0706 hours (4.24 min) |
| RMSE | 0.0890 hours (5.34 min) |
| Training Samples | 40,000 |
| Testing Samples | 10,000 |
| Total Dataset | 50,000 |

## Dataset

- **Source**: Amazon Delivery Dataset
- **Features**: 7 engineered features
- **Target**: Delivery time in hours
- **Quality**: Zero NaN/Inf values after cleaning

## Legacy assessment

The following historical claims have not been independently verified and do not describe the current dashboard's validation or production readiness.

### Code Quality Assessment

**Overall Score: 9.2/10**

✅ Improvements Implemented:
1. **Dynamic Metrics Loading** - Metrics persist to `models/model_metrics.json`
2. **Logging Framework** - Production-grade logging with file output
3. **Data Validation** - Comprehensive NaN/Inf handling
4. **Error Handling** - Try-catch blocks in all critical functions
5. **Documentation** - Full English documentation

## Features

1. **distance_km** - Route distance
2. **traffic_density** - Congestion level (0-10)
3. **package_weight_kg** - Package weight
4. **number_of_stops** - Delivery stops
5. **weather_encoded** - Weather condition (0-3)
6. **vehicle_encoded** - Transport type (0-3)
7. **time_encoded** - Time of day (normalized)

### Historical Production Readiness Claims

✅ Model persisted to pickle format
✅ Metrics dynamically loaded from JSON
✅ Logging configured for production
✅ API endpoints validated
✅ Error handling implemented
✅ Code fully in English
✅ Python 3.11 compatible

## Next Steps

- Deploy API to production server
- Monitor model performance in live environment
- Retrain quarterly with new data
- Set up automated metrics reporting
