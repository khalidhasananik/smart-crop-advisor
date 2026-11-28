# Meeting 4: Feature Engineering

A plain-language walkthrough of `Meeting04_Feature_Engineering.ipynb`. Read it
alongside the notebook. It explains what the code does, what the results mean,
what changed since last time (`Meeting03_Honest_Evaluation.ipynb`) and how to
answer faculty questions.

The answer to last meeting's faculty question ("what inspired this, which
papers?") is in a separate file: **`Related_Work.md`** in this folder.

---

## 1. The story in one paragraph

Last time, Random Forest predicted yield with **R² 0.887**, beating the
historical-average baseline (0.826). But Aman and Wheat didn't improve. This
time we didn't change the model. We gave it **better information**: last
year's yield, the past average yield, and how unusual each year's weather was.
**Last year's yield** pushed Random Forest to **R² 0.922**, and Aman and Wheat
finally improved. We also found two uncomfortable truths. First, a no-ML guess
of _"same as last year"_ already scores **0.904**, so that's the real bar now.
Second, our **yearly weather columns don't help at all**: removing them gives
0.927. That points straight at next meeting: weather for each crop's own
growing season.

---

## 2. What changed since last time

|                    | Last time (Meeting 3)                                    | This time (Meeting 4)                                                                                |
| ------------------ | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **Data**           | 2,185 cleaned rows                                       | Same                                                                                                 |
| **Target / split** | Yield; train 2013–2019, test 2020–2021                   | Same                                                                                                 |
| **Features**       | Year, area, 7 yearly weather columns, district, crop     | + **last year's yield**, **past average yield**, **7 weather-anomaly columns**                       |
| **Baselines**      | Historical average                                       | + **"same as last year"** (much stronger)                                                            |
| **Models**         | Linear Regression, Decision Tree, Random Forest, XGBoost | Random Forest, XGBoost (the two best from last time)                                                 |
| **New analysis**   | Error per crop                                           | **Feature experiment**: add one feature group at a time; **remove weather** to test whether it helps |
| **Best yield R²**  | 0.887                                                    | **0.922**                                                                                            |

Linear Regression and Decision Tree were dropped: last time they were clearly
weaker, and this meeting is about features, not models.

---

## 3. What the notebook does, step by step

