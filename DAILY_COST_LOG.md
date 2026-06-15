# Daily Cost Log — AI Job Assistant Platform

> Filled out at end of each day. Submitted at standup. Public number.
>
> **Tracks Claude (Anthropic API) spend only.** Adzuna and Groq are on free tiers; MongoDB is local/Atlas free tier. Claude is the only paid meter running.

## §5. The Daily Cost Log

| Day | Spend (USD) | Sessions | Hours coding | $/hour |
| --- | --- | --- | --- | --- |
| Thu May 7 | 47.93 | 2 | 7.0 | 6.85 |
| Fri May 8 | 55.07 | 2 | 5.5 | 10.01 |
| Sat May 9 | 49.29 | 4 | 3.5 | 14.08 |
| **Total** | **152.29** | **8** | **16.0** | **9.52** |

---

### How to fill in

- **Spend (USD):** total Anthropic API spend for the day (Claude Code usage). Check via `/cost` slash command or your Anthropic console billing page. This is the only API meter we track — Adzuna and Groq are on free tiers.
- **Sessions:** number of Claude Code sessions started that day.
- **Hours coding:** wall-clock time actively spent in Claude Code (rough estimate is fine — round to 0.5h).
- **$/hour:** `Spend ÷ Hours coding`. The number that tells you whether the assist was worth it.
- **Notes:** what you built, what blew up, anything that explains a spike or a cheap day. Examples: "burned 30 min on a hallucinated import", "Plan mode saved a refactor", "Opus auto-mode for whole session".

Update at end of day. Recompute the `Total` row on the last day.
