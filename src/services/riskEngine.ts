

interface AtrResult {
  atr: number;
  suggestedSL: number;
  suggestedTP: number;
}

/**
 * Calculates RSI (Relative Strength Index)
 */
export function calculateRsi(prices: number[], period = 14): number {
  if (prices.length <= period) return 50;

  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const difference = prices[i] - prices[i - 1];
    if (difference >= 0) gains += difference;
    else losses -= difference;
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  for (let i = period + 1; i < prices.length; i++) {
    const difference = prices[i] - prices[i - 1];
    const gain = difference >= 0 ? difference : 0;
    const loss = difference < 0 ? -difference : 0;

    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

/**
 * Calculates EMA history (Exponential Moving Average)
 */
export function calculateEmaHistory(prices: number[], period: number): number[] {
  if (prices.length === 0) return [];
  const k = 2 / (period + 1);
  const emaHistory: number[] = [prices[0]];
  for (let i = 1; i < prices.length; i++) {
    emaHistory.push(prices[i] * k + emaHistory[i - 1] * (1 - k));
  }
  return emaHistory;
}

/**
 * Calculates MACD (Moving Average Convergence Divergence)
 */
export function calculateMacd(prices: number[]): { macd: number; signal: number; histogram: number } {
  if (prices.length < 26) return { macd: 0, signal: 0, histogram: 0 };

  const ema12 = calculateEmaHistory(prices, 12);
  const ema26 = calculateEmaHistory(prices, 26);

  const macdLine = ema12.map((v, i) => v - ema26[i]);
  const signalLineHistory = calculateEmaHistory(macdLine, 9);

  const currentMacd = macdLine[macdLine.length - 1];
  const currentSignal = signalLineHistory[signalLineHistory.length - 1];

  return {
    macd: currentMacd,
    signal: currentSignal,
    histogram: currentMacd - currentSignal
  };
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
  } catch {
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
