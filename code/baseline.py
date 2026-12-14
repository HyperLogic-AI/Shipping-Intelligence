"""
Baseline Models - Shipping Intelligence
Simple baselines for comparison
"""

import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.tree import DecisionTreeRegressor
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import r2_score, mean_absolute_error


def train_baselines(X_train, X_test, y_train, y_test):
    """Train multiple baseline models"""
    
    results = {}
    
    # Baseline 1: Linear Regression
    print("\n📊 Training Baseline Models...")
    
    lr = LinearRegression()
    lr.fit(X_train, y_train)
    lr_pred = lr.predict(X_test)
    results['linear_regression'] = {
        'r2': r2_score(y_test, lr_pred),
        'mae': mean_absolute_error(y_test, lr_pred),
        'model': lr
    }
    print(f"   ✅ Linear Regression - R²: {results['linear_regression']['r2']:.4f}")
    
    # Baseline 2: Decision Tree
    dt = DecisionTreeRegressor(max_depth=10, random_state=42)
    dt.fit(X_train, y_train)
    dt_pred = dt.predict(X_test)
    results['decision_tree'] = {
        'r2': r2_score(y_test, dt_pred),
        'mae': mean_absolute_error(y_test, dt_pred),
        'model': dt
    }
    print(f"   ✅ Decision Tree - R²: {results['decision_tree']['r2']:.4f}")
    
    # Baseline 3: Random Forest
    rf = RandomForestRegressor(n_estimators=100, max_depth=10, random_state=42)
    rf.fit(X_train, y_train)
    rf_pred = rf.predict(X_test)
    results['random_forest'] = {
        'r2': r2_score(y_test, rf_pred),
        'mae': mean_absolute_error(y_test, rf_pred),
        'model': rf
    }
    print(f"   ✅ Random Forest - R²: {results['random_forest']['r2']:.4f}")
    
    # Baseline 4: Mean predictor
    mean_pred = np.full_like(y_test, y_train.mean(), dtype=float)
    results['mean_baseline'] = {
        'r2': r2_score(y_test, mean_pred),
        'mae': mean_absolute_error(y_test, mean_pred),
        'model': None
    }
    print(f"   ✅ Mean Baseline - R²: {results['mean_baseline']['r2']:.4f}")
    
    return results


if __name__ == '__main__':
    print("Baseline models module ready")
