# /// script
# requires-python = ">=3.11"
# dependencies = ["pycountry"]
# ///
"""The pipeline, start to finish. Run from the project root:

    uv run pipeline/run.py            # fetch fresh World Bank data
    uv run pipeline/run.py --offline  # reuse pipeline/raw/worldbank.json

Steps: fetch World Bank -> parse -> load + validate research tables
-> combine and score each country -> write output/countries.csv and js/data.js.
Validation runs before anything is written, so a bad row never leaves a half-updated site.
"""

import sys
from collections import Counter

import combine
import publish
import research
import worldbank


def main(offline: bool) -> None:
    countries = worldbank.parse(worldbank.fetch(offline))
    tables = research.load(known_iso3=set(countries))
    stats = research.load_stats()
    price_usd = float(stats["zolgensma_price"]["value"])

    rows = [combine.country_row(iso3, wb, tables, price_usd) for iso3, wb in sorted(countries.items())]
    summary = combine.income_summary(rows)
    publish.write(rows, summary, stats, price_usd)

    report(rows, tables)


def report(rows: list[dict], tables: dict) -> None:
    print(f"{len(rows)} countries from the World Bank")
    for name, table in tables.items():
        print(f"  {name}: {len(table)} countries with data")
    scored = [r for r in rows if r["score"] is not None]
    print(f"  access score: {len(scored)} countries (rest = no data)")
    print("  screening:", dict(Counter(r["screening"] for r in rows if r["screening"])))
    print(f"wrote {publish.CSV_FILE.relative_to(publish.ROOT)} and {publish.SITE_FILE.relative_to(publish.ROOT)}")


if __name__ == "__main__":
    try:
        main(offline="--offline" in sys.argv)
    except research.ResearchError as e:
        sys.exit(str(e))
