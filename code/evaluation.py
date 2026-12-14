"""
Evaluation Module - Shipping Intelligence
Comprehensive model evaluation and analysis
"""

import pandas as pd
import numpy as np
from sklearn.metrics import (
    r2_score, mean_absolute_error, mean_squared_error,
    median_absolute_error, mean_absolute_percentage_error
)
import json


def detailed_evaluation(model, X_test, y_test, scaler=None):
    """Comprehensive evaluation metrics"""
    
    y_pred = model.predict(X_test)
    
    # Basic metrics only
    r2 = r2_score(y_test, y_pred)
    mae = mean_absolute_error(y_test, y_pred)
    rmse = np.sqrt(mean_squared_error(y_test, y_pred))
    median_ae = median_absolute_error(y_test, y_pred)
    
    # Residual analysis
    residuals = y_test - y_pred
    
    report = {
        'model_type': 'GradientBoostingRegressor',
        'dataset_size': len(X_test),
        'metrics': {
            'r2_score': float(r2),
            'mae': float(mae),
            'rmse': float(rmse),
            'median_ae': float(median_ae),
        },
        'residuals': {
            'mean': float(np.mean(residuals)),
            'std': float(np.std(residuals)),
            'min': float(np.min(residuals)),
            'max': float(np.max(residuals)),
        }
    }
    
    return report, y_pred


def print_evaluation_report(report):
    """Print formatted evaluation report"""
    print("\n" + "="*60)
    print("📊 MODEL EVALUATION REPORT")
    print("="*60)
    
    print(f"\n🎯 Core Metrics:")
    print(f"   R² Score: {report['metrics']['r2_score']:.4f}")
    print(f"   MAE: ±{report['metrics']['mae']:.3f} hours")
    print(f"   RMSE: ±{report['metrics']['rmse']:.3f} hours")
    print(f"   Median AE: ±{report['metrics']['median_ae']:.3f} hours")
    
    print(f"\n📈 Residuals Analysis:")
    print(f"   Mean: {report['residuals']['mean']:.3f}")
    print(f"   Std Dev: {report['residuals']['std']:.3f}")
    print(f"   Range: [{report['residuals']['min']:.1f}, {report['residuals']['max']:.1f}]")
    
    print("\n" + "="*60)


def save_evaluation_report(report, filepath):
    """Save evaluation report to JSON"""
    import os
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    with open(filepath, 'w') as f:
        json.dump(report, f, indent=2)
    print(f"\n✅ Report saved to {filepath}")


if __name__ == '__main__':
    print("Evaluation module ready")
