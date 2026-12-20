window.GoldLearning = (() => {
  const KEY = "gold_ai_learning_v2";

  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(value) ? value : [];
    } catch(e) {
      return [];
    }
  }

  function record(operation) {
    if (!operation || !Number.isFinite(operation.profit)) {
      return false;
    }

    const history = read();
    history.push({
      profit:operation.profit,
      direction:operation.direction || "UNKNOWN",
      reason:operation.reason || "",
      timestamp:new Date().toISOString()
    });

    try {
      localStorage.setItem(KEY,JSON.stringify(history.slice(-2000)));
      return true;
    } catch(e) {
      return false;
    }
  }

  function statistics() {
    const history = read();
    const wins = history.filter(x => x.profit > 0).length;
    const losses = history.filter(x => x.profit < 0).length;
    const total = history.reduce((s,x) => s+x.profit,0);

    return {
      totalTrades:history.length,
      wins,
      losses,
      winRate:history.length ? wins/history.length*100 : 0,
      totalProfit:total,
      history
    };
  }

  return {record,statistics};
})();
