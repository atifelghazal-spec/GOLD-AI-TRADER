window.GoldMarketAnalyzer = (() => {
  function ema(values, period) {
    const k = 2 / (period + 1);
    let result = values[0];
    for (let i = 1; i < values.length; i++) {
      result = values[i] * k + result * (1 - k);
    }
    return result;
  }

  function analyze(candles, symbol = "XAUUSD") {
    if (!Array.isArray(candles) || candles.length < 30) {
      return {valid:false, action:"WAIT", reason:"Esperando 30 muestras"};
    }

    const valid = candles.every(c =>
      c && Number.isFinite(c.open) &&
      Number.isFinite(c.high) &&
      Number.isFinite(c.low) &&
      Number.isFinite(c.close) &&
      c.low > 0 &&
      c.high >= Math.max(c.open,c.close) &&
      c.low <= Math.min(c.open,c.close)
    );

    if (!valid) {
      return {valid:false,action:"WAIT",reason:"Datos inválidos"};
    }

    const closes = candles.map(c => c.close);
    const fast = ema(closes.slice(-30),9);
    const slow = ema(closes.slice(-30),21);

    let gains = 0, losses = 0;
    for (let i = closes.length - 14; i < closes.length; i++) {
      const change = closes[i] - closes[i-1];
      if (change > 0) gains += change;
      else losses -= change;
    }

    const rsi = losses === 0 ? 100 :
      100 - 100 / (1 + gains / losses);

    let atr = 0;
    for (let i = candles.length - 14; i < candles.length; i++) {
      const c = candles[i];
      const prev = candles[i-1].close;
      atr += Math.max(
        c.high-c.low,
        Math.abs(c.high-prev),
        Math.abs(c.low-prev)
      );
    }
    atr /= 14;

    let score = 0;
    if (fast > slow) score++;
    if (fast < slow) score--;
    if (rsi > 50 && rsi < 70) score++;
    if (rsi < 50 && rsi > 30) score--;

    const action = score === 2 ? "BUY" :
      score === -2 ? "SELL" : "WAIT";

    return {
      valid:true,
      market:symbol === "BTCUSD" ? "BTCUSD" : "XAUUSD",
      price:closes[closes.length-1],
      emaFast:fast,
      emaSlow:slow,
      rsi,
      atr,
      score,
      action,
      timestamp:new Date().toISOString()
    };
  }

  return {analyze};
})();
