window.GoldAI = (() => {
  let observations = 0;
  let lastAnalysis = null;

  function analyze(candles) {
    observations++;
    const market = GoldMarketAnalyzer.analyze(candles);

    if (!market.valid) {
      return {
        valid:false,
        action:"WAIT",
        reason:market.reason
      };
    }

    lastAnalysis = market;
    return market;
  }

  function status() {
    return {
      mode:"REAL PRICE / PAPER TRADING",
      market:"XAUUSD",
      observations,
      lastAnalysis
    };
  }

  return {analyze,status};
})();
