# UrbanEstate AI Project Report

## 1. Title

**UrbanEstate AI: Housing Price Prediction Using Ridge Regression**

## 2. Abstract

This project develops a professional housing price prediction system for semester evaluation. The solution estimates residential property prices from structural, neighborhood, and socio-economic attributes. Because an external dataset was not available, a realistic synthetic dataset was designed and generated with 1,200 observations. The prediction model uses ridge regression with standardized features and a train-test split for evaluation. The final system is presented through an interactive web dashboard that allows users to enter property details, generate estimated market prices, inspect comparable properties, and analyze housing trends across neighborhoods.

## 3. Objectives

1. Build a complete end-to-end housing price prediction project.
2. Generate a realistic housing dataset with meaningful features.
3. Train and evaluate a machine learning model for price estimation.
4. Present the solution with a professional user interface.
5. Demonstrate analytical understanding through metrics and visualizations.

## 4. Problem Statement

Housing prices depend on multiple variables such as area, location, accessibility, neighborhood quality, and local income levels. Manual valuation can be inconsistent and time-consuming. The goal of this project is to build a system that predicts property prices based on selected attributes and supports decision-making through analytics.

## 5. Dataset Design

Since a public dataset was not supplied, a synthetic dataset was generated to simulate a real residential market. The dataset contains 1,200 records and the following attributes:

- `area`
- `bedrooms`
- `bathrooms`
- `age`
- `distanceToMetro`
- `schoolRating`
- `crimeIndex`
- `lotSize`
- `garageSpaces`
- `localIncome`
- `energyScore`
- `neighborhood`
- `propertyType`
- `price`

The generated data includes structured behavior:

- Premium neighborhoods increase expected price.
- Better school ratings increase value.
- Higher crime and larger metro distance reduce value.
- Larger area, more bathrooms, and higher income levels increase price.
- Property type contributes an additional premium or discount.
- Random noise is added to avoid unrealistic perfect linearity.

## 6. Methodology

### 6.1 Preprocessing

- Numerical feature extraction
- Standardization using z-score normalization
- Train-test split with 80% training data and 20% testing data

### 6.2 Model Selection

Ridge regression was selected because:

- It is suitable for continuous-value prediction.
- It handles multiple correlated numerical features effectively.
- Regularization improves generalization and reduces instability.

### 6.3 Training Logic

The model is trained using the closed-form ridge regression equation:

`B = (X^T X + lambda I)^-1 X^T y`

This project implements the underlying linear algebra directly in JavaScript, including matrix transpose, multiplication, and inversion.

## 7. Evaluation Metrics

The following evaluation metrics are shown in the dashboard:

- **R² Score**: explains how well the model fits the data
- **MAE**: average absolute prediction error
- **RMSE**: root mean squared error

The dashboard also includes:

- Actual vs predicted scatter plot
- Feature impact chart
- Neighborhood average price chart
- Comparable listing retrieval

## 8. User Interface

The frontend was designed as a professional analytics dashboard with:

- Strong hero section and project branding
- Live prediction form
- Market summary cards
- Validation visualizations
- Dataset preview tables
- Comparable property recommendations

The interface is responsive for both desktop and mobile screens.

## 9. Conclusion

UrbanEstate AI demonstrates a complete machine learning workflow from data creation to deployment-ready visualization. The project is suitable for academic presentation because it combines data engineering, regression modeling, evaluation, and professional interface design in one coherent system.

## 10. Future Enhancements

Possible future improvements include:

1. Replace synthetic data with a real housing dataset.
2. Compare multiple algorithms such as Random Forest and XGBoost.
3. Add map-based visualizations.
4. Deploy the dashboard online.
5. Introduce user authentication and property history tracking.

## 11. Viva Questions Preparation

1. Why was ridge regression selected instead of plain linear regression?
2. Why was feature scaling required before training?
3. How does neighborhood quality affect housing prices?
4. Why is MAE easier to interpret than RMSE?
5. What limitations come from using a synthetic dataset?
