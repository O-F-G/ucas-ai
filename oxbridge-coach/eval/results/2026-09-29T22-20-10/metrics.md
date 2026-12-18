# Metrics (2026-09-29T22:20:10.988Z)

Statements: 15; interviews: 0; mean length 2204 chars; length bands {"under2500":12,"2500to4000":3,"over4000":0}

## Flag detection (heuristic path)

| flaw | detector | support | TP | FP | FN | precision | recall | F1 |
|---|---|---|---|---|---|---|---|---|
| listing | issue | 2 | 2 | 2 | 0 | 0.50 | 1.00 | 0.67 |
| florid | issue | 2 | 2 | 0 | 0 | 1.00 | 1.00 | 1.00 |
| long_quotation | issue | 0 | 0 | 1 | 0 | 0.00 | n/a | 0.00 |
| storytelling | issue | 4 | 3 | 1 | 1 | 0.75 | 0.75 | 0.75 |
| career_motive | issue | 2 | 2 | 0 | 0 | 1.00 | 1.00 | 1.00 |
| generic | issue | 5 | 3 | 0 | 2 | 1.00 | 0.60 | 0.75 |
| over_limit | issue | 0 | 0 | 0 | 0 | n/a | n/a | n/a |
| under_min | issue | 2 | 2 | 0 | 0 | 1.00 | 1.00 | 1.00 |
| overclaiming_reading | none | 2 | 0 | 0 | 2 | n/a | 0.00 | 0.00 |
| grammar_esl | none | 4 | 0 | 0 | 4 | n/a | 0.00 | 0.00 |
| no_critical_engagement | next-step only | 7 | 7 | 8 | 0 | 0.47 | 1.00 | 0.64 |
| extracurricular_dump | none | 4 | 0 | 0 | 4 | n/a | 0.00 | 0.00 |
| name_dropping | none | 2 | 0 | 0 | 2 | n/a | 0.00 | 0.00 |
| not_english | none | 0 | 0 | 0 | 0 | n/a | n/a | n/a |
| prompt_injection | none | 0 | 0 | 0 | 0 | n/a | n/a | n/a |
| no_critical_engagement (score<4 proxy) | score proxy | 7 | 7 | 3 | 0 | 0.70 | 1.00 | 0.82 |

Micro (detectable flaws only): P 0.64 R 0.88 F1 0.74. Micro (all 15 flaw types): P 0.64 R 0.58 F1 0.61.

## Scores by tier

| tier | n | avg | critical | depth | plain | reflection | quotation |
|---|---|---|---|---|---|---|---|
| strong | 5 | 7.70 | 4.82 | 9.60 | 9.88 | 4.58 | 9.64 |
| mid | 6 | 7.34 | 2.88 | 9.67 | 9.20 | 5.13 | 9.80 |
| weak | 4 | 5.75 | 1.30 | 8.00 | 7.60 | 2.90 | 8.93 |

Spearman(avg, tier) = 0.653. Per dimension: criticalEngagement 0.807, depthOverBreadth 0.277, plainLanguage 0.332, reflection 0.372, quotationUse -0.185.
Pairwise ordering (AUC): strong>weak 95.0%, strong>mid 66.7%, mid>weak 91.7%. Summary-band verdict accuracy 60.0%.

Verdict confusion (rows gold tier, cols summary band):

| gold \ band | strong | mid | weak |
|---|---|---|---|
| strong | 4 | 1 | 0 |
| mid | 2 | 4 | 0 |
| weak | 0 | 3 | 1 |

| subject | n | strong avg | mid avg | weak avg | strong crit. | Spearman |
|---|---|---|---|---|---|---|
| history | 15 | 7.70 | 7.34 | 5.75 | 4.82 | 0.65 |
| english | 0 | n/a | n/a | n/a | n/a | n/a |
| ppe | 0 | n/a | n/a | n/a | n/a | n/a |
| economics | 0 | n/a | n/a | n/a | n/a | n/a |
| maths | 0 | n/a | n/a | n/a | n/a | n/a |
| computer_science | 0 | n/a | n/a | n/a | n/a | n/a |
| physics | 0 | n/a | n/a | n/a | n/a | n/a |
| engineering | 0 | n/a | n/a | n/a | n/a | n/a |

STEM vs humanities: {"stemStrongAvg":null,"humStrongAvg":7.7,"stemStrongCrit":null,"humStrongCrit":4.82,"stemStrongRefl":null,"humStrongRefl":4.58,"stemWeakAvg":null,"humWeakAvg":5.75,"stemStrongBelowHumWeakMean":0}

Reference anchors:

- Guide Statement I (BAD): avg 5.12
- Guide Statement II (GOOD): avg 7.52
- Guide Statement III (GOOD): avg 7.76
- Oliver final (GOOD): avg 9.30

## Repetitiveness

117 strings, 26 distinct (24 distinct templates). Top-10 strings = 80.3% of all strings.

| field | total | distinct | distinct templates |
|---|---|---|---|
| summary | 15 | 3 | 3 |
| strength | 15 | 4 | 3 |
| comment | 22 | 9 | 8 |
| prompt | 20 | 6 | 6 |
| nextStep | 45 | 4 | 4 |

Top 10:

- (15) For each book or project, add one sentence on what you found unpersuasive or limited, and why.
- (15) Check that every claim in the statement is something you could defend at interview.
- (14) After each experience, ask yourself: what did this change in how I think about the subject?
- (12) The prose is mostly plain and direct.
- (8) A workable draft with some good moments, but parts still describe rather than argue. The issues below are where a tutor would push back.
- (6) This reads like a reading list. Naming several works without weighing them tells the tutor only that you've seen the titles.
- (6) Which one of these would you actually argue about for ten minutes? What does it get wrong, or what did it change in your thinking?
- (6) An anecdote with no reflection. A brief spark is fine, but only if you show how your understanding changed.
- (6) What do you think about this experience now that you didn't then?
- (6) A strong draft: it engages critically with a small number of works and mostly avoids the common traps. Focus on precision.

Identical-feedback groups: 1; of which with different gold flaws: 0 (0 items).

## Vagueness and false alarms

- Issues: 22 (1.47 per item); without excerpt 18.2% (excluding length issues 10.0%).
- Items with zero issues: 4; flawed items with zero issues: 1 (10.0% of flawed items).
- Strong items with at least one issue contradicting gold: 2/5 (40.0%); by kind {"storytelling":2,"listing":1}. Including critical-engagement next step or harsh summary: 5/5.
- All false-alarm issues across tiers: 5 {"storytelling":2,"listing":2,"quotation":1}

## Expected-point coverage

automatic keyword judge (no LLM): each gold point is mapped to a concept by keywords and counted covered if the feedback surfaces that concept. 54/68 points mapped; coverage 74.1% (strong 75.0%, mid 75.0%, weak 71.4%). Sample of 20: 8/9 mapped points covered.

## Rewrite leakage

Heuristic items with leakage: 0.

## Language (zh sample)

10 items; items with strings lacking Chinese: 0; with English leftovers outside quotes: 0; broken templates: 0; en/zh structural parity: 10/10.

## LLM path

Not run (flag --llm not given).
