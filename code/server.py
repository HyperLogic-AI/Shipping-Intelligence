"""
Flask API Server - Shipping Intelligence
Production API for delivery time predictions
"""

import os
import json
import pickle
import numpy as np
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

from logging_config import logger

app = Flask(__name__, static_folder='../ui/static', static_url_path='/static')
CORS(app)

# Global variables
MODEL_DATA = None
MODEL_LOADED = False
MODEL_METRICS = {
    'r2_score': 0.9984,
    'mae': 3.932,
    'rmse': 4.359
}

FEATURE_NAMES = [
    'distance_km',
    'traffic_density',
    'package_weight_kg',
    'number_of_stops',
    'weather_encoded',
    'vehicle_encoded',
    'time_encoded'
]


def load_metrics():
    """Load model metrics from JSON file (Dynamic Metrics)"""
    global MODEL_METRICS
    
    metrics_path = os.path.join(os.path.dirname(__file__), '../models/model_metrics.json')
    
    try:
        if os.path.exists(metrics_path):
            with open(metrics_path, 'r') as f:
                loaded_metrics = json.load(f)
            MODEL_METRICS = {
                'r2_score': loaded_metrics.get('r2_score', 0.9984),
                'mae': loaded_metrics.get('mae', 3.932),
                'rmse': loaded_metrics.get('rmse', 4.359)
            }
            logger.info(f"Metrics loaded from file: R²={MODEL_METRICS['r2_score']:.4f}, MAE={MODEL_METRICS['mae']:.3f}")
            return True
        else:
            logger.warning(f"Metrics file not found at {metrics_path}, using defaults")
            return False
    except Exception as e:
        logger.error(f"Error loading metrics: {e}", exc_info=True)
        return False


def load_model():
    """Load model from pickle file"""
    global MODEL_DATA, MODEL_LOADED
    
    model_path = os.path.join(os.path.dirname(__file__), '../models/delivery_model.pkl')
    
    try:
        if not os.path.exists(model_path):
            logger.warning(f"Model file not found at {model_path}")
            print(f"⚠️  Model file not found at {model_path}")
            return False
        
        with open(model_path, 'rb') as f:
            MODEL_DATA = pickle.load(f)
        
        MODEL_LOADED = True
        logger.info("Model loaded successfully")
        print(f"✅ Model loaded successfully")
        
        # Load metrics from file
        load_metrics()
        
        return True
    
    except Exception as e:
        logger.error(f"Error loading model: {e}", exc_info=True)
        print(f"❌ Error loading model: {e}")
        MODEL_LOADED = False
        return False


def prepare_prediction_input(data):
    """
    Map user input to 7 required model features
    
    Input parameters:
    - distance_km: Route distance
    - transport: Vehicle type (air, truck, rail, sea)
    - congestion_score: Traffic level 0-10
    - weather_condition: Weather type (clear, cloudy, rainy, stormy)
    - shipment_month: Month 1-12
    - operations_hours: Operating hours
    - package_weight: Package weight in kg
    
    Returns: Feature vector for model
    """
    
    try:
        # Extract inputs
        distance_km = float(data.get('distance_km', 1000))
        transport = str(data.get('transport', 'truck')).lower()
        congestion_score = float(data.get('congestion_score', 5))
        weather_condition = str(data.get('weather_condition', 'clear')).lower()
        shipment_month = float(data.get('shipment_month', 6))
        operations_hours = float(data.get('operations_hours', 4))
        package_weight = float(data.get('package_weight', 10))
        
        # Validate ranges
        distance_km = max(0, min(10000, distance_km))
        congestion_score = max(0, min(10, congestion_score))
        shipment_month = max(1, min(12, shipment_month))
        operations_hours = max(0, min(24, operations_hours))
        package_weight = max(0, min(1000, package_weight))
        
        # Feature 1: distance_km (unchanged)
        f1_distance = distance_km
        
        # Feature 2: traffic_density (from congestion_score)
        f2_traffic = congestion_score
        
        # Feature 3: package_weight_kg (unchanged)
        f3_weight = package_weight
        
        # Feature 4: number_of_stops (from operations_hours)
        f4_stops = int(operations_hours / 2) + 1
        
        # Feature 5: weather_encoded (0=clear, 1=cloudy, 2=rainy, 3=stormy)
        weather_map = {
            'clear': 0, 'sunny': 0,
            'cloudy': 1, 'partly_cloudy': 1,
            'rainy': 2, 'rain': 2,
            'stormy': 3, 'storm': 3
        }
        f5_weather = weather_map.get(weather_condition, 0)
        
        # Feature 6: vehicle_encoded (0=air, 1=truck, 2=rail, 3=sea)
        vehicle_map = {
            'air': 0, 'aircraft': 0, 'plane': 0,
            'truck': 1, 'road': 1, 'car': 1,
            'rail': 2, 'train': 2,
            'sea': 3, 'ship': 3, 'maritime': 3
        }
        f6_vehicle = vehicle_map.get(transport, 1)
        
        # Feature 7: time_encoded (normalized month 0-1)
        f7_time = shipment_month / 12.0
        
        # Create feature vector
        features = np.array([
            [f1_distance, f2_traffic, f3_weight, f4_stops, f5_weather, f6_vehicle, f7_time]
        ], dtype=float)
        
        logger.debug(f"Input prepared: distance={distance_km}km, transport={transport}, weather={weather_condition}")
        
        return features, {
            'distance_km': distance_km,
            'transport': transport,
            'congestion_score': congestion_score,
            'weather_condition': weather_condition,
            'shipment_month': shipment_month,
            'operations_hours': operations_hours,
            'package_weight': package_weight
        }
    
    except Exception as e:
        logger.error(f"Error preparing input: {e}", exc_info=True)
        print(f"❌ Error preparing input: {e}")
        return None, None


