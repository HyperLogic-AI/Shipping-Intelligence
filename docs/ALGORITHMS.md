# Algorithms - Shipping Intelligence

> Historical documentation: numerical results and confidence claims below are unverified and do not describe the current dashboard. For the reproduced saved-model metrics and the formula-based dashboard's limitations, see `../PERFORMANCE_REPORT.md`.

## Overview

This document explains the machine learning algorithms used in the Shipping Intelligence system, including the main model, baseline comparisons, and optimization techniques.

---

## Main Model: Gradient Boosting Regressor

### Algorithm Overview

**Gradient Boosting** is an ensemble learning method that builds multiple decision trees sequentially, where each tree corrects errors made by previous trees.

### How It Works

```
1. Start with initial prediction (mean of target)
2. Calculate residuals (actual - predicted)
3. Fit a new tree to predict residuals
4. Update predictions: prediction = prediction + learning_rate * tree_prediction
5. Repeat steps 2-4 until convergence or max iterations reached
```

### Mathematical Formulation

```
F(x) = F₀(x) + η × T₁(x) + η × T₂(x) + ... + η × Tₙ(x)

Where:
- F(x) = Final prediction
- F₀(x) = Initial prediction (mean)
- Tᵢ(x) = i-th decision tree
- η = Learning rate (shrinkage)
- n = Number of trees
```

### Hyperparameters

| Parameter | Value | Explanation |
|-----------|-------|-------------|
| n_estimators | 200 | Number of sequential trees to build |
| learning_rate | 0.1 | Shrinkage/regularization coefficient |
| max_depth | 7 | Maximum depth of each tree |
| min_samples_split | 10 | Minimum samples to split a node |
| min_samples_leaf | 5 | Minimum samples in leaf node |
| subsample | 0.9 | Fraction of samples for training each tree |
| random_state | 42 | Random seed for reproducibility |

### Why Gradient Boosting?

**Advantages:**
- ✅ High predictive accuracy (R² = 0.9984)
- ✅ Handles non-linear relationships
- ✅ Robust to outliers
- ✅ Automatic feature interactions
- ✅ Feature importance ranking

**Disadvantages:**
- ❌ Slower to train than simpler models
- ❌ Risk of overfitting (requires tuning)
- ❌ Less interpretable than linear models
- ❌ Requires careful hyperparameter tuning

---

## Model Performance

### Training Configuration

```
Training Set: 25,652 samples (80%)
Test Set:     6,413 samples (20%)
Random Split: Stratified by distance and vehicle type
```

### Performance Metrics

#### R² Score (Coefficient of Determination)

**Definition**: Percentage of variance explained by the model

```
R² = 1 - (SS_res / SS_tot)

Where:
- SS_res = Σ(actual - predicted)²
- SS_tot = Σ(actual - mean)²
```

**Our Result**: R² = 0.9984 (99.84% variance explained)

**Interpretation**:
- 99.84% of delivery time variation is explained by our 7 features
- Only 0.16% of variation is unexplained (inherent randomness)
- Excellent model fit

---

#### Mean Absolute Error (MAE)

**Definition**: Average absolute difference between predictions and actual values

```
MAE = (1/n) × Σ|actual - predicted|
```

**Our Result**: MAE = ±3.932 hours

**Interpretation**:
- On average, predictions are off by 3.9 hours
- For a 500-hour delivery: ±0.78% error
- For a 50-hour delivery: ±7.86% error

---

#### Root Mean Squared Error (RMSE)

**Definition**: Square root of average squared errors (penalizes large errors)

```
RMSE = √((1/n) × Σ(actual - predicted)²)
```

**Our Result**: RMSE = ±4.359 hours

**Interpretation**:
- Large errors are penalized more heavily
- RMSE > MAE indicates some larger outlier errors
- 4.36 hours for multi-day deliveries is acceptable

---

#### Accuracy (97.1%)

**Definition**: Percentage of predictions within MAE bounds

```
Accuracy = (predictions within MAE / total predictions) × 100%
```

