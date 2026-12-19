window.GoldController = (() => {
  let active = false;
  let lastAction = "ESPERANDO";
  let history = [];

  function start() {
    active = true;
    lastAction = "MOTOR ACTIVADO";
    return lastAction;
  }

  function stop() {
    active = false;
    lastAction = "MOTOR DETENIDO";
    return lastAction;
  }

  function processSignal(signal, prices) {
    if (!active) {
      return { ok: false, message: "Motor detenido" };
    }

    if (GoldBasket.getStatus().count > 0) {
      return {
        ok: false,
        message: "Ya existe una cesta abierta"
      };
    }

    if (!["BUY", "SELL"].includes(signal)) {
      return {
        ok: false,
        message: "Esperando señal válida"
      };
    }

    const result = GoldBasket.openBasket(signal, prices);
    lastAction = result.message;

    return result;
  }

  function monitor(prices, costs = 0) {
    if (!active) {
      return { ok: false, message: "Motor detenido" };
    }

    const result = GoldBasket.updatePrices(prices, costs);

    if (result.ok && result.closeReady) {
      const closed = GoldBasket.closeBasket();

      history.push({
        direction: closed.positions[0].direction,
        positions: closed.positions.length,
        netProfit: result.netProfit,
        timestamp: new Date().toISOString()
      });

      lastAction = "CESTA CERRADA EN SIMULACIÓN";

      return {
        ...result,
        closed: true,
        closeResult: closed,
        message: lastAction
      };
    }

    return result;
  }

  function getStatus() {
    return {
      active,
      lastAction,
      basket: GoldBasket.getStatus(),
      history: [...history]
    };
  }

  return { start, stop, processSignal, monitor, getStatus };
})();
