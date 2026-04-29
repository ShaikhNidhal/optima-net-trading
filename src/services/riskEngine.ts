

interface AtrResult {
  atr: number;
  suggestedSL: number;
  suggestedTP: number;
}

/**
 * Fetches the last N 1-minute candles and calculates ATR (Average True Range).
 * Returns ATR + suggested SL/TP for a given entry price.
 */
export async function calculateAtr(symbol: string, entryPrice: number, period = 14): Promise<AtrResult> {
  try {
    const response = await fetch(
      `https://api.binance.com/api/v3/klines?symbol=${symbol.toUpperCase()}&interval=1h&limit=${period + 1}`
    );
    const candles = await response.json();

    if (!Array.isArray(candles) || candles.length < 2) {
      throw new Error("Not enough candle data");
    }

    // Calculate True Range for each candle
    const trValues: number[] = [];
    for (let i = 1; i < candles.length; i++) {
      const high = parseFloat(candles[i][2]);
      const low = parseFloat(candles[i][3]);
      const prevClose = parseFloat(candles[i - 1][4]);
      const tr = Math.max(high - low, Math.abs(high - prevClose), Math.abs(low - prevClose));
      trValues.push(tr);
    }

    // ATR = simple average of TR values
    const atr = trValues.reduce((sum, v) => sum + v, 0) / trValues.length;

    return {
      atr,
      suggestedSL: entryPrice - atr * 1.5,
      suggestedTP: entryPrice + atr * 3.0,
    };
  } catch (err) {
    // Fallback: rough estimate of 1% SL and 2% TP
    return {
      atr: entryPrice * 0.01,
      suggestedSL: entryPrice * 0.99,
      suggestedTP: entryPrice * 1.02,
    };
  }
}

/**
 * Calculates how many units to buy given risk parameters.
 * Units = (accountBalance * riskPct / 100) / stopLossDistance
 */
export function calculatePositionSize(
  accountBalance: number,
  riskPct: number,
  entryPrice: number,
  stopLossPrice: number
): { riskAmount: number; stopDistance: number; units: number; positionValue: number } {
  const riskAmount = accountBalance * (riskPct / 100);
  const stopDistance = Math.abs(entryPrice - stopLossPrice);
  const units = stopDistance > 0 ? riskAmount / stopDistance : 0;
  const positionValue = units * entryPrice;
  return { riskAmount, stopDistance, units, positionValue };
}
