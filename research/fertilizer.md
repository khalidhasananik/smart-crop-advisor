# Fertilizer advisor research (2026-11-27)

Purpose: replace the broken fertilizer recommendation with a sourced rule engine.
All numbers below were read from the source PDF, not from memory.

## 1. Main finding: why the old recommendation was broken

BARC's recommendation tables are indexed by **soil-test class** (Very low / Low / Medium / Optimum),
which comes from a **lab test** (Kjeldahl total N %, Olsen P ug/g, exchangeable K meq/100g).
Our 7-in-1 probe reports N, P, K in **ppm** from a different method, so its numbers
**cannot be looked up in the BARC tables**. A published test of cheap NPK probes against a lab
found the probes' N/P/K were far off the lab values and **negatively correlated with the lab**
(r about -0.28 to -0.34), while the three probes agreed with each other (r > 0.98).
Only pH was usable. Reason given: probes measure nutrients in solution near the electrodes,
labs measure available and total nutrients. (Source B.)

**Consequence for the app:** do not turn probe N/P/K ppm into a fertilizer dose.

## 2. Design decision for the Advisor screen

| Input | Where it comes from | Used for |
|---|---|---|
| Crop (Aus / Aman / Boro / Wheat) | user | picks the BARC table |
| Yield goal / variety group | user (default = the common high-yield group) | picks the table |
| Area (ha) | user | scales kg/ha to totals |
| **Soil-test class for N, P, K, S, Zn** | user picks Very low..Optimum (from a lab or SRDI soil report); default **Medium** and say so | BARC kg/ha range |
| Probe pH | sensor (reasonably reliable) | warning band only |
| Probe EC | sensor (bulk EC, indicative) | salinity warning only |
| Probe moisture, temperature | sensor | context (is the field wet/dry now) |
| Probe N, P, K | sensor | **display only**, labelled "indicative, not lab-grade" |

Output: nutrient ranges in kg/ha, converted to fertilizer product (kg/ha and kg for the field),
split schedule, warnings, and a caveat line. Always show "BARC FRG 2024" and the soil-class assumption.
Label the whole screen "Preliminary guidance, confirm with a soil test / local DAE officer".

## 3. BARC Fertilizer Recommendation Guide 2024: tables (kg/ha, section 7.1, pp. 72-75)

Four classes per nutrient: Optimum, Medium, Low, Very low. Ranges (low-high) as printed.
Show the range and a default (midpoint).

### Boro rice, yield goal 7.5 t/ha (BRRI dhan29, 58, 89, 92, 96, ...), plus 2 t/ha organic fertilizer if available
| Class | N | P | K | S | Zn |
|---|---|---|---|---|---|
| Optimum | 0-58 | 0-6 | 0-40 | 0-6 | - |
| Medium | 59-116 | 7-12 | 41-80 | 7-12 | 0.0-1.3 |
| Low | 117-174 | 13-18 | 81-120 | 13-18 | 1.4-2.6 |
| Very low | 175-232 | 19-24 | 121-160 | 19-24 | 2.7-3.9 |

### Boro rice, yield goal 6.0 t/ha (BRRI dhan28, 50, 63, ...)
| Class | N | P | K | S | Zn |
|---|---|---|---|---|---|
| Optimum | 0-46 | (printed "2") | 0-32 | 0-5 | 0 |
| Medium | 47-92 | 6-10 | 33-64 | 6-10 | 0-1.0 |
| Low | 93-138 | 11-15 | 65-96 | 11-15 | 1.1-2.0 |
| Very low | 138-184 | 16-20 | 97-128 | 16-20 | 2.1-3.0 |

The Optimum P "2" and Very low N "138" look like typos in the source. Default to the 7.5 t/ha table.

### T. Aus rice, yield goal 5.0 t/ha (BRRI dhan48, 82, 85, 98, 106)
| Class | N | P | K | S | Zn |
|---|---|---|---|---|---|
| Optimum | 0-24 | 0-4 | 0-22 | 0-3 | - |
| Medium | 25-48 | 5-8 | 23-44 | 4-6 | 0.0-0.7 |
| Low | 49-72 | 9-12 | 45-66 | 7-9 | 0.8-1.4 |
| Very low | 73-96 | 13-16 | 67-88 | 10-12 | 1.5-2.1 |

### T. Aman rice, yield goal 6.0 t/ha (BRRI dhan72, 73, 87, 93, 94, 95, 103, ...)
| Class | N | P | K | S | Zn |
|---|---|---|---|---|---|
| Optimum | 0-30 | 0-5 | 0-27 | 0-4 | - |
| Medium | 31-60 | 6-10 | 28-54 | 5-8 | 0-0.9 |
| Low | 61-90 | 11-15 | 55-81 | 9-12 | 1.0-1.8 |
| Very low | 91-120 | 16-20 | 82-108 | 13-16 | 1.9-2.7 |

### Wheat, yield goal 4.5 t/ha irrigated (BARI Gom 25-33, BWMRI Gom 1-5), plus 2 t/ha organic fertilizer
| Class | N | P | K | S | Mg | Zn | B |
|---|---|---|---|---|---|---|---|
| Optimum | 0-40 | 0-10 | 0-30 | 0-5 | - | - | - |
| Medium | 41-80 | 11-20 | 31-60 | 6-10 | 0-4 | 0.0-1.3 | 0.0-1.0 |
| Low | 81-120 | 21-30 | 61-90 | 11-15 | 4-8 | 1.4-2.6 | 1.1-2.0 |
| Very low | 121-160 | 31-40 | 91-120 | 16-20 | 7-12 | 2.7-3.9 | 2.1-3.0 |