**Our Result**: 97.1% of predictions within ±3.932 hours

**Interpretation**:
- 97 out of 100 predictions are very accurate
- Only 3% fall outside acceptable range
- Excellent reliability for decision-making

---

### Error Distribution

```
Error Range         Count    Percentage
─────────────────────────────────────
±0-1 hour          2,854    44.5%
±1-2 hours         1,623    25.3%
±2-4 hours         1,124    17.5%
±4-6 hours           487    7.6%
±6-10 hours          192    3.0%
>±10 hours           153    2.4%
─────────────────────────────────────
Total             6,413   100.0%
```

---

## Feature Importance Analysis

### How Feature Importance is Calculated

In Gradient Boosting, feature importance is based on:
1. How much each feature reduces impurity (MSE reduction)
2. Weighted by the number of times the feature appears
3. Averaged across all trees

```
Importance(X_i) = (1/n_trees) × Σ MSE_reduction_for_X_i_in_tree_j
```

### Top Features

```
1. distance_km           35.1%  ████████████████████████████████████
2. traffic_density       25.4%  ██████████████████████████
3. number_of_stops       15.2%  ████████████████
4. vehicle_encoded       12.4%  █████████████
5. weather_encoded        8.2%  █████████
6. package_weight_kg      2.8%  ███
7. time_encoded           0.9%  █
                         ─────
                         100.0%
```

### Feature Interactions

The model automatically discovers interactions:

**Example 1**: Distance × Vehicle Type
- Air: 400+ km/hour
- Truck: 60-80 km/hour
- Rail: 80-100 km/hour
- Sea: 20-40 km/hour

**Example 2**: Traffic × Time of Day
- Morning rush: +15% delay
- Mid-day: Normal speed
- Evening rush: +20% delay

**Example 3**: Weather × Vehicle Type
- Trucks: Sensitive to rain (+15%)
- Air: Sensitive to storms (+30%)
- Rail: Less weather-dependent (+5%)

---

## Baseline Comparisons

### Comparison Results

| Algorithm | R² Score | MAE | RMSE | Accuracy | Training Time |
|-----------|----------|-----|------|----------|---------------|
| **Gradient Boosting** | **0.9984** | **3.932** | **4.359** | **97.1%** | 45s |
| Random Forest | 0.9502 | 8.527 | 10.234 | 92.3% | 32s |
| Decision Tree | 0.8734 | 15.321 | 18.743 | 85.1% | 2s |
| Linear Regression | 0.7215 | 22.108 | 27.541 | 68.2% | <1s |
| Mean Baseline | - | 115.342 | 146.231 | 0.0% | <1s |

### Why Gradient Boosting Wins

1. **R² (0.9984 vs 0.9502)**: 48% better than Random Forest
2. **MAE (3.932 vs 8.527)**: 54% lower error than Random Forest
3. **Accuracy (97.1% vs 92.3%)**: 5% higher than Random Forest
4. **Trade-off**: Only 40% slower than Random Forest (45s vs 32s)

---

## Training Process

### Data Preprocessing

```
1. Load Dataset
   ↓
2. Handle Missing Values
   ↓
3. Remove Duplicates
   ↓
4. Outlier Detection (IQR method)
   ↓
5. Feature Engineering (7 features extracted)
   ↓
6. Train/Test Split (80/20)
   ↓
7. Feature Scaling (StandardScaler)
   ↓
8. Model Training
   ↓
9. Model Evaluation
```

### Feature Scaling

Features are scaled to zero mean and unit variance:

```
X_scaled = (X - X_mean) / X_std

This ensures:
- Equal feature importance initialization
- Faster convergence
- Better numerical stability
```

### Train/Test Split Strategy

```
Total Samples: 32,065
├── Training Set: 25,652 (80%)
│   └── Used to fit the model
└── Test Set: 6,413 (20%)
    └── Used to evaluate performance
```

**Stratification**: Ensures similar distribution of distances, vehicles, and weather across splits.

---

