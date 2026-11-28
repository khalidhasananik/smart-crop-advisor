# Meeting 3: Honest Evaluation

A plain-language walkthrough of `Meeting03_Honest_Evaluation.ipynb`. Read it
alongside the notebook. It explains what the code does, what the results mean,
what changed since last time (`Colab_Starter.ipynb`) and how to answer faculty
questions.

---

## 1. The story in one paragraph

Last time, Random Forest scored **R² = 0.99**, which looked amazing. This time
we asked whether that score was really good, and found that it wasn't as good
as it looked. A simple formula with **no machine learning at all** gets the same
0.99, because **area does almost all the work**: more land means more tons. So
we changed the question to something harder and more useful: predicting
**yield** (tons per hectare) for **future years**. On that harder problem, our
best model (Random Forest) beats the simple formula, **0.887 vs 0.826**.

This is the most important lesson of the whole project so far. A high score
means nothing until you compare it with a simple baseline on a fair test.

---

## 2. What changed since last time

| | Last time (`Colab_Starter.ipynb`) | This time (`Meeting03_Honest_Evaluation.ipynb`) |
|---|---|---|
| **Data** | All 2,304 rows | Removed 119 rows where the crop wasn't grown or the numbers contradict each other → 2,185 rows |
| **What we predict** | Production (tons) | **Yield (tons per hectare)** |
| **How we test** | Random 80/20 split | **Train on 2013–2019, test on 2020–2021** |
| **Compared against** | Nothing | A **no-ML baseline** (historical average yield) |
| **Models** | Linear Regression, Ridge, Lasso, Random Forest | Linear Regression, **Decision Tree**, Random Forest, **XGBoost** |
| **New analysis** | Feature importance | **Error per crop**: which crops are hard to predict |

Ridge and Lasso were dropped this time. Last meeting they performed the same as
plain Linear Regression, so they add nothing new.

---

## 3. What the notebook does, step by step

| Step | What happens | Why |
|---|---|---|
| 0 | Sets where `Data.csv` is | Same notebook works on Colab and on your PC |
| 1 | Imports libraries and loads the data | Two new imports: `DecisionTreeRegressor`, `XGBRegressor` |
| 2 | Counts rows with Area = 0 or Production = 0, then removes them | Those crops weren't grown, so they're not real harvests |
| 3 | Creates a new column, `Yield = Production / Area` | Yield is what weather actually affects |
| 4 | Splits by year: 2013–2019 train, 2020–2021 test | Predicting the future from the past is the real-world task |
| 5 | Builds the **baseline**: each district's average yield for each crop (from training years only) | Any ML model has to beat this, or it's useless |
| 6 | One-hot encodes district and crop, removes Production from the inputs | Production was used to compute Yield, so keeping it would be cheating |
| 7 | Trains 4 models on yield and compares them with the baseline | Find out which models actually learned something |
| 8 | Converts predicted yield back to production (yield × area) | Lets us compare with last meeting's number |
| 9 | Error per crop + actual-vs-predicted plot | Shows where the model helps and where it doesn't |

---

## 4. The four new ideas

### Idea 1: Data cleaning
116 rows have **Area = 0**: the district simply didn't grow Aus Rice or Wheat that
year. 3 more rows have land planted but zero production, and one zero-area row
even reports 1 ton produced. These are probably typing errors in the source PDFs.
We remove all 119 (116 + 3). Garbage in, garbage out.

### Idea 2: Yield instead of production
`Yield = Production ÷ Area`. A big district produces many tons because it's big,
not because it farmed well. Yield removes the size effect, so the model has to
learn from weather, location and crop instead of just "big area = big number".
We can always get production back with `yield × area`.

### Idea 3: Time-based split
A random split mixes years. The model might train on Bogura 2016 and 2018 and
then get "tested" on Bogura 2017. That's like an exam where you've already seen
the questions from the years before and after. In real life we want to
**predict next year**, so we train on 2013–2019 and test on 2020–2021, which the
model has never seen.

### Idea 4: The common-sense baseline
Before trusting any model, ask how a person with **no computer** would do. They'd
say *"this district usually gets about X tons per hectare for this crop"*. That's
just an average of past years. If a fancy model can't beat this, it's not useful.

---

## 5. The two new models

| Model | Idea in plain words |
|---|---|
| **Decision Tree** | One tree of yes/no questions: "Is it Boro? Is rainfall > 150? Is it Rajshahi?" Very easy to understand, but it tends to **memorize** the training data. |
| **XGBoost** | Builds trees **one after another**. Each new tree focuses on fixing the mistakes of the previous ones ("boosting"). Usually one of the strongest models for table data like ours. |

Random Forest and XGBoost both combine many trees, but differently:
- **Random Forest** builds trees **independently** and **averages** them (like asking 300 people and taking the average answer).
- **XGBoost** builds trees **in sequence**, each one **correcting** the last (like a student fixing mistakes after each practice test).

---

## 6. Results

### The shock: the baseline on production
| | R² on production (2020–2021) |
|---|---|
| No-ML baseline (historical yield × area) | **0.9915** |
| Last time's Random Forest (random split) | 0.991 |

A simple average matches our "amazing" score. So the 0.99 was mostly area, not
machine learning.

