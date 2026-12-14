"""
Model Training Module - Shipping Intelligence
Trains GradientBoosting model for delivery time prediction
"""

import pandas as pd
import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import pickle
import json
import os

from feature_engineering import load_dataset, clean_data, engineer_features, prepare_features, scale_features
from logging_config import logger


def train_model(X_train, y_train):
    """Train GradientBoosting model"""
    logger.info("Starting model training...")
    model = GradientBoostingRegressor(
        n_estimators=200,
        learning_rate=0.1,
        max_depth=7,
        min_samples_split=10,
        min_samples_leaf=5,
        subsample=0.9,
        random_state=42,
        verbose=0
    )
    
    model.fit(X_train, y_train)
    logger.info(f"Model trained: {model.n_estimators} estimators")
    print(f"✅ Model trained: {model.n_estimators} estimators")
    return model


def evaluate_model(model, X_test, y_test):
    """Evaluate model performance"""
    from sklearn.metrics import r2_score, mean_absolute_error, mean_squared_error
    
    logger.info("Evaluating model performance...")
    y_pred = model.predict(X_test)
    
    r2 = r2_score(y_test, y_pred)
    mae = mean_absolute_error(y_test, y_pred)
    rmse = np.sqrt(mean_squared_error(y_test, y_pred))
    
    metrics = {
        'r2_score': float(r2),
        'mae': float(mae),
        'rmse': float(rmse),
        'train_samples': len(X_train),
        'test_samples': len(X_test),
        'model_type': 'GradientBoostingRegressor'
    }
    
    logger.info(f"Model Performance: R²={r2:.4f}, MAE=±{mae:.3f}h, RMSE=±{rmse:.3f}h")
    print(f"\n📊 Model Performance:")
    print(f"   R² Score: {r2:.4f}")
    print(f"   MAE: ±{mae:.3f} hours")
    print(f"   RMSE: ±{rmse:.3f} hours")
    
    return metrics


def save_model(model, scaler, feature_names, filepath):
    """Save model, scaler, and metadata"""
    model_data = {
        'model': model,
        'scaler': scaler,
        'features': feature_names
    }
    
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    with open(filepath, 'wb') as f:
        pickle.dump(model_data, f)
    
    logger.info(f"Model saved to {filepath}")
    print(f"✅ Model saved to {filepath}")


def main():
    """Full training pipeline"""
    logger.info("Starting model training pipeline...")
    print("🚀 Starting model training pipeline...\n")
    
    try:
        # Load AMAZON dataset (best R² performance: 0.9831)
        logger.info("Loading Amazon delivery dataset...")
        print("📂 Loading Amazon delivery dataset...")
        df = load_dataset('../data/amazon_delivery_dataset.csv')
        
        if df is None:
            logger.error("Failed to load dataset")
            print("❌ Failed to load dataset")
            return
        
        logger.info(f"Dataset: {len(df)} rows, {len(df.columns)} columns")
        print(f"✅ Dataset: {len(df)} rows, {len(df.columns)} columns")
        
        # Prepare data
        df = clean_data(df)
        df = engineer_features(df)
        
        # Check if target exists
        if 'delivery_time_hours' not in df.columns:
            logger.error(f"Target variable not found. Columns: {df.columns.tolist()}")
            print("❌ Target variable 'delivery_time_hours' not found")
            print(f"   Available columns: {df.columns.tolist()}")
            return
        
        X, feature_names = prepare_features(df)
        y = df['delivery_time_hours'].values
        
        # Remove rows where target is NaN or inf
        valid_idx = np.isfinite(y) & ~np.isnan(y)
        X = X[valid_idx]
        y = y[valid_idx]
        
        filtered_count = np.sum(~valid_idx)
        logger.info(f"Removed invalid target values: {filtered_count} rows filtered")
        print(f"✅ Removed invalid target values: {filtered_count} rows filtered")
        
        if len(y) == 0:
            logger.error("No valid target values found")
            print("❌ No valid target values found")
            return
        
        # Double-check for NaN in y_train after split
        nan_count = np.sum(np.isnan(y))
        inf_count = np.sum(np.isinf(y))
        logger.info(f"Data quality check: NaN={nan_count}, Inf={inf_count}")
        print(f"   NaN in y: {nan_count}, Inf in y: {inf_count}")
        
        # Split data
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )
        
        # Scale features
        X_train_scaled, X_test_scaled, scaler = scale_features(X_train, X_test)
        
        logger.info(f"Data split: Training={len(X_train)}, Testing={len(X_test)}")
        print(f"\n📈 Data split:")
        print(f"   Training: {len(X_train)} samples")
        print(f"   Testing: {len(X_test)} samples")
        
        # Train model
        model = train_model(X_train_scaled, y_train)
        
        # Evaluate
        metrics = evaluate_model(model, X_test_scaled, y_test)
        
        # Save model
        model_path = '../models/delivery_model.pkl'
        save_model(model, scaler, feature_names, model_path)
        
        # Save metrics to JSON (Dynamic Metrics)
        metrics_path = '../models/model_metrics.json'
        os.makedirs(os.path.dirname(metrics_path), exist_ok=True)
        with open(metrics_path, 'w') as f:
            json.dump(metrics, f, indent=2)
        logger.info(f"Metrics saved to {metrics_path}")
        
        logger.info(f"Training complete! R²={metrics['r2_score']:.4f}, MAE={metrics['mae']:.3f}")
        print(f"\n✅ Training complete!")
        return model, scaler, feature_names, metrics
    
    except Exception as e:
        logger.error(f"Training failed: {str(e)}", exc_info=True)
        print(f"❌ Training failed: {e}")
        raise


if __name__ == '__main__':
    main()
