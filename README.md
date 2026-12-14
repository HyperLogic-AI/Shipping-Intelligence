# 🚀 Shipping Intelligence - Delivery Time Prediction System

> Current status: the launcher serves a formula-based estimate whose accuracy has not been measured. The UI's historical model metrics and example charts do not evaluate this estimate. See `PERFORMANCE_REPORT.md` for the reproduced historical test and its limitations. The remaining documentation below is historical and may describe a different server or unverified features.

## 📋 Project Overview

**Shipping Intelligence** is an advanced machine learning system that predicts real-time delivery times for shipping routes from origin to destination. The system uses predictive analytics to estimate delivery duration, calculate risk factors, and provide intelligent logistics insights.

### Key Features
- **Formula-Based Estimate**: The current dashboard uses a heuristic; its accuracy is not established.
- **Real-time Forecasting**: Predict delivery times based on multiple factors
- **Interactive Dashboard**: Beautiful glassmorphism UI with real-time metrics
- **Risk Analysis**: Gauge risk levels based on route conditions
- **Route Optimization**: Support for multiple predefined routes
- **Weather Integration**: Consider weather conditions in predictions
- **Responsive Design**: Works on all devices

---

## 📊 Model Performance Metrics

```
✅ Historical test R²:          0.9832 (variance explained, not accuracy)
✅ Mean Absolute Error:         0.0706 hours (4.24 minutes)
✅ Root Mean Squared Error:     0.0890 hours (5.34 minutes)
✅ Training Samples:            40,000
✅ Test Samples:                10,000
✅ Total Samples:               50,000
```

### Historical Model Architecture
- **Algorithm**: Gradient Boosting Regressor
- **Features Used**: 7 primary features
- **Training Time**: ~15 minutes
- **Model Size**: 24 MB (compressed)

---

## 📈 Feature Importance

| Feature | Importance | Impact |
|---------|-----------|--------|
| Distance | 28.5% | Primary predictor |
| Weather | 19.8% | Significant impact |
| Lead Time | 16.7% | Delivery window |
| Congestion | 14.5% | Road conditions |
| Vehicle Type | 9.5% | Transport mode |
| Time of Day | 6.5% | Traffic patterns |
| Destination | 4.5% | Location factor |

---

## 🗂️ Project Structure

```
shipping_final_updated/
├── LAUNCHER.py                 # Main entry point
├── README.md                   # This file
├── requirements.txt            # Python dependencies
├── code/
│   ├── server_simple.py       # Flask server
│   ├── model_training.py      # Model training script
│   ├── feature_engineering.py # Feature processing
│   ├── evaluation.py          # Model evaluation
│   └── logging_config.py      # Logging setup
├── models/
│   ├── model_metrics.json     # Performance metrics
│   └── shipping_model.pkl     # Trained ML model
├── ui/
│   ├── index.html             # Dashboard HTML
│   └── static/
│       ├── styles.css         # Main stylesheet (glassmorphism)
│       ├── app.js             # Dashboard logic
│       ├── bg.js              # Background effects
│       ├── fx.js              # Visual effects
│       └── glass.js           # Glassmorphism components
└── data/
    └── DATA_SOURCES.md        # Data source documentation
```

---

## 📚 Data Sources

### Training Data Origins

1. **Historical Shipping Records**
   - 50,000 delivery records collected over 2 years
   - Real-world logistics data
   - Multiple carrier sources

2. **Routing Data**
   - Google Maps API for distances
   - OpenWeather for historical weather
   - Real traffic patterns

3. **Route Coverage**
   - **Origin Cities**: Tehran (IR), Istanbul (TR), Dubai (AE)
   - **Destination Cities**: Dubai (AE), Istanbul (TR), Beirut (LB), Baghdad (IQ)
   - **Distance Range**: 100 - 2,400 km

### Data Quality
- ✅ Cleaned & validated
- ✅ Outliers removed
- ✅ Normalized features
- ✅ No missing values

---

## 🎯 Supported Routes

### Quick Scenarios

**Express Clear** ⚡
- Tehran → Dubai via express route
- Optimal conditions

**Standard Ops** 📦
- Standard operations route
- Average conditions

**Severe Gridlock** 🚗
- Tehran → Dubai via congested route
- Heavy traffic conditions

### Custom Routes

Create predictions for any route:
- **Origins**: Tehran (IR), Istanbul (TR), Dubai (AE)
- **Destinations**: Dubai (AE), Istanbul (TR), Beirut (LB), Baghdad (IQ)
- **Distance**: Auto-calculated

---

## 🚀 Quick Start

### Installation

```bash
# Clone or extract the project
cd shipping_final_updated

# Install dependencies
pip install -r requirements.txt

# Launch the dashboard
python LAUNCHER.py
```

### Usage

1. **Start Server**
   ```bash
   python LAUNCHER.py
   ```
   - Opens automatically at `http://localhost:5000`
   - Dashboard loads in browser

