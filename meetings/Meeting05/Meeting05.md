# Meeting 5: Growing-Season Weather + Year-by-Year Testing

A plain-language walkthrough of `Meeting05_Growing_Season.ipynb`. Read it
alongside the notebook. It explains what the code does, what the results mean,
what changed since last time (`Meeting04_Feature_Engineering.ipynb`) and how to
answer faculty questions.

---

## 1. The story in one paragraph

Last time, removing the yearly weather columns made the model slightly
**better**. Our guess was that the weather had the wrong shape: a
January-to-December average, while each crop grows in different months. So this
time we built **growing-season weather**, using only the months each crop is in
the field. **It didn't help either** (R² 0.921 vs 0.927 without weather). Then
we asked whether our single test (2020–2021) can be trusted, and tested on
**five years, one at a time**. Averaged over those five years, Random Forest
and the no-ML guess "same as last year" come out **about even**. Our earlier
test flattered the model a little. Both results point to the same decision: the
**final model is Random Forest without weather**. It needs only 4 inputs:
district, crop, area and last year's yield. That's the model the web dashboard
will use.

---

## 2. What changed since last time

|                  | Last time (Meeting 4)                          | This time (Meeting 5)                                                    |
| ---------------- | ---------------------------------------------- | ------------------------------------------------------------------------ |
| **Data file**    | `Data.csv` (yearly weather)                    | `Data_Monthly.csv` (**monthly** weather, same 2,185 clean rows) |
| **Weather**      | 7 yearly averages, + anomalies                 | + **7 growing-season columns per crop**                                  |
| **Testing**      | One split: train 2013–2019, test 2020–2021     | + **5 rounds of year-by-year testing** (test 2017, 2018 … 2021)          |
| **Models**       | Random Forest, XGBoost                         | Same                                                                     |
| **Main finding** | Last year's yield is the key feature           | Weather in any form doesn't help; RF ≈ "same as last year" over 5 years  |
| **Final model**  | not chosen                                     | **Random Forest: year, area, last year's yield, district, crop**         |
| **Best R² (2020–2021)** | 0.922 (0.927 without weather)           | **0.927** (final model, no weather)                                      |

---

## 3. What the notebook does, step by step

| Step | What happens                                                              | Why                                                       |
| ---- | ------------------------------------------------------------------------- | --------------------------------------------------------- |
| 0    | Sets where the monthly data file is                                       | Same notebook works on Colab and on your PC               |
| 1    | Loads, cleans, computes yield and `Lag Yield`; rebuilds yearly weather   | Same as Meeting 4, so results are comparable              |
| 2    | Builds **growing-season weather** (`GS Rainfall`, `GS MaxTemp`, …)       | Each crop only "feels" the weather of its own months      |
| 3    | Trains RF and XGBoost with no / yearly / growing-season weather          | Tests whether the new weather helps                       |
| 4    | **Year-by-year testing**: 5 rounds, each trained only on earlier years    | Checks whether one 2-year test was telling the truth      |
| 5    | Picks the final model and shows what it relies on                         | This is the model the dashboard will use                  |

---

## 4. The new ideas

### Idea 1: Growing-season weather

Yearly rainfall is the same number for all four crops in a district. But Aman
rice is in the field during the monsoon, and Wheat during the dry winter. We
average only each crop's months:

| Crop      | Months used | Example: Bogura 2020 rainfall (yearly avg = 176.2) |
| --------- | ----------- | -------------------------------------------------- |
| Aus rice  | Apr–Jul     | 377.0                                              |
| Aman rice | Jul–Nov     | 209.4                                              |
| Boro rice | Jan–Apr     | 38.5                                               |
| Wheat     | Jan–Mar     | 15.0                                               |

The model now sees the weather each crop actually experienced.

### Idea 2: Year-by-year testing (rolling-origin validation)

Instead of one test, we run five. Each round trains only on years **before**
the test year:

| Round | Train on  | Test on |
| ----- | --------- | ------- |
| 1     | 2013–2016 | 2017    |
| 2     | 2013–2017 | 2018    |
| 3     | 2013–2018 | 2019    |
| 4     | 2013–2019 | 2020    |
| 5     | 2013–2020 | 2021    |

Like judging a weather forecaster on many days, not one. No future data is ever
used for training, so there's no leakage.

### Idea 3: A negative result is still a result

We expected growing-season weather to help. It didn't. Reporting that honestly,
with the test that shows it, is better than hiding it.

---

## 5. Results

### Does growing-season weather help? (train 2013–2019, test 2020–2021)

| Weather                 | Model             | Test R²   | MAE (t/ha) |
| ----------------------- | ----------------- | --------- | ---------- |
| **no weather**          | **Random Forest** | **0.927** | **0.190**  |
| yearly weather          | Random Forest     | 0.922     | 0.199      |
| growing-season weather  | Random Forest     | 0.921     | 0.205      |
| yearly weather          | XGBoost           | 0.918     | 0.204      |
| no weather              | XGBoost           | 0.917     | 0.198      |
| growing-season weather  | XGBoost           | 0.916     | 0.209      |
| _Baseline: same as last year_ | —           | _0.904_   | _0.198_    |

