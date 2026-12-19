window.GoldBasket = (() => {
  const MAX_TRADES = 5;

  let positions = [];
  let direction = null;
  let nextId = 1;

  function openBasket(signal, prices) {
    if (!["BUY", "SELL"].includes(signal)) {
      return { ok: false, message: "Señal inválida" };
    }

    if (!Array.isArray(prices) || prices.length !== MAX_TRADES) {
      return { ok: false, message: "Se necesitan 5 precios" };
    }

    if (positions.length > 0) {
      return { ok: false, message: "Ya existe una cesta abierta" };
    }

    if (prices.some(p => !Number.isFinite(p) || p <= 0)) {
      return { ok: false, message: "Precios inválidos" };
    }

    direction = signal;

    positions = prices.map(price => ({
      id: nextId++,
      direction: signal,
      entryPrice: price,
      currentPrice: price,
      grossProfit: 0
    }));

    return {
      ok: true,
      message: "5 operaciones simuladas abiertas",
      positions: getPositions()
    };
  }

  function updatePrices(prices, costs = 0) {
    if (positions.length !== 5) {
      return { ok: false, message: "No hay 5 operaciones abiertas" };
    }

    if (
      !Array.isArray(prices) ||
      prices.length !== 5 ||
      prices.some(p => !Number.isFinite(p) || p <= 0) ||
      !Number.isFinite(costs) ||
      costs < 0
    ) {
      return { ok: false, message: "Datos de precios o costes inválidos" };
    }

    positions.forEach((position, index) => {
      position.currentPrice = prices[index];

      const movement =
        position.direction === "BUY"
          ? prices[index] - position.entryPrice
          : position.entryPrice - prices[index];

      position.grossProfit = movement;
    });

    const gross = positions.reduce(
      (sum, p) => sum + p.grossProfit, 0
    );

    const net = gross - costs;

    const allPositive = positions.every(
      p => p.grossProfit > 0
    );

    const closeReady = allPositive && net > 0;

    return {
      ok: true,
      positions: getPositions(),
      grossProfit: gross,
      costs,
      netProfit: net,
      allPositive,
      closeReady,
      message: closeReady
        ? "CESTA LISTA PARA CIERRE SIMULADO"
        : "ESPERANDO BENEFICIO EN LAS 5 OPERACIONES"
    };
  }

  function closeBasket() {
    if (positions.length !== 5) {
      return { ok: false, message: "No hay cesta abierta" };
    }

    const result = {
      ok: true,
      closed: positions.length,
      positions: getPositions()
    };

    positions = [];
    direction = null;

    return result;
  }

  function getPositions() {
    return positions.map(p => ({ ...p }));
  }

  function getStatus() {
    return {
      count: positions.length,
      direction,
      maxTrades: MAX_TRADES,
      positions: getPositions()
    };
  }

  return {
    openBasket,
    updatePrices,
    closeBasket,
    getStatus
  };
})();
