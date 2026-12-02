"""Decide: merge every source into one row per country, score it, and summarize
by income group. Plain functions on plain values: no files, no network.

The rule every variable follows: missing evidence is None ("no data"), never 0.
"""

from research import DRUGS

SCREENING_POINTS = {"yes": 1.0, "partial": 0.5, "no": 0.0}
INCOME_ORDER = ["Low", "Lower-middle", "Upper-middle", "High"]


def treatments_approved(row: dict | None) -> int | None:
    """How many of the 3 SMA drugs are approved, or None if any drug is unknown."""
    if row is None or any(row[d] == "" for d in DRUGS):
        return None
    return sum(row[d] == "yes" for d in DRUGS)


def access_score(treatments: int | None, screening: str | None, plan: bool | None) -> int | None:
    """0-100: the average of drugs approved (/3), newborn screening, national plan.
    Any missing part -> None."""
    if treatments is None or screening is None or plan is None:
        return None
    parts = [treatments / 3, SCREENING_POINTS[screening], 1.0 if plan else 0.0]
    return round(100 * sum(parts) / len(parts))


def years_of_income(price_usd: float, gni: int | None) -> float | None:
    return round(price_usd / gni, 1) if gni else None


def country_row(iso3: str, wb: dict, tables: dict, price_usd: float) -> dict:
    t = tables["sma_treatments"].get(iso3)
    s = tables["sma_newborn_screening"].get(iso3)
    p = tables["rare_disease_plans"].get(iso3)

    treatments = treatments_approved(t)
    screening = s["screening"] if s else None
    plan = (p["plan"] == "yes") if p else None
    return {
        "iso3": iso3,
        "name": wb["name"],
        "income": wb["income"],
        "gni": wb["gni"],
        "gni_year": wb["gni_year"],
        **{d: (t[d] or None) if t else None for d in DRUGS},
        "treatments": treatments,
        "screening": screening,
        "plan": plan,
        "plan_name": (p.get("plan_name") or None) if p else None,
        "score": access_score(treatments, screening, plan),
        "years_of_income": years_of_income(price_usd, wb["gni"]),
        "sources": {
            "treatments": _source(t),
            "screening": _source(s),
            "plan": _source(p),
        },
    }


def _source(row: dict | None) -> dict | None:
    if row is None:
        return None
    return {"text": row.get("source", ""), "url": row["source_url"], "as_of": row.get("as_of", "")}


def _share(rows: list[dict], test) -> dict:
    """Share of rows passing test, among rows where the value is known."""
    known = [r for r in rows if r is not None]
    return {"pct": round(100 * sum(map(test, known)) / len(known)) if known else None, "n": len(known)}


def income_summary(rows: list[dict]) -> list[dict]:
    """Per income group: share of countries with >=1 SMA drug approved, with SMA newborn
    screening (national or partial), and with a national plan. Each share counts
    only countries that have data for that variable."""
    summary = []
    for group in INCOME_ORDER:
        members = [r for r in rows if r["income"] == group]
        summary.append({
            "income": group,
            "countries": len(members),
            "any_drug": _share([r["treatments"] for r in members], lambda v: v >= 1),
            "screening": _share([r["screening"] for r in members], lambda v: v in ("yes", "partial")),
            "plan": _share([r["plan"] for r in members], lambda v: v),
        })
    return summary
