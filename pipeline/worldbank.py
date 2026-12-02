"""Source: the World Bank API. Income group and GNI per capita for every country.

fetch() does the network call and saves the raw responses to raw/worldbank.json,
so a later run can repeat offline. parse() turns raw responses into one record
per country and touches nothing outside its argument.
"""

import json
import urllib.request
from pathlib import Path

API = "https://api.worldbank.org/v2"
RAW_FILE = Path(__file__).parent / "raw" / "worldbank.json"

# World Bank labels -> the short labels the site shows.
INCOME_LABELS = {
    "Low income": "Low",
    "Lower middle income": "Lower-middle",
    "Upper middle income": "Upper-middle",
    "High income": "High",
}


# Economies the World Bank does not list but the research tables cover. Income
# group and GNI stay None (shown as not classified) rather than guessed.
NOT_IN_WORLD_BANK = {
    "TWN": {"name": "Taiwan", "income": None, "gni": None, "gni_year": None},
}


def _get(url: str) -> list:
    with urllib.request.urlopen(url, timeout=90) as response:
        return json.load(response)[1]


def fetch(offline: bool = False) -> dict:
    if offline:
        return json.loads(RAW_FILE.read_text())
    raw = {
        "countries": _get(f"{API}/country?format=json&per_page=400"),
        # NY.GNP.PCAP.CD = GNI per capita, Atlas method (current US$); mrnev=1 = latest year with a value.
        "gni": _get(f"{API}/country/all/indicator/NY.GNP.PCAP.CD?format=json&mrnev=1&per_page=400"),
    }
    RAW_FILE.parent.mkdir(exist_ok=True)
    RAW_FILE.write_text(json.dumps(raw, indent=1))
    return raw


def parse(raw: dict) -> dict[str, dict]:
    """iso3 -> {name, income, gni, gni_year}. Regional aggregates are dropped."""
    gni = {row["countryiso3code"]: row for row in raw["gni"] if row["value"] is not None}
    countries = {}
    for c in raw["countries"]:
        if c["region"]["value"].strip() == "Aggregates":
            continue
        g = gni.get(c["id"])
        countries[c["id"]] = {
            "name": c["name"],
            "income": INCOME_LABELS.get(c["incomeLevel"]["value"]),  # None = not classified
            "gni": round(g["value"]) if g else None,
            "gni_year": int(g["date"]) if g else None,
        }
    return countries | NOT_IN_WORLD_BANK
