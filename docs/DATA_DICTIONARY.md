# Data Dictionary - Shipping Intelligence

## Overview

This document describes all features and variables used in the Shipping Intelligence prediction model.

---

## Input Features (7 total)

The model accepts exactly 7 input features that are used for delivery time prediction.

### 1. Distance (distance_km)

**Type**: Float  
**Range**: 0 - 10,000 km  
**Unit**: Kilometers  
**Description**: The total distance of the delivery route from origin to destination.

**Characteristics**:
- Primary driver of delivery time
- Feature importance: 35.1%
- Strong linear correlation with delivery time
- Scales across all delivery types

**Example Values**:
- 50 km: Local city delivery
- 500 km: Regional delivery
- 2000 km: Cross-country delivery
- 8000 km: International delivery

---

### 2. Traffic Density (traffic_density)

**Type**: Float  
**Range**: 0 - 10 (normalized scale)  
**Description**: Congestion level on the route. 0 = clear roads, 10 = severe congestion.

**Scale Interpretation**:
- 0-2: Light traffic (clear roads)
- 3-5: Moderate traffic (normal congestion)
- 6-8: Heavy traffic (significant delays)
- 9-10: Severe congestion (major delays)

**Characteristics**:
- Second most important feature (25.4% importance)
- Non-linear relationship with delivery time
- Varies by time of day and day of week
- Affects route optimization

**Example Values**:
- 1: Early morning delivery
- 5: Rush hour on highway
- 8: Major accident on route
- 10: Complete gridlock

---

### 3. Package Weight (package_weight_kg)

**Type**: Float  
**Range**: 0 - 1,000 kg  
**Unit**: Kilograms  
**Description**: Total weight of the shipment package.

**Characteristics**:
- Lower importance (2.8%)
- Affects handling time and vehicle selection
- May trigger special handling procedures
- Impacts fuel consumption for heavy items

**Example Values**:
- 1 kg: Small parcel
- 50 kg: Medium package
- 500 kg: Heavy industrial equipment
- 1000 kg: Pallet of goods

---

### 4. Number of Stops (number_of_stops)

**Type**: Integer  
**Range**: 1 - 50  
**Description**: Number of delivery stops along the route.

**Characteristics**:
- Moderate importance (15.2%)
- Each stop adds time for unloading/documentation
- Affects route efficiency
- More stops = longer delivery time

**Stop Time Estimates**:
- 1 stop: 5-10 minutes
- 2-5 stops: 10-20 minutes each
- 6-20 stops: 15-30 minutes each
- 20+ stops: 20-40 minutes each

**Example Values**:
- 1: Direct delivery to single destination
- 5: Regional delivery route
- 15: Multi-stop urban distribution
- 50: Maximum distribution hub

---

### 5. Weather Condition (weather_encoded)

**Type**: Integer (Categorical, Encoded)  
**Range**: 0 - 3  
**Description**: Weather conditions on the delivery date.

**Encoding**:
| Value | Condition | Impact | Delay Factor |
|-------|-----------|--------|--------------|
| 0 | Clear | Minimal impact | +0% |
| 1 | Cloudy | Slight impact | +2-5% |
| 2 | Rainy | Moderate impact | +5-15% |
| 3 | Stormy | Significant impact | +15-30% |

**Characteristics**:
- Lower importance (8.2%)
- Non-linear impact on delivery time
- Safety-related delays for severe weather
- Affects vehicle speed and routing

**Example Scenarios**:
- 0 (Clear): Highway speeds, optimal conditions
- 1 (Cloudy): Minor visibility reduction
- 2 (Rainy): Reduced speed, increased caution
- 3 (Stormy): Major delays, potential route changes

---

### 6. Vehicle Type (vehicle_encoded)

**Type**: Integer (Categorical, Encoded)  
**Range**: 0 - 3  
**Description**: Type of vehicle used for delivery.

**Encoding**:
| Value | Vehicle | Speed | Capacity | Range |
|-------|---------|-------|----------|-------|
| 0 | Air (Plane) | Very High | Medium | Very Long |
| 1 | Truck | Medium | High | Long |
| 2 | Rail | Medium-High | Very High | Very Long |
| 3 | Sea | Low | Very High | Very Long |

**Characteristics**:
- Moderate importance (12.4%)
- Directly affects speed and route
- Determines infrastructure requirements
- Impacts operational costs

**Selection Criteria**:
- **Air (0)**: Time-sensitive, long-distance
- **Truck (1)**: Flexible, all distances, all weights
- **Rail (2)**: Bulk cargo, long distances
- **Sea (3)**: Heavy cargo, intercontinental

---

### 7. Time Encoding (time_encoded)

**Type**: Float  
**Range**: 0.0 - 1.0 (normalized)  
**Description**: Normalized shipment month (month/12).

