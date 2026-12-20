window.GoldAI = (() => {
  let observations = 0;
  let lastAnalysis = null;
  let selectedMarket = "XAUUSD";

  function analyze(candles, symbol = selectedMarket) {
    observations++;
    selectedMarket = symbol === "BTCUSD" ? "BTCUSD" : "XAUUSD";
    const market = GoldMarketAnalyzer.analyze(candles, selectedMarket);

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
      market:selectedMarket,
      observations,
      lastAnalysis
    };
  }

  return {analyze,status};
})();