### Application timing (from the guide)
- **Transplanted rice:** all P, K, S, Zn basal at final land preparation (S, Zn can be topdressed if symptoms appear). N in **three equal splits**: basal/after establishment, early tillering, 5-7 days before panicle initiation. Light soils: half of K basal, half with the last N split.
- **Direct-seeded rice:** N in two equal splits (basal, maximum tillering).
- **Irrigated wheat:** two-thirds of N and all P, K, S, Mg, Zn, B (and manure) basal; the remaining one-third N at 17-21 days after sowing, after the first irrigation.
- Urea deep placement (USG/UMG) can save about 30% urea N in rice.

## 4. Fertilizer product conversion (Appendix 2, % nutrient)
Urea 46 N; TSP 20 P; MoP (KCl) 50 K; Gypsum 18 S (+20 Ca); ZnSO4 monohydrate 36 Zn (17.5 S);
ZnSO4 heptahydrate 21 Zn (10.5 S); Boric acid 17 B; Ammonium sulphate 21.1 N + 23.5 S; DAP 18 N + 20 P.
Product kg = nutrient kg / (percent / 100). Example: 100 kg N/ha = 217 kg urea/ha.

## 5. Lab soil-test classes (Appendix 8), for an optional "enter lab values" mode
| Class | N (%) | P upland (ug/g) | P wetland rice (ug/g) | K (meq/100g) | S (ug/g) | Zn (ug/g) |
|---|---|---|---|---|---|---|
| Very low | <0.09 | <9.0 | <7.5 | <0.09 | <10.8 | <0.54 |
| Low | 0.091-0.18 | 9.1-18.0 | 7.6-15.0 | 0.091-0.18 | 10.9-21.6 | 0.55-1.08 |
| Medium | 0.181-0.27 | 18.1-27.0 | 15.1-22.5 | 0.181-0.27 | 21.7-32.4 | 1.09-1.62 |
| Optimum | 0.271-0.36 | 27.1-36.0 | 22.6-30.0 | 0.271-0.36 | 32.5-43.2 | 1.63-2.16 |
| High | 0.361-0.45 | 36.1-45 | 30.1-37.5 | 0.361-0.45 | 43.3-54.0 | 2.17-2.70 |
| Very high | >0.45 | >45 | >37.5 | >0.45 | >54 | >2.70 |

The PDF text extraction made the P (upland vs wetland) and K/Mg column mapping ambiguous. Verify against the printed page before building lab-value entry. For 29 Nov, use the class dropdown only.
"High" and "Very high" soils are outside the recommendation tables (which stop at Optimum); show "no fertilizer needed for this nutrient beyond maintenance".

## 6. Probe-based warnings (sensor values we can use)
- **pH** (SRDI classes, FRG Appendix 14): <4.5 very strongly acidic; 4.6-5.5 strongly acidic; 5.6-6.5 slightly acid; 6.6-7.3 neutral; 7.4-8.4 slightly alkaline; 8.5-9.0 strongly alkaline; >9.0 very strongly alkaline. The guide gives 6.5-7.0 as a liming target. Warn below 5.5 (liming may help) and above 8.4.
- **Salinity** (SRDI classes, Appendix 15, dS/m): 0-2 non-saline; 2.1-4 very slightly; 4.1-8 slightly; 8.1-12 moderately; 12.1-16 strongly; >16 very strongly. 1 dS/m = 1000 uS/cm. The probe gives **bulk soil EC**, not saturated-paste EC, so show it as indicative and warn above about 2000 uS/cm.
- **Moisture / temperature:** context only. No threshold advice.

## 7. Limits and honesty notes (put these on screen)
1. Doses are BARC's general guide for a yield goal, not a field-specific prescription.
2. The soil class is user-chosen unless a lab report is entered. Default Medium is a placeholder.
3. Probe N/P/K are trends, not lab values.
4. Only the four crops in our dataset are covered. Aman uses the T. Aman table.
5. Organic fertilizer (2 t/ha) is recommended in the guide where available; show as a tip.

## 8. Sources
- A. BARC (Alam, F.), *Fertilizer Recommendation Guide 2024*, Dhaka. https://apps.barc.gov.bd/fertilizer_recommendation/FRG%20English%2030.10.2024.pdf (read locally: section 7.1 tables pp. 72-75, Appendix 2, 8, 14, 15).
- B. Tjiptoyuda, Afandi, Astiti, Enrico, Rohmat (2023), *Research in Electronic Multi-Sensor Accuracy in the Implementation of Soil Fertility Monitoring System Using LoRA*, Int. J. Adv. Sci. Eng. Inf. Technol. 13(6):2397-2406, doi:10.18517/ijaseit.13.6.18836 (cheap multi-sensor N/P/K vs lab; read from the ResearchGate summary, not the full paper).
- C. Biswas, Kalra, Maniruzzaman, Haque, *Soil fertility levels in Bangladesh for rice cultivation* (class-definition context only, no numbers used).
- D. *On-farm evaluation of fertilizer recommendation methods: impacts on rice yield and economic benefits in subtropical soils* (compares FRG, Rice Crop Manager and a soil test kit; background only, not read in full).

## 9. Open questions for the user
- Does the friend have a real soil-test report (SRDI or lab) for the demo field? If yes, use its classes instead of "Medium".
- Which rice variety group does the demo use? Default: the high-yield tables above.