**How to read this:** growing-season weather scores about the same as yearly
weather and slightly below no weather at all. So the problem wasn't only the
shape of the weather.

### Year-by-year testing (Random Forest; MAE in t/ha, lower is better)

| Method                        | 2017      | 2018      | 2019      | 2020      | 2021      | **Average** | Avg R²    |
| ----------------------------- | --------- | --------- | --------- | --------- | --------- | ----------- | --------- |
| Baseline: same as last year   | **0.179** | **0.318** | **0.192** | 0.194     | 0.202     | **0.217**   | 0.880     |
| RF, no weather                | 0.193     | 0.347     | 0.202     | **0.186** | **0.184** | 0.222       | 0.882     |
| RF, yearly weather            | 0.200     | 0.329     | 0.206     | 0.195     | 0.195     | 0.225       | **0.885** |
| RF, growing-season weather    | 0.195     | 0.337     | 0.212     | 0.205     | 0.199     | 0.230       | 0.878     |

**How to read this**

- **Over five years, the model and "same as last year" are about even.** The
  baseline is a little better on MAE (0.217 vs 0.222); the model is a little
  better on R² (0.882 vs 0.880). Our 2020–2021 test made the model look better
  than it really is.
- **The model wins in the later years** (2020, 2021), when it has 7–8 years to
  learn from. It loses in 2017–2019, when it had only 4–6. More data helps it.
- **2018 was hard for everyone**: the biggest error for every method.
- **Weather never clearly helps.** The 0.885 vs 0.882 R² difference is too small
  to matter, and on MAE "no weather" is the best of the three.

### What the final model relies on (feature importance)

| Feature           | Importance |
| ----------------- | ---------- |
| Crop              | 0.644      |
| Last year's yield | 0.240      |
| District          | 0.048      |
| Area              | 0.037      |
| Year              | 0.031      |

Crop type places the prediction in the right range (wheat yields are much
lower than rice). Last year's yield fine-tunes it for the district.

---

## 6. Honest caveats (say these before the faculty ask)

1. **Our weather is coarse.** One station average per district. Yield depends on
   field-level things we don't have: irrigation, seed variety, floods, pests.
   Boro, the biggest crop, is irrigated, so rain matters less for it.
2. **Boro and Wheat are planted in Nov–Dec of the previous year.** We used only
   the same calendar year's months (Jan–Apr / Jan–Mar), which covers their main
   growth and grain filling but not planting.
3. **Only 9 years of data.** Year-by-year testing helps, but early rounds train
   on just 4 years.
4. **The model doesn't clearly beat "same as last year" on average.** It does
   better when it has more history. Its main value for the project is that it
   produces a prediction for any district and crop, including ones with no
   recent record, and it feeds the dashboard.

---

## 7. Next steps

- **29 Nov:** save the final model and put it online as an API that the web
  dashboard can call. Add **SHAP** to explain single predictions ("why 4.1 t/ha
  for Bogura Boro?").
- **6 Dec, final showcase:** live soil sensor (ESP32 → ThingSpeak), fertilizer
  recommendation from the soil readings, and the web dashboard bringing it all
  together.

---

## 8. Likely faculty questions: short answers

**What is growing-season weather?**
Weather averaged over only the months a crop is in the field. Aman uses
July–November, Wheat uses January–March, and so on.

**Why didn't it help?**
Our weather is one station average per district, but yield depends on
irrigation, seed variety, floods and pests at field level. Boro, the biggest
crop, is irrigated, so rainfall matters less for it. The weather data is too coarse to
explain year-to-year changes.

**Then why not drop weather from the project?**
We did, for the final model. Dropping it keeps the model simpler with no loss
in accuracy. We kept the experiments in the notebook because they show the
decision was tested, not guessed.

**What is rolling-origin (year-by-year) validation?**
Testing on several years, one at a time, always training only on earlier years.
It's more reliable than one test split, especially with only 9 years of data.

**So does ML beat "same as last year" or not?**
Over five test years they're about even (MAE 0.222 vs 0.217). The model wins in
the most recent years, when it has the most history. "Same as last year" also
can't predict anything for a district-crop with no record last year; the model
can.

**Why Random Forest and not XGBoost?**
It scored better in every test we ran (0.927 vs 0.917 without weather), and it
has no settings to tune for now.

**What does the final model need as input?**
District, crop, area and last year's yield (plus the year). That's all the
dashboard has to ask for.

---

## 9. How to run it

**Google Colab**

1. Upload `Meeting05_Growing_Season.ipynb` to colab.research.google.com.
2. In Step 0, comment out the _Option B_ line and uncomment the three _Option A_ lines.
3. Run all cells. When the upload button appears, choose
   `Data_Monthly.csv` (from `Datasets/`).

**Local (VS Code)**

1. Open the notebook and select the `cse499` kernel (or any Python environment
   with pandas, scikit-learn 1.4+, seaborn and xgboost).
2. Step 0, _Option B_, reads `../../Datasets/Data_Monthly.csv`.
3. Run the cells **in order**. Step 4 trains 15 models and takes about a minute.

Both models use `random_state=42`, so your numbers should match the tables
above (tiny differences across library versions are normal).
