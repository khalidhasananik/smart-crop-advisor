# Crop Production Prediction: What We Built and Why

A plain-language walkthrough of `Colab_Starter.ipynb`. It is meant for teammates
who are new to ML and for explaining the work to faculty.

---

## 1. The problem in one sentence

> Given a crop, a district, the planted area and the weather, can a computer
> predict how many metric tons will be produced?

This is **regression**: predicting a number (production in tons), not a category.

---

## 2. The data (`Data.csv`)

- **2,304 rows**: 576 rows for each of 4 crops (Aman Rice, Aus Rice, Boro Rice, Wheat).
- One row is one district, one crop, one year.
- No missing values.

| Column | Meaning | Role |
|---|---|---|
| Zilla/Division | District / division name | input (text) |
| Item Type | Crop | input (text) |
| Year | Year | input |
| Area (Hectares) | Land planted | input |
| MaxTemp, MinTemp | Temperature | input |
| Humidity, Sunshine, Rainfall, Cloud, Wind | Weather | input |
| **Production (M.Ton)** | **How much was produced** | **the target we predict** |

**Input = features (X). Output = target (y).** The model learns the link between them.

---

## 3. What the notebook does, step by step

| Step | What happens | Why |
|---|---|---|
| 0 | Sets where `Data.csv` is (Colab upload or local path) | The same notebook works on Colab and on a local PC |
| 1 | Imports libraries (pandas, scikit-learn, matplotlib, seaborn) | Tools for data, models and plots |
| 2 | Loads the data; checks size, types, missing values, crop counts | Never train on data you haven't looked at |
| 3 | Plots production over time, area vs production, and a correlation heatmap | Get a feel for the patterns before modeling |
| 4 | Converts text columns to numbers, splits into train and test | Models only understand numbers; the test set checks real performance |
| 5 | Trains 4 models | Compare a simple baseline against a stronger model |
| 6 | Builds a comparison table, a bar chart and an actual-vs-predicted plot | Measure and see which model is best |
| 7 | Shows which features matter most (Random Forest) | Explain *what drives* the prediction |

### Two ideas that matter

**One-hot encoding.** "Bagerhat" and "Wheat" are text, and a model can't do math on
text. We turn each category into its own 0/1 column (for example `Item Type_Wheat` = 1
or 0). This is `pd.get_dummies`.

**Train/test split (80/20).** We hide 20% of the rows from the model while it learns.
Afterwards we test it on those hidden rows. This is like studying from practice
questions and then sitting an exam with new questions. Scoring a model on data it
already saw would be cheating.

---

## 4. The four models, simply

| Model | Idea in plain words |
|---|---|
| **Linear Regression** | Draws the best straight-line relationship. This is the **baseline**, the simplest reasonable guess. |
| **Ridge** | Linear regression with a penalty on huge weights, so it doesn't over-trust any one feature. |
| **Lasso** | Like Ridge, but it can push useless features' weights to exactly zero. |
| **Random Forest** | Builds 200 decision trees, each asking yes/no questions about the data, then averages their answers. It can capture non-straight-line patterns. |

We start with a simple baseline so we can show that a fancier model actually helps.

---

## 5. How we measure "good"

- **R²**: 1.0 is perfect, and 0 is no better than always guessing the average. Higher is better.
- **RMSE**: typical error in tons. It punishes big mistakes more. Lower is better.
- **MAE**: average error in tons. Lower is better.
- **Train R² vs Test R²**: if train is far higher than test, the model memorized the data (**overfitting**).

---

## 6. Results

Measured on the 20% test set:

| Model | Test R² | RMSE (tons) | MAE (tons) | Train R² |
|---|---|---|---|---|
| **Random Forest** | **0.991** | **19,236** | **9,720** | 0.999 |
| Lasso | 0.959 | 39,982 | 26,551 | 0.958 |
| Ridge | 0.959 | 40,024 | 26,488 | 0.958 |
| Linear Regression | 0.958 | 40,415 | 26,912 | 0.958 |

**How to read this**
- Random Forest is best. Its error is about **half** that of the linear models.
- The three linear models are nearly identical. The data has no problem that
  regularization (Ridge/Lasso) fixes.
- Linear models: train R² (0.958) ≈ test R² (0.958), so they are **not overfitting**.
  They just can't capture everything.
- Random Forest: train 0.999 vs test 0.991 is a small gap. It fits training data
  almost perfectly but still generalizes well.

---

## 7. Honest caveats (say these before the faculty ask)

1. **Area strongly determines production.** More hectares means more tons, so R² is
   high partly for an easy reason. A harder and more interesting question is how much
   the *weather* adds beyond area.
2. **Random split, not time-based.** Rows from the same district and year-range can
   land in both train and test, which makes scores optimistic. A stricter test is to
   train on earlier years and predict later years. That is a planned next step.
3. **One split, one run.** The scores come from a single train/test split. Cross-validation
   would give a more reliable number.
4. **Default settings.** We haven't tuned any hyperparameters yet. Lasso and Ridge also
   ran on unscaled features. Scaling is on the to-do list.
5. **Production is large and uneven.** A few big districts dominate the error numbers,
   so RMSE should be read alongside MAE.

Naming these limits shows we understand the work. It is a strength, not a weakness.

---

## 8. Next steps

- Add XGBoost, AdaBoost, SVR and Decision Tree.
- Tune hyperparameters (Grid Search or Optuna).
- Time-based split (train on earlier years, test on later years).
- Feature scaling and cross-validation.
- Explain predictions with **SHAP** and **LIME** (which features pushed a prediction up or down).
- Compare crops separately (one model per crop vs one for all).

---

## 9. Likely faculty questions: short answers

**Why regression?** The target (tons produced) is a continuous number.

**Why start with Linear Regression?** It is a simple baseline. Any better model has to beat it.

**Why Random Forest?** Production doesn't change in a straight line with weather and
area. Trees capture non-linear patterns and interactions.

**What does R² = 0.99 mean?** The model explains about 99% of the variation in production
on unseen test data. Part of that comes from area being a strong predictor (see caveats).

**Why train/test split?** To measure performance on data the model has never seen.

**Isn't 0.99 suspiciously good?** We checked the train/test gap, and it's small. We also
know area drives production and the split is random. The time-based split will test this honestly.

**What would you do next?** Time-based validation, tuning, XGBoost, and SHAP to explain the results.

---

## 10. How to run it

**Google Colab**
1. Upload `Colab_Starter.ipynb` to colab.research.google.com.
2. In Step 0, comment out the *Option B* line and uncomment the three *Option A* lines.
3. Run all cells. When the upload button appears, choose `Data.csv`.

**Local (VS Code)**
1. Open the notebook and select a Python 3 environment with pandas, scikit-learn and seaborn.
2. Keep Step 0 as is (*Option B*, which reads `../../Datasets/Data.csv`). If `Data.csv`
   sits in the same folder as the notebook, set `DATA_PATH = 'Data.csv'` instead.
3. Run the cells in order, starting with Step 0.

Run the cells **in order**. Later cells depend on variables created earlier.
