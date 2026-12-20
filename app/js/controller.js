window.GoldController = (() => {
  let active = false;
  let position = null;
  let history = [];
  let lastAction = "ESPERANDO PRECIOS";
  let dayKey = new Date().toISOString().slice(0,10);

  const account = {
    equity:10000,
    dailyLoss:0,
    openPositions:0
  };

  function resetDailyLoss() {
    const today = new Date().toISOString().slice(0,10);
    if (today !== dayKey) {
      dayKey = today;
      account.dailyLoss = 0;
    }
  }

  function start() {
    active = true;
    lastAction = "ESPERANDO DATOS";
    return lastAction;
  }

  function stop() {
    active = false;
    lastAction = "MOTOR DETENIDO";
    return lastAction;
  }

  function ingestCandles(candles,spreadEstimate) {
    if (!active) {
      return {action:"WAIT",reason:"Motor detenido"};
    }

    resetDailyLoss();

    const market = GoldAI.analyze(candles);
    if (!market.valid) {
      lastAction = market.reason;
      return {action:"WAIT",reason:market.reason};
    }

    const price = market.price;

    if (position) {
      const exit = GoldEntryExit.manage(position,price);

      if (exit.close) {
        const movement = position.direction === "BUY"
          ? price-position.entryPrice
          : position.entryPrice-price;

        // Unidades expresadas en onzas ficticias.
        // Coste estimado, no spread real de un bróker.
        const estimatedCost = spreadEstimate*position.units;
        const profit = movement*position.units-estimatedCost;

        GoldLearning.record({
          profit,
          direction:position.direction,
          reason:exit.reason
        });

        const closed = {
          direction:position.direction,
          entry:position.entryPrice,
          exit:price,
          units:position.units,
          profit,
          reason:exit.reason,
          timestamp:new Date().toISOString()
        };

        history.push(closed);
        if (history.length > 500) history.shift();

        account.equity += profit;
        if (profit < 0) {
          account.dailyLoss += Math.abs(profit);
        }

        position = null;
        account.openPositions = 0;
        lastAction = "OPERACIÓN CERRADA";

        return {
          action:"CLOSED",
          profit,
          reason:exit.reason
        };
      }

      return {action:"HOLD",price};
    }

    const risk = GoldRiskManager.validate(account);
    if (!risk.allowed) {
      lastAction = risk.reason;
      return {action:"WAIT",reason:risk.reason};
    }

    const decision = GoldEntryExit.evaluate(market,spreadEstimate);
    if (decision.action === "WAIT") {
      lastAction = decision.reason;
      return decision;
    }

    const units = Math.min(
      GoldRiskManager.config.maxUnits,
      risk.maxRiskMoney/decision.stopDistance
    );

    if (!Number.isFinite(units) || units <= 0) {
      return {action:"WAIT",reason:"Tamaño inválido"};
    }

    position = {
      direction:decision.action,
      entryPrice:price,
      units,
      stopLoss:decision.action === "BUY"
        ? price-decision.stopDistance
        : price+decision.stopDistance,
      takeProfit:decision.action === "BUY"
        ? price+decision.targetDistance
        : price-decision.targetDistance
    };

    account.openPositions = 1;
    lastAction = "OPERACIÓN SIMULADA ABIERTA";

    return {
      action:decision.action,
      entry:price,
      units,
      stopLoss:position.stopLoss,
      takeProfit:position.takeProfit,
      reason:decision.reason
    };
  }

  function getStatus() {
    return {
      active,
      lastAction,
      position,
      history:[...history],
      account:{...account},
      stats:GoldLearning.statistics(),
      ai:GoldAI.status()
    };
  }

  return {start,stop,ingestCandles,getStatus};
})();
