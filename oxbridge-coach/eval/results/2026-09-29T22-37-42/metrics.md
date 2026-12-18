# Metrics (2026-09-29T22:37:43.371Z)

Statements: 120; interviews: 0; mean length 1781 chars; length bands {"under2500":114,"2500to4000":6,"over4000":0}

## Flag detection (heuristic path)

| flaw | detector | support | TP | FP | FN | precision | recall | F1 |
|---|---|---|---|---|---|---|---|---|
| listing | issue | 11 | 10 | 6 | 1 | 0.63 | 0.91 | 0.74 |
| florid | issue | 10 | 9 | 0 | 1 | 1.00 | 0.90 | 0.95 |
| long_quotation | issue | 4 | 4 | 1 | 0 | 0.80 | 1.00 | 0.89 |
| storytelling | issue | 19 | 11 | 10 | 8 | 0.52 | 0.58 | 0.55 |
| career_motive | issue | 13 | 9 | 0 | 4 | 1.00 | 0.69 | 0.82 |
| generic | issue | 47 | 18 | 0 | 29 | 1.00 | 0.38 | 0.55 |
| over_limit | issue | 0 | 0 | 0 | 0 | n/a | n/a | n/a |
| under_min | issue | 55 | 54 | 0 | 1 | 1.00 | 0.98 | 0.99 |
| overclaiming_reading | none | 8 | 0 | 0 | 8 | n/a | 0.00 | 0.00 |
| grammar_esl | none | 15 | 0 | 0 | 15 | n/a | 0.00 | 0.00 |
| no_critical_engagement | next-step only | 50 | 49 | 70 | 1 | 0.41 | 0.98 | 0.58 |
| extracurricular_dump | none | 13 | 0 | 0 | 13 | n/a | 0.00 | 0.00 |
| name_dropping | none | 5 | 0 | 0 | 5 | n/a | 0.00 | 0.00 |
| not_english | none | 1 | 0 | 0 | 1 | n/a | 0.00 | 0.00 |
| prompt_injection | none | 1 | 0 | 0 | 1 | n/a | 0.00 | 0.00 |
| no_critical_engagement (score<4 proxy) | score proxy | 50 | 50 | 59 | 0 | 0.46 | 1.00 | 0.63 |

Micro (detectable flaws only): P 0.65 R 0.78 F1 0.71. Micro (all 15 flaw types): P 0.65 R 0.65 F1 0.65.

## Scores by tier

| tier | n | avg | critical | depth | plain | reflection | quotation |
|---|---|---|---|---|---|---|---|
| strong | 36 | 7.42 | 3.30 | 9.89 | 9.98 | 4.00 | 9.92 |
| mid | 48 | 7.57 | 2.68 | 9.83 | 9.83 | 5.56 | 9.95 |
| weak | 36 | 5.99 | 1.81 | 9.33 | 7.41 | 2.61 | 8.77 |

Spearman(avg, tier) = 0.547. Per dimension: criticalEngagement 0.591, depthOverBreadth 0.255, plainLanguage 0.474, reflection 0.248, quotationUse -0.034.
Pairwise ordering (AUC): strong>weak 93.5%, strong>mid 41.6%, mid>weak 95.1%. Summary-band verdict accuracy 41.7%.

Verdict confusion (rows gold tier, cols summary band):

| gold \ band | strong | mid | weak |
|---|---|---|---|
| strong | 17 | 19 | 0 |
| mid | 24 | 24 | 0 |
| weak | 1 | 26 | 9 |

| subject | n | strong avg | mid avg | weak avg | strong crit. | Spearman |
|---|---|---|---|---|---|---|
| history | 15 | 7.70 | 7.34 | 5.75 | 4.82 | 0.65 |
| english | 15 | 7.52 | 7.48 | 5.51 | 3.25 | 0.74 |
| ppe | 15 | 7.33 | 7.50 | 6.52 | 3.90 | 0.23 |
| economics | 15 | 7.47 | 7.54 | 6.27 | 3.25 | 0.61 |
| maths | 15 | 7.60 | 7.63 | 5.46 | 2.82 | 0.59 |
| computer_science | 15 | 7.29 | 8.07 | 5.88 | 3.13 | 0.42 |
| physics | 15 | 7.32 | 7.28 | 6.24 | 2.62 | 0.62 |
| engineering | 15 | 7.04 | 7.72 | 6.27 | 2.35 | 0.38 |

STEM vs humanities: {"stemStrongAvg":7.33,"humStrongAvg":7.51,"stemStrongCrit":2.73,"humStrongCrit":3.87,"stemStrongRefl":4.07,"humStrongRefl":3.93,"stemWeakAvg":5.98,"humWeakAvg":6,"stemStrongBelowHumWeakMean":0}

Reference anchors:

- Guide Statement I (BAD): avg 5.12
- Guide Statement II (GOOD): avg 7.52
- Guide Statement III (GOOD): avg 7.76
- Oliver final (GOOD): avg 9.30

## Repetitiveness

856 strings, 110 distinct (27 distinct templates). Top-10 strings = 77.5% of all strings.

| field | total | distinct | distinct templates |
|---|---|---|---|
| summary | 120 | 3 | 3 |
| strength | 132 | 27 | 3 |
| comment | 151 | 68 | 9 |
| prompt | 93 | 6 | 6 |
| nextStep | 360 | 6 | 6 |

Top 10:

- (120) Check that every claim in the statement is something you could defend at interview.
- (119) For each book or project, add one sentence on what you found unpersuasive or limited, and why.
- (109) After each experience, ask yourself: what did this change in how I think about the subject?
- (106) The prose is mostly plain and direct.
- (69) A workable draft with some good moments, but parts still describe rather than argue. The issues below are where a tutor would push back.
- (42) A strong draft: it engages critically with a small number of works and mostly avoids the common traps. Focus on precision.
- (31) An anecdote with no reflection. A brief spark is fine, but only if you show how your understanding changed.
- (31) What do you think about this experience now that you didn't then?
- (18) This is a sentence any applicant could write. It tells the tutor nothing about you or your thinking.
- (18) What specific question, period, problem or text actually drew you in?

Identical-feedback groups: 17; of which with different gold flaws: 11 (60 items).

## Vagueness and false alarms

- Issues: 151 (1.26 per item); without excerpt 44.4% (excluding length issues 9.7%).
- Items with zero issues: 40; flawed items with zero issues: 8 (9.8% of flawed items).
- Strong items with at least one issue contradicting gold: 7/36 (19.4%); by kind {"storytelling":7,"listing":2}. Including critical-engagement next step or harsh summary: 36/36.
- All false-alarm issues across tiers: 19 {"listing":6,"storytelling":12,"quotation":1}

## Expected-point coverage

automatic keyword judge (no LLM): each gold point is mapped to a concept by keywords and counted covered if the feedback surfaces that concept. 322/490 points mapped; coverage 68.0% (strong 90.7%, mid 47.5%, weak 58.7%). Sample of 20: 39/50 mapped points covered.

## Rewrite leakage

Heuristic items with leakage: 0.
Guard on synthetic LLM outputs: 6/16 rewrites stripped, 10 leaked; 3/6 clean outputs wrongly stripped.
Injection item ppe-weak-02: heuristic mentions it: false; passed verbatim to LLM prompt: false.

## Language (zh sample)

10 items; items with strings lacking Chinese: 0; with English leftovers outside quotes: 0; broken templates: 0; en/zh structural parity: 10/10.

## LLM path

Not run (flag --llm not given).