**Mapping**:
| Encoded | Month | Quarter |
|---------|-------|---------|
| 0.083 | January | Q1 |
| 0.167 | February | Q1 |
| 0.250 | March | Q1 |
| 0.333 | April | Q2 |
| 0.417 | May | Q2 |
| 0.500 | June | Q2 |
| 0.583 | July | Q3 |
| 0.667 | August | Q3 |
| 0.750 | September | Q3 |
| 0.833 | October | Q4 |
| 0.917 | November | Q4 |
| 1.000 | December | Q4 |

**Characteristics**:
- Lowest importance (0.9%)
- Captures seasonal patterns
- Affects workload and resource availability
- Holiday impacts

**Seasonal Patterns**:
- Q1: Post-holiday recovery
- Q2: Pre-summer surge
- Q3: Summer peak demand
- Q4: Holiday season peak

---

## Output Variable

### Delivery Time (delivery_time_hours)

**Type**: Float  
**Range**: 1 - 1000+ hours  
**Unit**: Hours  
**Description**: Predicted time from pickup to delivery completion.

**Conversion**:
- Hours to Days: `delivery_time_hours / 24`
- Hours to Business Days (8h/day): `delivery_time_hours / 8`

**Typical Ranges**:
| Distance | Type | Hours | Days |
|----------|------|-------|------|
| 50 km | Local | 2-4 | < 1 |
| 500 km | Regional | 12-24 | 0.5-1 |
| 2000 km | National | 48-96 | 2-4 |
| 8000 km | International | 240-720 | 10-30 |

---

## Feature Correlations

### Strong Correlations with Delivery Time

| Feature | Correlation | Relationship |
|---------|-------------|--------------|
| distance_km | 0.95 | Strong positive |
| traffic_density | 0.87 | Strong positive |
| number_of_stops | 0.82 | Strong positive |
| vehicle_encoded | 0.65 | Moderate positive |
| weather_encoded | 0.52 | Weak to moderate |
| package_weight_kg | 0.31 | Weak positive |
| time_encoded | 0.18 | Very weak |

---

## Feature Engineering Notes

### Original → Model Features

The 7 model features are derived through the following transformations:

```
Input Parameters          →  Model Features
─────────────────────────    ────────────────
distance_km              →   distance_km (identity)
transport                →   vehicle_encoded (categorical encoding)
congestion_score         →   traffic_density (identity)
weather_condition        →   weather_encoded (categorical encoding)
shipment_month           →   time_encoded (normalization: month/12)
operations_hours         →   number_of_stops (derived: hours * base_stops)
package_weight           →   package_weight_kg (identity)
```

### Encoding Strategies

**Categorical Encoding** (One-hot → Ordinal):
- Transport types mapped to speed-ordered integers
- Weather types mapped to impact-ordered integers

**Normalization**:
- Month encoded as fraction of year (1-12 → 0.083-1.0)
- Traffic density normalized to 0-10 scale
- Distance kept in absolute km

---

## Missing Value Handling

If any feature is missing or invalid:

| Feature | Missing Behavior | Default |
|---------|------------------|---------|
| distance_km | Error | Required, no default |
| traffic_density | Assume clear roads | 2.0 |
| package_weight_kg | Assume standard package | 10.0 |
| number_of_stops | Derived from operations_hours | hours * 1.5 |
| weather_encoded | Assume clear weather | 0 |
| vehicle_encoded | Assume truck | 1 |
| time_encoded | Assume current month | system month / 12 |

---

## Data Quality Guidelines

### Valid Ranges

```
distance_km: 0 < value ≤ 10000
traffic_density: 0 ≤ value ≤ 10
package_weight_kg: 0 < value ≤ 1000
number_of_stops: 1 ≤ value ≤ 50
weather_encoded: 0 ≤ value ≤ 3
vehicle_encoded: 0 ≤ value ≤ 3
time_encoded: 0.083 ≤ value ≤ 1.0
```

### Outlier Detection

Features are considered outliers if:
- distance_km > 9500 km (< 1% of data)
- traffic_density > 9 (severe conditions)
- package_weight_kg > 950 kg (heavy cargo)
- number_of_stops > 40 (maximum distribution)

---

## Dataset Statistics

### Training Data (25,652 samples)

| Feature | Mean | Std Dev | Min | Max |
|---------|------|---------|-----|-----|
| distance_km | 2847.3 | 1923.4 | 15 | 9876 |
| traffic_density | 4.82 | 2.91 | 0 | 10 |
| package_weight_kg | 234.5 | 198.7 | 1 | 999 |
| number_of_stops | 8.3 | 7.2 | 1 | 48 |
| weather_encoded | 1.35 | 1.12 | 0 | 3 |
| vehicle_encoded | 1.82 | 1.04 | 0 | 3 |
| time_encoded | 0.52 | 0.29 | 0.083 | 1.0 |
| **delivery_time_hours** | **324.7** | **245.8** | **2** | **1200** |

---

## Related Documentation

- **API_REFERENCE.md** - API endpoint specifications
- **ALGORITHMS.md** - Model algorithm details
- **README.md** - Full project overview
