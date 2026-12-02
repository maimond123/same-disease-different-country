# Data pipeline

Builds the country dataset behind the website: one row per country with its
income group, SMA drug approvals, newborn screening, national rare disease plan,
access score and the price of gene therapy in years of income.

```sh
uv run pipeline/run.py             # fetch fresh World Bank data, rebuild everything
uv run pipeline/run.py --offline   # reuse the saved World Bank response in raw/
uv run --with pytest --with pycountry pytest pipeline   # check the scoring rules
```

Outputs: `output/countries.csv` (the full dataset, with a source URL for each
variable) and `../js/data.js` (what the website reads; never edit it by hand).

## How it flows

| Step | File | Job |
|---|---|---|
| fetch + parse | `worldbank.py` | Income group and GNI per capita (Atlas method) for every country, from the World Bank API. Saves the raw response to `raw/worldbank.json`. |
| parse + validate | `research.py` | Reads the four research tables in `research/` and refuses the run on any unknown country code, duplicate, missing source or invalid value. |
| decide | `combine.py` | Joins everything into one row per country, computes the access score and years of income, and summarizes by income group. |
| store | `publish.py` | Writes `output/countries.csv` and `js/data.js`. |
| loop | `run.py` | Runs the steps in order and prints a coverage report. |

To fix or add a data point, edit the row in `research/` (keep the source URL),
then rerun the pipeline.

## The research tables

No API publishes these variables, so they were collected from published sources,
one row per country with a citation on every row. **A country that isn't in a
table has no data for that variable. It is shown as "No data", never as "no" or zero.**

| Table | Countries | Values | Main sources |
|---|---|---|---|
| `sma_newborn_screening.csv` | 96 | 31 nationwide, 13 pilot/regional, 52 none | Vrščaj, Dangouloff et al., *J Neuromuscul Dis* 2024 (2023 world survey); SMA Europe status data (2026); Požun et al. 2026; national programs |
| `sma_treatments.csv` | 71 | approval of nusinersen, risdiplam, Zolgensma | EU Union Register (EMA), FDA, national regulators (Health Canada, PMDA, Swissmedic, SFDA, TITCK, SAHPRA…), published studies |
| `rare_disease_plans.csv` | 68 | 49 with a plan, 19 without | EJP RD 2023 national plans survey, ERDERA 2026 country reports, Dharssi 2017, ENSERio LATAM 2022, government documents. The `evidence` column quotes the source. |
| `headline_stats.csv` | 10 claims | verified figures for the website text | original papers, UN and WHO resolutions, Novartis press release |

## Definitions

- **SMA drugs approved:** marketing approval in the country (EMA approval covers the EU/EEA).
  A few "no" values (Ghana, Indonesia) come from clinicians reporting that the drugs are not
  available rather than from a regulator. Treatment count is only set when all three drugs are known.
- **Newborn screening:** `yes` = national or near-universal program; `partial` = pilot or some regions; `no` = none reported.
- **National plan:** a dedicated rare disease plan, strategy or national policy adopted by the government.
  An orphan-drug law alone doesn't count.
- **Access score (0–100):** the average of (drugs approved ÷ 3), screening (1 / 0.5 / 0) and plan (1 / 0).
  Only countries with all three parts get a score.
- **Years of income:** Zolgensma's US launch list price ($2,125,000, Novartis 2019) ÷ GNI per capita
  (World Bank, 2025). It uses one reference price for every country, so it shows affordability
  relative to income, not each country's negotiated price.

## Limits to say out loud

1. **Coverage is uneven, and the gaps are not random.** Screening data covers every income group,
   but drug and plan data are thin for low- and lower-middle-income countries. Only 43 countries,
   almost all high-income, have all three parts of the access score. That's why the map opens on newborn screening.
2. **The 0% / 26% / 64% figure** comes from an industry-funded conference abstract
   (Brown et al., ISPOR 2022; the authors work for Novartis Gene Therapies), not a peer-reviewed paper.
3. **The "5% have a treatment" figure** is about FDA (US) approvals (Fermaglich & Miller 2023).
4. **19 "no screening" rows are inferred**: those countries answered the 2023 world survey but
   aren't in its list of countries that screen. The row notes say so.

## Rows worth double-checking before presenting

- Screening: Qatar (sources conflict), Ireland (start date), Taiwan and Australia (coverage level), China (preprint).
- Drugs: Israel nusinersen and Taiwan (inferred from insurance listings), Qatar Zolgensma, Australia (TGA site unreachable).
- Plans: Canada (drug-focused strategy), Iran, Ecuador, Greece, Romania (adoption unclear); USA "no" rests on a 2017 review.
- Not yet researched: drugs and plans for most of Africa and South Asia, plus Egypt, the Philippines, Vietnam and Central America.
