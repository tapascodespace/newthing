/**
 * Core calculation functions for bounded contracts.
 * Pure functions — no side effects. Shared between frontend and backend.
 * All monetary values rounded to 6 decimal places to match DECIMAL(20,6) schema.
 */

function roundTo6(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

export function calculateCollateral(
  price: number,
  side: 'bid' | 'ask',
  minValue: number,
  maxValue: number,
  multiplier: number,
  quantity: number
): number {
  if (side === 'bid') {
    // Long: max loss if metric = MIN
    return roundTo6((price - minValue) * multiplier * quantity);
  } else {
    // Short: max loss if metric = MAX
    return roundTo6((maxValue - price) * multiplier * quantity);
  }
}

export function calculateMaxProfit(
  price: number,
  side: 'bid' | 'ask',
  minValue: number,
  maxValue: number,
  multiplier: number,
  quantity: number
): number {
  if (side === 'bid') {
    return roundTo6((maxValue - price) * multiplier * quantity);
  } else {
    return roundTo6((price - minValue) * multiplier * quantity);
  }
}

export function calculateSettlementPayout(
  actualValue: number,
  side: 'long' | 'short',
  minValue: number,
  maxValue: number,
  multiplier: number,
  quantity: number
): number {
  const clampedValue = Math.min(Math.max(actualValue, minValue), maxValue);
  if (side === 'long') {
    return roundTo6((clampedValue - minValue) * multiplier * quantity);
  } else {
    return roundTo6((maxValue - clampedValue) * multiplier * quantity);
  }
}

export function calculateExitPnL(
  entryPrice: number,
  exitPrice: number,
  side: 'long' | 'short',
  multiplier: number,
  quantity: number
): number {
  if (side === 'long') {
    return roundTo6((exitPrice - entryPrice) * multiplier * quantity);
  } else {
    return roundTo6((entryPrice - exitPrice) * multiplier * quantity);
  }
}
