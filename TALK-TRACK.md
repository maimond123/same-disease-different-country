# Same Disease, Different Country: 3-minute talk track

Open `index.html` in a browser. Move between screens with **↓ / ↑** (or Page Down / Page Up)
or the dots on the right. Eight screens at about 20 seconds each.
If asked about gray countries: "No published source was found. Most are low- and middle-income, so the evidence gap mirrors the access gap."

| # | Screen | Time | Say |
|---|--------|------|-----|
| 1 | Two children | 0:00 | "Two children, both born with spinal muscular atrophy, which affects about 1 in 10,000 babies. One is starting treatment. The other hasn't even been diagnosed. The only difference is the country they were born in." |
| 2 | 300 million | 0:20 | "Rare diseases are rare one at a time but common together: more than 7,000 conditions affecting about 300 million people. Only about 5% of them have a drug approved by the US FDA." |
| 3 | The wait | 0:45 | "SMA is one of the lucky few with treatments. In a high-income country a newborn screen can catch it in days. In Europe the average rare disease diagnosis still takes 4.7 years, and elsewhere a child can wait years with no answer." (Read caregiver quote.) |
| 4 | The map | 1:10 | "I built a dataset of over 100 countries from published sources. This layer is newborn screening for SMA: dark blue screens every baby, light blue screens none, gray means no data was found." (Click Access score, then click a country.) |
| 5 | By income | 1:35 | "A medicine existing doesn't mean you can get it. One study found none of 12 recent orphan drugs available in low-income countries, against 64% in high-income ones. My own data shows the same for screening: 0% of low- and lower-middle-income countries with data screen for SMA, against 74% of high-income countries." |
| 6 | Price | 2:00 | "Price is a big part of why. Zolgensma launched at $2.125 million: about 24 years of average income in the US, and about 1,900 in Ethiopia." |
| 7 | What's changing | 2:25 | "Change has started: a UN resolution in 2021 and a World Health Assembly resolution in 2025 asking WHO for a 10-year global action plan, due in 2028." (Read advocate quote.) |
| 8 | Call to action | 2:45 | "Screen every newborn, make a plan in every country, and price medicines so every system can pay. A child's country shouldn't decide their treatment." |

## Before presenting

- The data is real and cited. To change it, edit `pipeline/research/*.csv` and run
  `uv run pipeline/run.py`; see `pipeline/README.md` for methods, limits and rows worth double-checking.
- Fill the two `[... quote]` placeholders in `index.html` after your interviews.
- Swap the simple figures for your Canva illustrations if you'd like (the `<svg>` inside each `.kid`).
- The map loads from a CDN, so it needs internet.

## Publish on GitHub Pages

1. Create a GitHub repo and push this folder to it.
2. Repo **Settings → Pages →** Source: *Deploy from a branch*, branch `main`, folder `/ (root)`.
3. The site goes live at `https://<your-username>.github.io/<repo-name>/`.