| Step | What happens                                                 | Why                                                           |
| ---- | ------------------------------------------------------------ | ------------------------------------------------------------- |
| 0    | Sets where `Data.csv` is                                     | Same notebook works on Colab and on your PC                   |
| 1    | Loads, cleans, computes yield, sorts by district-crop-year   | Same as Meeting 3; sorting is needed for "last year"          |
| 2    | Builds **`Lag Yield`** (last year's yield)                   | Soil, irrigation and farming habits carry over year to year   |
| 3    | Builds **`Past Avg Yield`** (average of all earlier years)   | A longer memory than one year; uses only the past             |
| 4    | Builds **weather anomalies** (this year − district's normal) | 150 mm of rain means different things in Sylhet and Rajshahi  |
| 5    | Splits by year; builds two baselines                         | "Historical average" and the new, tougher "same as last year" |
| 6    | Trains RF and XGBoost on 5 feature sets                      | Shows what each new feature adds                              |
| 7    | Removes all weather columns and retrains                     | Tests whether weather helps at all                            |
| 8    | Error per crop, compared with Meeting 3                      | Checks whether Aman and Wheat improved                        |

---

## 4. The new ideas

### Idea 1: Feature engineering

Creating new input columns from data you already have. The model can only
learn from what it's given. A good feature is often worth more than a better
algorithm, and this meeting shows it: one new column beat everything we did
with models last time.

### Idea 2: Lag feature (last year's yield)

`shift(1)` inside each district-crop group puts the previous year's yield on
each row. Example from the notebook, Bogura Aman: 2020 yield 2.947, so the
2021 row gets `Lag Yield = 2.947`. 2013 is our first year, so it has no lag
(left empty; Random Forest and XGBoost handle empty values).

### Idea 3: Data leakage

A feature may only use information you'd really have **before** the harvest.
`Past Avg Yield` for 2017 averages 2013–2016 and never 2017 or later. The
weather "normal" uses only training years. If we broke this rule, scores
would look great in the notebook and fail in real life.

### Idea 4: Weather anomaly

`Anomaly = this year's value − the district's normal value`. It turns
"rainfall = 150" into "**+45 mm wetter than usual for this district**", which
is what should matter for the harvest.

### Idea 5: Ablation (removing a feature to test it)

Adding features shows what helps. **Removing** a feature shows whether it was
ever needed. When we removed all weather columns, the score went **up**
slightly. So in its current form, the weather data isn't helping.

---

## 5. Results

### The two baselines (no ML)

| Baseline                       | Test R²   | MAE (t/ha) |
| ------------------------------ | --------- | ---------- |
| Historical average (Meeting 3) | 0.826     | 0.324      |
| **"Same as last year"** (new)  | **0.904** | **0.198**  |

"Same as last year" beats every Meeting 3 model, including Random Forest
(0.887). Yields drift upward over time (better seeds, irrigation), so a
recent value beats a long average.

### Feature experiment (test years 2020–2021)

| Features                      | Model             | Test R²   | MAE (t/ha) |
| ----------------------------- | ----------------- | --------- | ---------- |
| **+ last year**               | **Random Forest** | **0.922** | 0.199      |
| + last year + past avg        | Random Forest     | 0.921     | 0.203      |
| + last year + past avg        | XGBoost           | 0.919     | 0.208      |
| + last year                   | XGBoost           | 0.917     | 0.205      |
| everything                    | Random Forest     | 0.914     | 0.216      |
| everything                    | XGBoost           | 0.911     | 0.224      |
| _Baseline: same as last year_ | —                 | _0.904_   | _0.198_    |
| Meeting 3                     | Random Forest     | 0.887     | 0.244      |
| + weather anomaly             | Random Forest     | 0.885     | 0.256      |
| + weather anomaly             | XGBoost           | 0.880     | 0.271      |
| Meeting 3                     | XGBoost           | 0.878     | 0.268      |
| _Baseline: historical avg_    | —                 | _0.826_   | _0.324_    |

**How to read this**

- **Last year's yield is the big win**: Random Forest goes 0.887 → **0.922**.
- **Past average adds nothing** on top of last year (0.921).
- **Weather anomaly doesn't help** (0.885, same as without it), and adding it
  to the best set makes things slightly worse ("everything", 0.914).
- **The honest catch:** on **MAE**, the best model (0.199) **ties** "same as
  last year" (0.198). R² punishes big misses more, so the model's gain is
  mostly in avoiding a few large errors, not in being closer on average.

### Does weather help? (Step 7)

| Model         | With weather | Without weather |
| ------------- | ------------ | --------------- |
| Random Forest | 0.922        | **0.927**       |
| XGBoost       | 0.917        | 0.917           |

Removing all 7 weather columns doesn't hurt. Our **yearly** weather carries no
useful signal. Each crop grows in different months (Boro in the dry winter,
Aman in the monsoon, Aus before the monsoon, Wheat in winter), and a
January-to-December average blurs that. The dataset also has **monthly**
weather (`Datasets/Unprocessesed/Complete Data Updated.csv`, checked: same
rows, no gaps), so next meeting can build growing-season weather per crop.

### Error per crop (MAE in t/ha, lower is better)

| Crop      | Historical avg | Same as last year | Meeting 3 RF | **Meeting 4 RF** |
| --------- | -------------- | ----------------- | ------------ | ---------------- |
| Aman Rice | 0.214          | 0.149             | 0.216        | **0.155**        |
| Aus Rice  | 0.484          | 0.154             | **0.136**    | 0.158            |
| Boro Rice | 0.239          | 0.158             | 0.212        | **0.156**        |
| Wheat     | 0.399          | 0.338             | 0.408        | **0.332**        |

- **Aman** (0.216 → 0.155) and **Wheat** (0.408 → 0.332), last meeting's weak
  spots, improved a lot.
- **Aus got a bit worse** (0.136 → 0.158). The model now leans on last year's
  yield, and for Aus the Meeting 3 model was already better than that.
- For every crop, the model is close to "same as last year". Beating that
  clearly is the goal of the next meetings.
- **Wheat is still the hardest crop.** Its yield jumps around more year to year.

---

## 6. Honest caveats (say these before the faculty ask)

1. **We picked the "best" feature set by looking at the test years.** With
   only 2 test years, that's a little optimistic. Cross-validation over
   several years (planned) fixes this.
2. **Small test set:** 473 rows, 2 years. Differences like 0.922 vs 0.917 are
   too small to call a real winner.
3. **The model is close to "same as last year".** We beat it on R², not on
   MAE. Most of the improvement comes from one feature, not from the model.
4. **No tuning yet.** Same model settings as Meeting 3.
5. **Weather doesn't help yet**, which means our current inputs say little
   about _why_ a year is good or bad. That's the main thing to fix.

---

## 7. Next steps

- **Growing-season weather per crop** from the monthly data (next meeting).
- **Tuning + year-based cross-validation** with Optuna.
- **Explainability (SHAP)**: which features drive each prediction.
- **IoT side:** soil-sensor milestones still need to be scheduled.

---

## 8. Likely faculty questions: short answers

**What is feature engineering?**
Creating new input columns from existing data so the model gets more useful
information. Here, last year's yield, the past average and weather anomalies.

**Why did one column help so much?**
Yield depends on things that change slowly (soil, irrigation, farmer skill)
that we don't have as columns. Last year's yield captures all of them at once.

**Isn't using last year's yield cheating?**
No. When you predict this year's harvest, last year's harvest is already
known. Cheating (data leakage) would be using this year's or a future year's
values. Our past average and weather normal only use earlier/training years.

**Why is "same as last year" so strong?**
Yields change slowly and mostly upward. A recent value is a very good guess.
That's why we must compare against it, not just against the long average.

**So does your model actually beat the simple guess?**
On R², yes: 0.922 vs 0.904. On average error, it's a tie (0.199 vs 0.198).
The model mostly avoids a few big misses. Making it clearly better is the next
goal, mainly through better weather features.

**Why doesn't weather help? Surely weather matters for crops.**
It does, but our weather is a yearly average, and each crop grows in
different months. The yearly average blurs the months that matter. We have
monthly data and will build growing-season weather next.

**Why did Aus get worse?**
The new model relies heavily on last year's yield. For Aus, the old model was
already better than "same as last year", so leaning on it cost a little.

**What is a weather anomaly?**
This year's value minus the district's normal. It tells the model "wetter
than usual" instead of a raw number that means different things in
different districts.

---

## 9. How to run it

**Google Colab**

1. Upload `Meeting04_Feature_Engineering.ipynb` to colab.research.google.com.
2. In Step 0, comment out the _Option B_ line and uncomment the three _Option A_ lines.
3. Run all cells. When the upload button appears, choose `Data.csv`.

**Local (VS Code)**

1. Open the notebook and select the `cse499` kernel (or any Python environment
   with pandas, scikit-learn 1.4+, seaborn and xgboost).
2. Step 0, _Option B_, reads `../../Datasets/Data.csv`. If `Data.csv` sits in
   the same folder as the notebook, change it to `DATA_PATH = 'Data.csv'`.
3. Run the cells **in order**. Later cells depend on earlier ones.

Random Forest needs **scikit-learn 1.4 or newer** to accept empty values in
`Lag Yield` (Colab already has it). Both models use `random_state=42`, so your
numbers should match the tables above (tiny differences across library
versions are normal).