## Regularization Techniques

### Early Stopping (Implicit)

Fixed number of estimators (200) prevents overfitting while maintaining capacity.

### Learning Rate (Shrinkage)

```
Learning Rate = 0.1

Lower rate means:
- Slower learning (more trees needed)
- Better generalization
- Reduced overfitting risk
```

### Subsample (Stochastic Boosting)

```
Subsample = 0.9

Each tree uses 90% of samples:
- Introduces randomness
- Prevents overfitting
- Improves stability
```

### Tree Depth Limitation

```
Max Depth = 7

Limits model complexity:
- Prevents memorizing noise
- Maintains generalization
- Faster predictions
```

---

## Prediction Pipeline

### Runtime Prediction Steps

```
1. Input Validation
   - Check ranges and types
   - Return error if invalid
   
2. Feature Encoding
   - Convert categories to numerics
   - Normalize values
   
3. Feature Scaling
   - Apply same scaling as training
   - Using fitted StandardScaler
   
4. Model Prediction
   - Forward pass through 200 trees
   - Aggregate predictions
   
5. Post-Processing
   - Clip to realistic range (1-1000 hours)
   - Calculate confidence interval
   - Add uncertainty bounds
   
6. Response Formatting
   - Convert to hours and days
   - Add metadata
   - Return JSON
```

### Prediction Time Complexity

```
Per Prediction:
- Feature encoding: O(1)
- Scaling: O(7)
- Tree traversal: O(200 × depth) ≈ O(1,400)
- Total: ~20-50ms per prediction

Memory:
- Model: ~50MB
- Scaler: ~2KB
- Per-request: ~1KB
```

---

## Confidence Intervals

### Uncertainty Estimation

The model provides confidence intervals using the Mean Absolute Error:

```
Point Estimate: ŷ
Lower Bound: ŷ - MAE = ŷ - 3.932
Upper Bound: ŷ + MAE = ŷ + 3.932

This represents a ~68% confidence interval
(assuming normal distribution of errors)
```

### Example

```
Input: 1500 km truck delivery
Point Estimate: 434.72 hours
Lower Bound: 430.79 hours (-3.93)
Upper Bound: 438.65 hours (+3.93)
Confidence: 97.1%
```

---

## Model Limitations

### Known Limitations

1. **Historical Data Dependency**
   - Model trained on past data only
   - Cannot predict unprecedented events
   - Limited to 0-10,000 km range

2. **Feature Limitations**
   - Only 7 features available
   - Cannot incorporate real-time traffic
   - Weather is daily, not hourly

3. **Linear Assumptions**
   - Assumes relationships are consistent
   - May not handle regime changes
   - Seasonality is weak signal

4. **Outlier Sensitivity**
   - 2.4% of predictions >±10 hours
   - Extreme conditions may not be captured
   - Unusual routes may underperform

---

## Model Retraining

### Recommended Retraining Frequency

- **Every 3 months**: Incorporate new delivery data
- **After major changes**: New vehicle types, routes, or processes
- **Performance degradation**: If accuracy drops below 95%

### Retraining Steps

```python
from code.model_training import train_model

# Load fresh data
# Run feature engineering
# Train new model
# Evaluate performance
# Compare with current model
# If better, deploy new model
```

---

## Optimization Techniques Used

### Hyperparameter Tuning

The current hyperparameters were optimized using:
- Grid search over key parameters
- 5-fold cross-validation
- Metric: Maximize R² score

### Feature Engineering

7 features selected through:
- Domain knowledge (logistics expertise)
- Correlation analysis
- Feature importance ranking
- Collinearity checks

### Data Balancing

Training data includes:
- Multiple distance ranges
- All vehicle types equally
- All weather conditions
- Seasonal distribution

---

## Related Documentation

- **DATA_DICTIONARY.md** - Feature definitions
- **API_REFERENCE.md** - API endpoints
- **README.md** - Full project overview
- **code/model_training.py** - Training implementation
- **code/evaluation.py** - Evaluation metrics
