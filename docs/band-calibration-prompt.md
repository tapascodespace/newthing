# Band Calibration Prompt (Reusable)

Use this prompt whenever you need to set or recalibrate min/max bands for Metric Exchange markets.

---

## The Prompt

> You are calibrating price bands for a bounded-contract prediction market exchange. Each market tracks a future financial metric (e.g., annual revenue) for a publicly traded company. The min and max values define the contract's payout range, and `(max - min) × multiplier` equals the maximum collateral a trader risks per contract.
>
> **Your goal:** Set bands that encourage price discovery without deterring retail traders through excessive collateral.
>
> **For each market, follow this process:**
>
> 1. **Find the consensus estimate.** Search for the Wall Street analyst consensus revenue estimate for the specific fiscal year/period. Use sources like StockAnalysis.com, Yahoo Finance, Seeking Alpha, or SEC filings. Note the fiscal year-end date (e.g., NVDA ends Jan, AAPL ends Sep, MSFT ends Jun).
>
> 2. **Classify the company** into one of these volatility tiers:
>    - **Stable** (AAPL, MSFT, GOOGL, AMZN): Mature, diversified revenue. Band = ±20-30% of estimate for near-term.
>    - **High Growth** (NVDA, META): AI/ad-driven acceleration, but large-cap. Band = ±40-50% of estimate for near-term.
>    - **Very Volatile** (TSLA): New product lines, regulatory risk, narrative-driven. Band = ±50% of estimate for near-term.
>    - **Alt Managers** (BX, APO, ARES, KKR, OWL, CG): Lumpy performance fees, investment income swings. Band = ±45-55% of estimate.
>
> 3. **Widen for time horizon.** For each additional year beyond the nearest reporting period, widen the band by ~30-40% (multiplicatively). This reflects compounding uncertainty.
>
> 4. **Keep bands symmetric.** The consensus estimate should sit at the arithmetic midpoint: `min = estimate - delta`, `max = estimate + delta`. This way a trader who thinks consensus is right can buy at ~50 (normalized) with equal upside/downside.
>
> 5. **Floor the minimum.** Never let `min` go below ~30-40% of the most recent actual revenue. A company's revenue rarely collapses that far — and if it does, the contract pays out at floor anyway.
>
> 6. **Round to clean numbers.** Use multiples of $5B for big tech, $1B for alt managers, $0.5B for sub-$5B companies. Clean numbers make the UI friendlier.
>
> 7. **Sanity-check collateral.** With the standard multiplier (0.01 for Mag 7, 0.1 for alt managers):
>    - Max collateral per contract should be $1-$7 for big tech
>    - Max collateral per contract should be $0.50-$3.00 for alt managers
>    - If collateral exceeds $10/contract, the band is probably too wide
>    - If collateral is under $0.10/contract, the band is too narrow or multiplier too low

---

## Quick Reference Table

| Tier | Examples | Near-term band | Per-year widening | Multiplier |
|------|----------|---------------|-------------------|------------|
| Stable | AAPL, MSFT, GOOGL, AMZN | ±25% | +30% | 0.01 |
| High Growth | NVDA, META | ±45% | +35% | 0.01 |
| Very Volatile | TSLA | ±50% | +40% | 0.01 |
| Alt Manager | BX, APO, KKR, ARES, OWL, CG | ±50% | +30% | 0.10 |

---

## Example Walkthrough

**NVDA FY2027 (ends Jan 2027):**
- Consensus estimate: ~$280B
- Classification: High Growth → ±45% = ±$126B
- Round: min = $140B, max = $420B (range = $280B)
- Collateral check: $280B × 0.01 = $2.80/contract ✓
- Midpoint: ($140 + $420) / 2 = $280 = estimate ✓

**NVDA FY2029 (ends Jan 2029, 2 years further out):**
- Consensus estimate: ~$400B
- Base band: ±45% = ±$180B
- Time widening: ×1.35² = ×1.82 → ±$328B... but floor min at $150B
- Final: min = $150B, max = $650B
- Collateral: $500B × 0.01 = $5.00/contract ✓

---

## When to Recalibrate

- After each quarterly earnings report for the company
- When a market is within 3 months of settlement (tighten the band if warranted)
- When consensus shifts by >15% due to a material event
- When adding a new fiscal year to the forward curve