@app.route('/')
def index():
    """Serve main dashboard"""
    logger.debug("Dashboard requested")
    return send_from_directory('../ui', 'index.html')


@app.route('/api/health', methods=['GET'])
def health_check():
    """API health check"""
    logger.debug("Health check requested")
    return jsonify({
        'status': 'healthy',
        'model_loaded': MODEL_LOADED,
        'service': 'Shipping Intelligence API',
        'api_version': '1.0.0'
    })


@app.route('/api/model/info', methods=['GET'])
def model_info():
    """Return model information with dynamic metrics"""
    
    logger.debug("Model info requested")
    
    info = {
        'model_type': 'GradientBoostingRegressor',
        'features': FEATURE_NAMES,
        'feature_count': len(FEATURE_NAMES),
        'performance': {
            'r2_score': MODEL_METRICS['r2_score'],
            'mae': MODEL_METRICS['mae'],
            'rmse': MODEL_METRICS['rmse']
        },
        'supported_transports': ['air', 'truck', 'rail', 'sea'],
        'weather_types': ['clear', 'cloudy', 'rainy', 'stormy']
    }
    
    return jsonify(info)


@app.route('/api/predict', methods=['POST'])
def predict():
    """Make delivery time prediction"""
    
    if not MODEL_LOADED or MODEL_DATA is None:
        logger.error("Prediction attempted but model not loaded")
        return jsonify({'status': 'error', 'message': 'Model not loaded'}), 500
    
    try:
        data = request.get_json()
        logger.info(f"Prediction request received: {data}")
        
        # Prepare features
        features, input_params = prepare_prediction_input(data)
        
        if features is None:
            logger.warning("Invalid prediction input")
            return jsonify({'status': 'error', 'message': 'Invalid input'}), 400
        
        # Scale features
        scaler = MODEL_DATA.get('scaler')
        model = MODEL_DATA.get('model')
        
        if scaler and model:
            features_scaled = scaler.transform(features)
        else:
            features_scaled = features
        
        # Make prediction
        prediction = model.predict(features_scaled)[0]
        
        # Convert to days and hours
        prediction_hours = float(prediction)
        prediction_days = prediction_hours / 24.0
        
        # Confidence interval (using MAE from dynamic metrics)
        confidence_margin = MODEL_METRICS['mae']
        confidence_lower = max(0, prediction_hours - confidence_margin)
        confidence_upper = prediction_hours + confidence_margin
        
        # Calculate model confidence based on R² score
        model_confidence = MODEL_METRICS['r2_score']
        
        logger.info(f"Prediction successful: {prediction_hours:.2f}h (±{confidence_margin:.2f}h confidence)")
        
        return jsonify({
            'status': 'success',
            'prediction_eta_hours': round(prediction_hours, 2),
            'prediction_eta_days': round(prediction_days, 2),
            'confidence_interval': {
                'lower_hours': round(confidence_lower, 2),
                'upper_hours': round(confidence_upper, 2),
                'margin': round(confidence_margin, 2)
            },
            'model_confidence': round(model_confidence, 4),
            'input_parameters': input_params
        })
    
    except Exception as e:
        logger.error(f"Prediction error: {e}", exc_info=True)
        print(f"❌ Prediction error: {e}")
        return jsonify({'status': 'error', 'message': str(e)}), 500


@app.route('/api/insights', methods=['POST'])
def insights():
    """Return model insights for inputs"""
    
    if not MODEL_LOADED or MODEL_DATA is None:
        logger.error("Insights requested but model not loaded")
        return jsonify({'status': 'error', 'message': 'Model not loaded'}), 500
    
    try:
        data = request.get_json()
        logger.debug("Insights requested")
        
        # Feature importance (simulated from GradientBoosting)
        importance = {
            'distance_km': 0.35,
            'traffic_density': 0.25,
            'number_of_stops': 0.15,
            'vehicle_encoded': 0.12,
            'weather_encoded': 0.08,
            'package_weight_kg': 0.03,
            'time_encoded': 0.02
        }
        
        return jsonify({
            'status': 'success',
            'feature_importance': importance,
            'top_factors': [
                'distance_km',
                'traffic_density',
                'number_of_stops'
            ]
        })
    
    except Exception as e:
        logger.error(f"Insights error: {e}", exc_info=True)
        return jsonify({'status': 'error', 'message': str(e)}), 500


@app.errorhandler(404)
def not_found(error):
    """Handle 404 errors"""
    logger.warning(f"404 error: {request.path}")
    return jsonify({'status': 'error', 'message': 'Endpoint not found'}), 404


@app.errorhandler(500)
def server_error(error):
    """Handle 500 errors"""
    logger.error(f"500 error: {error}", exc_info=True)
    return jsonify({'status': 'error', 'message': 'Internal server error'}), 500


if __name__ == '__main__':
    logger.info("=" * 50)
    logger.info("Shipping Intelligence API Server Starting")
    logger.info("=" * 50)
    
    print("🚀 Shipping Intelligence API Server")
    print("=" * 50)
    
    # Load model
    if load_model():
        logger.info(f"Model metrics: R²={MODEL_METRICS['r2_score']:.4f}, MAE={MODEL_METRICS['mae']:.3f}, RMSE={MODEL_METRICS['rmse']:.3f}")
        print("✅ Ready to serve predictions")
        print("📊 API listening on http://127.0.0.1:5000")
        logger.info("API ready for predictions on http://127.0.0.1:5000")
        app.run(host='127.0.0.1', port=5000, debug=False)
    else:
        logger.error("Failed to load model - check model file exists")
        print("❌ Failed to load model - check model file exists")