### The real test: predicting yield
| Model | Test R² | Test MAE (t/ha) | Train R² |
|---|---|---|---|
| **Random Forest** | **0.887** | **0.244** | 0.989 |
| XGBoost | 0.878 | 0.268 | 0.945 |
| Decision Tree | 0.850 | 0.283 | 1.000 |
| *Baseline (historical average)* | *0.826* | *0.324* | — |
| Linear Regression | 0.789 | 0.393 | 0.783 |

**How to read this**
- **Random Forest wins.** Its average error is 0.244 t/ha vs the baseline's 0.324,
  about **25% smaller**.
- **XGBoost is close behind.** It runs on default-ish settings. Tuning could change the order later.
- **Decision Tree: train R² = 1.000, test 0.850.** Perfect on training data, much
  worse on new data. That's **overfitting**, and it's why we combine many trees.
- **Linear Regression is *worse* than the baseline.** A straight line can't capture
  how each crop reacts differently. Being "ML" doesn't make a model good.
- **R² looks lower than last time (0.89 vs 0.99), but this result is better.**
  It's a harder, fairer question, and we can now prove the model adds value.

### Production, the honest version
Predicted production = predicted yield × area → R² **0.9924** (baseline 0.9915).
The model is still accurate on production, and now we know it beats the simple
formula.

### Error per crop (MAE in t/ha, lower is better)
| Crop | Baseline | Random Forest | Verdict |
|---|---|---|---|
| Aus Rice | 0.484 | **0.136** | Huge improvement |
| Boro Rice | 0.239 | **0.212** | Small improvement |
| Aman Rice | 0.214 | 0.216 | No improvement |
| Wheat | 0.399 | 0.408 | No improvement |

**This sets the plan for next time.** The model's whole advantage comes from Aus
(and a bit of Boro). For Aman and Wheat, it's no better than the historical average.
One likely reason: our weather columns are **yearly averages**, but each crop grows
in a **different season**. Aman grows in the monsoon, while Boro and Wheat grow in
the dry winter. Yearly weather blurs that.

---

## 7. Honest caveats (say these before the faculty ask)

1. **Small test set.** Only 2 test years (473 rows). Results could shift with
   different years. Cross-validation over several years is a planned step.
2. **No tuning yet.** All models use simple settings. XGBoost in particular
   usually improves a lot with tuning.
3. **Weather is yearly, not seasonal.** It's the same weather numbers for all 4
   crops in a district-year. That's the most likely reason Aman and Wheat aren't
   improving.
4. **We dropped 119 rows.** That's correct for predicting yield (no harvest = no
   yield), but the model can't tell you *whether* a district will grow a crop at all.

---

## 8. Next steps

- **Feature engineering:** last year's yield (a strong hint for this year), district
  trends over time, and weather compared with that district's normal ("was it a dry year?").
- **Seasonal weather:** match each crop to the weather of its own growing months.
- **Tuning:** Optuna for Random Forest and XGBoost, with cross-validation over several years.
- **Explainability:** SHAP, to show which weather factors drive yield for each crop.

---

## 9. Likely faculty questions: short answers

**Why did your R² go down from 0.99 to 0.89?**
We changed to a harder and more honest question. 0.99 was on production, where
area alone gives 0.99. On yield, a simple average gets 0.83 and our model gets
0.89, so we can now **prove** the model adds value.

**What is a baseline, and why do you need one?**
The simplest reasonable prediction without ML: the historical average. If a
model can't beat it, there's no point using the model.

**Why split by year instead of randomly?**
Because the real use is predicting a future season. A random split lets the model
see years on both sides of the test year, which makes scores look better than reality.

**Why did you remove rows?**
116 rows had zero area (the crop wasn't grown) and 3 had land planted but zero
production, which are likely data errors.
Yield is undefined when nothing was planted.

**Why does the Decision Tree get train R² = 1.0?**
It grows until it memorizes every training row (overfitting). Random Forest
and XGBoost fix this by combining many trees.

**Why is Linear Regression worse than the baseline?**
It assumes straight-line relationships shared by all crops. Yield depends on
crop-specific, non-linear effects that a straight line can't capture.

**What's the difference between Random Forest and XGBoost?**
Random Forest averages many independent trees. XGBoost builds trees one by one,
and each corrects the previous one's errors.

**Why isn't the model better for Aman and Wheat?**
Our weather data is yearly averages, but those crops grow in specific seasons.
Fixing that is a next step.

---

## 10. How to run it

**Google Colab**
1. Upload `Meeting03_Honest_Evaluation.ipynb` to colab.research.google.com.
2. In Step 0, comment out the *Option B* line and uncomment the three *Option A* lines.
3. Run all cells. When the upload button appears, choose `Data.csv`.
   (XGBoost is already installed on Colab.)

**Local (VS Code)**
1. Open the notebook and select the `cse499` kernel (or any Python environment
   with pandas, scikit-learn, seaborn and xgboost).
2. Step 0, *Option B*, reads `../../Datasets/Data.csv`. If `Data.csv` sits in
   the same folder as the notebook, change it to `DATA_PATH = 'Data.csv'`.
3. Run the cells **in order**. Later cells depend on earlier ones.

Random Forest and XGBoost use `random_state=42`, so your numbers should match
the tables above (tiny differences across library versions are normal).
