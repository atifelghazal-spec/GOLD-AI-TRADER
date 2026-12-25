window.GoldScalpingEngine = (() => {
  "use strict";

  const CONFIG = {
    riskPercent: 0.25,
    dailyLossPercent: 1,
    stopATR: 1.5,
    targetR: 2,
    breakEvenR: 1,
    trailingStartR: 1.5,
    trailingDistanceR: 0.75,
    positions: 5
  };

  function plan({direction, entry, atr, equity, dailyLoss, units}) {
    if (!["BUY", "SELL"].includes(direction))
      return {allowed:false, reason:"Dirección inválida"};

    if (![entry, atr, equity, dailyLoss, units].every(Number.isFinite) ||
        entry <= 0 || atr <= 0 || equity <= 0 || dailyLoss < 0 || units <= 0)
      return {allowed:false, reason:"Datos de entrada inválidos"};

    if (dailyLoss >= equity * CONFIG.dailyLossPercent / 100)
      return {allowed:false, reason:"Límite diario de pérdidas alcanzado"};

    const distance = Math.max(atr * CONFIG.stopATR, entry * 0.00015);
    const totalRisk = distance * units * CONFIG.positions;
    const maxRisk = equity * CONFIG.riskPercent / 100;

    if (totalRisk > maxRisk)
      return {allowed:false, reason:"Riesgo de la cesta superior al 0,25% del balance"};

    return {
      allowed:true,
      stopDistance:distance,
      targetDistance:distance * CONFIG.targetR,
      totalRisk,
      maxRisk
    };
  }

  function createPosition(id, direction, entry, units, plan) {
    return {
      id, direction, entry, current:entry, units,
      profit:0,
      initialStop:direction === "BUY"
        ? entry - plan.stopDistance : entry + plan.stopDistance,
      stop:direction === "BUY"
        ? entry - plan.stopDistance : entry + plan.stopDistance,
      target:direction === "BUY"
        ? entry + plan.targetDistance : entry - plan.targetDistance,
      riskDistance:plan.stopDistance
    };
  }

  function manage(p, price) {
    p.current = price;
    const buy = p.direction === "BUY";
    const favorable = buy ? price - p.entry : p.entry - price;

    if (favorable >= p.riskDistance * CONFIG.breakEvenR) {
      p.stop = buy
        ? Math.max(p.stop, p.entry)
        : Math.min(p.stop, p.entry);
    }

    if (favorable >= p.riskDistance * CONFIG.trailingStartR) {
      const trailing = buy
        ? price - p.riskDistance * CONFIG.trailingDistanceR
        : price + p.riskDistance * CONFIG.trailingDistanceR;

      p.stop = buy
        ? Math.max(p.stop, trailing)
        : Math.min(p.stop, trailing);
    }

    p.profit = (buy ? price - p.entry : p.entry - price) * p.units;

    if (buy && price <= p.stop) return "STOP LOSS / BREAK EVEN / TRAILING";
    if (!buy && price >= p.stop) return "STOP LOSS / BREAK EVEN / TRAILING";
    if (buy && price >= p.target) return "TAKE PROFIT";
    if (!buy && price <= p.target) return "TAKE PROFIT";

    return null;
  }

  return {CONFIG, plan, createPosition, manage};
})();
