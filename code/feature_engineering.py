"""
Feature Engineering Module - Shipping Intelligence
Transforms raw data into ML-ready features
"""

import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler


def load_dataset(filepath, nrows=None):
    """Load dataset with error handling"""
    try:
        df = pd.read_csv(filepath, nrows=nrows)
        print(f"✅ Loaded {filepath}: {len(df)} rows, {len(df.columns)} columns")
        return df
    except Exception as e:
        print(f"❌ Error loading {filepath}: {e}")
        return None


def clean_data(df):
    """Clean and preprocess raw data"""
    df = df.copy()
    
    # Remove duplicates
    df = df.drop_duplicates()
    
    # Handle missing values
    numeric_cols = df.select_dtypes(include=[np.number]).columns
    for col in numeric_cols:
        if df[col].isnull().sum() > 0:
            df[col] = df[col].fillna(df[col].median())
    
    # Remove outliers (delivery time > 500 hours)
    if 'delivery_time_hours' in df.columns:
        df = df[df['delivery_time_hours'] < 500]
    
    print(f"✅ Cleaned data: {len(df)} rows remaining")
    return df


def engineer_features(df):
    """Create 7 core features for ML model"""
    df = df.copy()
    
    # Convert target column to delivery_time_hours (consistent across all datasets)
    # Amazon dataset: delivery_time_minutes (in minutes)
    if 'delivery_time_minutes' in df.columns and 'delivery_time_hours' not in df.columns:
        df['delivery_time_hours'] = df['delivery_time_minutes'] / 60.0
    
    # Supply Chain dataset: lead_time_days (convert to hours for consistency)
    elif 'lead_time_days' in df.columns and 'delivery_time_hours' not in df.columns:
        df['delivery_time_hours'] = df['lead_time_days'] * 24.0
    
    # Fallback: use loading_unloading_time if available
    elif 'loading_unloading_time' in df.columns and 'delivery_time_hours' not in df.columns:
        df['delivery_time_hours'] = df['loading_unloading_time']
    
    # Feature 1: Distance
    if 'distance_km' not in df.columns:
        # Try alternative column names
        for col in ['route_distance', 'distance', 'km']:
            if col in df.columns:
                df['distance_km'] = df[col]
                break
        else:
            df['distance_km'] = 1000  # default
    
    # Feature 2: Traffic/Congestion
    if 'traffic_density' not in df.columns:
        for col in ['congestion_score', 'traffic_level', 'congestion', 'traffic_congestion_level', 'port_congestion_level']:
            if col in df.columns:
                df['traffic_density'] = df[col].clip(0, 10)
                break
        else:
            df['traffic_density'] = 5
    
    # Feature 3: Package Weight
    if 'package_weight_kg' not in df.columns:
        for col in ['weight', 'package_weight', 'weight_kg']:
            if col in df.columns:
                df['package_weight_kg'] = df[col]
                break
        else:
            df['package_weight_kg'] = 10
    
    # Feature 4: Number of Stops
    if 'number_of_stops' not in df.columns:
        for col in ['stops', 'delivery_stops', 'num_stops']:
            if col in df.columns:
                df['number_of_stops'] = df[col].astype(int)
                break
        else:
            # Estimate from operations hours
            if 'operations_hours' in df.columns:
                df['number_of_stops'] = (df['operations_hours'] / 2).astype(int) + 1
            else:
                df['number_of_stops'] = 3
    
    # Feature 5: Weather Encoding
    if 'weather_encoded' not in df.columns:
        weather_map = {
            'clear': 0, 'sunny': 0, 'partly_cloudy': 1, 'cloudy': 1,
            'rainy': 2, 'rain': 2, 'stormy': 3, 'storm': 3
        }
        for col in df.columns:
            if 'weather' in col.lower():
                df['weather_encoded'] = df[col].astype(str).str.lower().map(weather_map).fillna(0).astype(int)
                break
        else:
            df['weather_encoded'] = 0
    
    # Feature 6: Vehicle Type Encoding
    if 'vehicle_encoded' not in df.columns:
        vehicle_map = {
            'air': 0, 'aircraft': 0, 'plane': 0,
            'truck': 1, 'road': 1, 'car': 1,
            'rail': 2, 'train': 2,
            'sea': 3, 'ship': 3, 'maritime': 3
        }
        for col in df.columns:
            if 'transport' in col.lower() or 'vehicle' in col.lower():
                df['vehicle_encoded'] = df[col].astype(str).str.lower().map(vehicle_map).fillna(1).astype(int)
                break
        else:
            df['vehicle_encoded'] = 1
    
    # Feature 7: Time Encoding (normalized month)
    if 'time_encoded' not in df.columns:
        for col in df.columns:
            if 'month' in col.lower() or 'time' in col.lower():
                try:
                    month_val = pd.to_numeric(df[col], errors='coerce')
                    if month_val.notna().sum() > 0:  # Has valid numeric values
                        if month_val.max() > 12:
                            df['time_encoded'] = (month_val % 12) / 12.0
                        else:
                            df['time_encoded'] = month_val / 12.0
                        break
                except:
                    continue
        else:
            df['time_encoded'] = 0.5
    
    # Target variable
    if 'delivery_time_hours' not in df.columns:
        for col in df.columns:
            if 'delivery' in col.lower() and 'hours' in col.lower():
                df['delivery_time_hours'] = df[col]
                break
            elif 'delivery_time' in col.lower():
                df['delivery_time_hours'] = df[col]
                break
    
    print("✅ Features engineered")
    return df


def prepare_features(df):
    """Prepare final feature matrix"""
    feature_columns = [
        'distance_km',
        'traffic_density',
        'package_weight_kg',
        'number_of_stops',
        'weather_encoded',
        'vehicle_encoded',
        'time_encoded'
    ]
    
    # Ensure all features exist
    for col in feature_columns:
        if col not in df.columns:
            df[col] = 0
    
    X = df[feature_columns].values.astype(float)
    
    # Handle any remaining NaN or inf values
    X = np.nan_to_num(X, nan=0.0, posinf=100.0, neginf=0.0)
    
    print(f"✅ Feature matrix prepared: {X.shape}")
    return X, feature_columns


def scale_features(X_train, X_test=None):
    """Scale features using StandardScaler"""
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    
    if X_test is not None:
        X_test_scaled = scaler.transform(X_test)
        print(f"✅ Features scaled (train: {X_train_scaled.shape}, test: {X_test_scaled.shape})")
        return X_train_scaled, X_test_scaled, scaler
    
    print(f"✅ Features scaled: {X_train_scaled.shape}")
    return X_train_scaled, scaler


if __name__ == '__main__':
    # Test
    df = load_dataset('../data/amazon_delivery_dataset.csv', nrows=1000)
    df = clean_data(df)
    df = engineer_features(df)
    X, cols = prepare_features(df)
    print(f"\n✅ Feature engineering complete")
    print(f"   Columns: {cols}")
    print(f"   Shape: {X.shape}")
