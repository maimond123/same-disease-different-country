"""Checks for the scoring rules, with plain values. Run: uv run --with pytest pytest pipeline"""

from combine import access_score, income_summary, treatments_approved, years_of_income
from research import check_table


def test_treatments_counts_yes_and_unknown_is_none():
    assert treatments_approved({"nusinersen": "yes", "risdiplam": "no", "onasemnogene": "yes"}) == 2
    assert treatments_approved({"nusinersen": "yes", "risdiplam": "", "onasemnogene": "yes"}) is None
    assert treatments_approved(None) is None


def test_access_score():
    assert access_score(3, "yes", True) == 100
    assert access_score(0, "no", False) == 0
    assert access_score(3, "partial", False) == 50
    assert access_score(1, "no", True) == 44
    assert access_score(None, "yes", True) is None
    assert access_score(3, None, True) is None


def test_years_of_income():
    assert years_of_income(2_100_000, 1000) == 2100.0
    assert years_of_income(2_100_000, None) is None


def test_income_summary_counts_only_known_values():
    rows = [
        {"income": "Low", "treatments": 0, "screening": None, "plan": False},
        {"income": "Low", "treatments": None, "screening": "no", "plan": None},
        {"income": "High", "treatments": 3, "screening": "partial", "plan": True},
    ]
    low, _, _, high = income_summary(rows)
    assert low["any_drug"] == {"pct": 0, "n": 1}
    assert low["screening"] == {"pct": 0, "n": 1}
    assert high["screening"] == {"pct": 100, "n": 1}


def test_check_table_flags_bad_values():
    rows = [
        {"iso3": "USA", "screening": "yes", "source_url": "https://x"},
        {"iso3": "XXX", "screening": "maybe", "source_url": ""},
    ]
    problems = check_table("sma_newborn_screening", rows, {"USA"})
    assert len(problems) == 3