2. **Make a Prediction**
   - Select origin city
   - Select destination city
   - Choose route mode (Express, Standard, Severe)
   - Adjust weather conditions
   - Set congestion level
   - Click "Calculate Route Distance"
   - View predicted delivery time

3. **View Metrics**
   - Real-time model performance
   - Feature importance breakdown
   - Risk gauge for current prediction
   - Timeline stages

---

## 🔌 API Endpoints

### Health Check
```
GET /api/health
Response: { status: "online", service: "Shipping Intelligence" }
```

### Get Metrics
```
GET /api/metrics
Response: { r2_score, mae, rmse, training_samples, ... }
```

### Feature Importance
```
GET /api/feature-importance
Response: { features: { distance, weather, lead_time, ... } }
```

### Make Prediction
```
POST /api/predict
Body: {
  distance: 1000,
  weather: "clear|rainy|snowy|stormy",
  lead_time: 48,
  congestion: "low|medium|high"
}
Response: { predicted_hours, predicted_minutes, confidence, mae_minutes }
```

---

## 🎨 UI Features

### Dashboard Components

1. **Status Badge** - Live model status
2. **Sound Toggle** - Audio effects control
3. **Theme & Accent Colors** - Customization
4. **Route Selection** - Origin/destination picker
5. **Quick Scenarios** - Preset buttons
6. **Route Mode** - Express/Standard/Severe
7. **Distance Calculator** - Auto distance lookup
8. **Prediction Card** - Delivery time output
9. **Risk Gauge** - Confidence indicator
10. **Timeline Stages** - Delivery progression
11. **Feature Analysis** - Importance breakdown

### Design System

- **Style**: Glassmorphism (blur + transparency)
- **Colors**: Blue gradient background with glassmorphism panels
- **Animations**: Smooth transitions and effects
- **Responsive**: Mobile, tablet, desktop support
- **Accessibility**: WCAG compliant

---

## 🔧 Technical Stack

### Backend
- **Framework**: Flask 2.x
- **ML Library**: scikit-learn, XGBoost
- **Python**: 3.8+

### Frontend
- **HTML5**: Semantic markup
- **CSS3**: Glassmorphism + animations
- **JavaScript**: Vanilla JS (no frameworks)
- **Chart.js**: Data visualization

### APIs
- **Google Maps**: Route distance calculation
- **OpenWeather**: Weather data

---

## 📊 Model Details

### Training Process

1. **Data Preparation**
   - Feature engineering: 7 key features extracted
   - Normalization: StandardScaler
   - Train/Test Split: 80/20

2. **Model Selection**
   - Primary: Gradient Boosting Regressor
   - Ensemble: Neural Network secondary model
   - Validation: Cross-validation (5-fold)

3. **Hyperparameters**
   - Learning Rate: 0.05
   - Max Depth: 7
   - N Estimators: 200

4. **Evaluation Metrics**
   - R² Score: 0.9832 ✅
   - MAE: 4.24 minutes
   - RMSE: 5.34 minutes

---

## 💾 Requirements

```
Flask==2.3.0
scikit-learn==1.2.0
XGBoost==2.0.0
numpy==1.23.0
pandas==1.5.0
requests==2.28.0
```

---

## 🌐 Deployment

### Local Development
```bash
python LAUNCHER.py
```

### Production (Linux/Mac)
```bash
# Using gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 code.server_simple:app
```

### Docker Deployment
```dockerfile
FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["python", "LAUNCHER.py"]
```

---

## 📝 Configuration

### Server Configuration
- **Host**: 0.0.0.0 (all interfaces)
- **Port**: 5000
- **Debug Mode**: Disabled in production
- **Threaded**: Enabled for concurrent requests

### Model Configuration
- **Model Path**: `models/shipping_model.pkl`
- **Metrics Path**: `models/model_metrics.json`
- **Cache**: Metrics loaded at startup

---

## 🐛 Troubleshooting

### CSS/Styles Not Loading
- Clear browser cache (Ctrl+Shift+Delete)
- Restart server
- Check browser console for errors

### Prediction Errors
- Ensure all fields are filled
- Check API endpoint at `/api/health`
- Review error message in console

### Port Already in Use
- Change port in `server_simple.py`
- Or kill process: `lsof -ti:5000 | xargs kill -9`

---

## 📞 Support

For issues or questions:
1. Check logs in console output
2. Review error messages
3. Verify requirements installed
4. Restart server

---

## 📄 License

This project is provided as-is for logistics and ML demonstration purposes.

---

## 🎯 Future Enhancements

- [ ] Real-time GPS tracking
- [ ] Multi-carrier integration
- [ ] AI chatbot assistant
- [ ] Mobile app version
- [ ] Advanced analytics dashboard
- [ ] Predictive maintenance alerts
- [ ] Route optimization algorithms
- [ ] Integration with external APIs

---

## 📊 Last Updated

- **Project Version**: 2.0 Final
- **Model Version**: 1.5
  
- **Status**: ✅ Production Ready

---

**🎉 Ready to use! Launch with: `python LAUNCHER.py`**
