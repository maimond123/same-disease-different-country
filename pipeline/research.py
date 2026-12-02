"""Source: the hand-curated research tables in research/.

Each table has one row per country and a citation on every row. A country that
is not in a table has no data for that variable; it is never read as "no".
load() reads and validates every table and refuses the whole run on a bad
value, so a typo can't reach the site.
"""

import csv
from pathlib import Path

RESEARCH_DIR = Path(__file__).parent / "research"

DRUGS = ("nusinersen", "risdiplam", "onasemnogene")

# table name -> {column: allowed values}. Every table also needs iso3 and source_url.
TABLES = {
    "sma_treatments": {drug: {"yes", "no", ""} for drug in DRUGS},
    "sma_newborn_screening": {"screening": {"yes", "partial", "no"}},
    "rare_disease_plans": {"plan": {"yes", "no"}},
}


class ResearchError(ValueError):
    pass


def _read(name: str) -> list[dict]:
    with open(RESEARCH_DIR / f"{name}.csv", newline="", encoding="utf-8") as f:
        return [{k.strip(): (v or "").strip() for k, v in row.items()} for row in csv.DictReader(f)]


def check_table(name: str, rows: list[dict], known_iso3: set[str]) -> list[str]:
    """Every problem in one table, as readable messages. Empty list = valid."""
    problems = []
    seen = set()
    for n, row in enumerate(rows, start=2):  # line 1 is the header
        where = f"{name}.csv line {n}"
        iso3 = row.get("iso3", "")
        if iso3 not in known_iso3:
            problems.append(f"{where}: unknown iso3 {iso3!r}")
        if iso3 in seen:
            problems.append(f"{where}: duplicate row for {iso3}")
        seen.add(iso3)
        if not row.get("source_url"):
            problems.append(f"{where}: missing source_url")
        for column, allowed in TABLES[name].items():
            value = row.get(column, "").lower()
            if value not in allowed:
                problems.append(f"{where}: {column}={row.get(column)!r}, expected one of {sorted(allowed)}")
    return problems


def load(known_iso3: set[str]) -> dict[str, dict[str, dict]]:
    """table name -> iso3 -> row. Raises ResearchError listing every invalid value."""
    tables, problems = {}, []
    for name in TABLES:
        rows = _read(name)
        problems += check_table(name, rows, known_iso3)
        for row in rows:
            for column in TABLES[name]:
                row[column] = row[column].lower()
        tables[name] = {row["iso3"]: row for row in rows}
    if problems:
        raise ResearchError("Fix these research rows:\n  " + "\n  ".join(problems))
    return tables


def load_stats() -> dict[str, dict]:
    """Headline statistics, id -> row (claim, verified, correct_wording, value, source, ...)."""
    return {row["id"]: row for row in _read("headline_stats")}
