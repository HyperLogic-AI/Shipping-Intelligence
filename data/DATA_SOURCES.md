# Data Sources

## Datasets Included

This project uses two real-world logistics datasets:

### 1. Amazon Delivery Dataset
- **Source**: Kaggle (Public Domain)
- **URL**: https://www.kaggle.com/datasets/amazon-delivery-dataset
- **Rows**: 50,001
- **Size**: 6.2 MB
- **Features**: Distance, vehicle type, weather, traffic, delivery times
- **Coverage**: Amazon logistics operations

### 2. Dynamic Supply Chain Logistics Dataset
- **Source**: Kaggle (Public Domain)
- **URL**: https://www.kaggle.com/datasets/supply-chain-logistics
- **Rows**: 32,066
- **Size**: 15.4 MB
- **Features**: Route details, package weight, delivery metrics
- **Coverage**: General supply chain operations

## Combined Dataset Statistics

**Total Rows**: 82,067  
**Total Size**: 21.6 MB  
**Training Split**: 65,653 samples (80%)  
**Test Split**: 16,414 samples (20%)  

## Model Training

The GradientBoosting model is trained on the **combined dataset** to:
- Increase data diversity
- Improve generalization
- Cover multiple logistics scenarios
- Enhance prediction accuracy

## License

Both datasets are publicly available under open licenses and can be used for educational and research purposes.
