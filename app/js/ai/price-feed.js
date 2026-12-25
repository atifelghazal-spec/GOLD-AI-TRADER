window.GoldPriceFeed = (() => {
  let timer = null;
  let busy = false;
  let market = "XAUUSD";
  let lastUpdate = null;

  function endpoint(symbol) {
    return symbol === "BTCUSD"
      ? "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd"
      : "https://api.gold-api.com/price/XAU";
  }

  async function fetchPrice(onPrice, onError) {
    if (busy) return;
    busy = true;
    const requestedMarket = market;

    try {
      const response = await fetch(endpoint(requestedMarket), {
        cache: "no-store",
        headers: { "Accept": "application/json" }
      });

      if (!response.ok) {
        throw new Error("Error HTTP " + response.status);
      }

      const data = await response.json();
      const rawPrice = requestedMarket === "BTCUSD"
        ? data?.bitcoin?.usd
        : data?.price;

      const price = Number(rawPrice);

      if (!Number.isFinite(price) || price <= 0) {
        throw new Error("El proveedor no ha devuelto un precio válido");
      }

      if (requestedMarket !== market) return;

      lastUpdate = {
        price,
        updatedAt: new Date().toISOString(),
        currency: "USD",
        market: requestedMarket
      };

      onPrice(lastUpdate);

    } catch (error) {
      if (onError) onError(error.message || "Error de conexión");
    } finally {
      busy = false;
    }
  }

  function start(onPrice, onError) {
    stop();
    fetchPrice(onPrice, onError);
    timer = setInterval(() => fetchPrice(onPrice, onError), 5000);
  }

  function stop() {
    if (timer !== null) clearInterval(timer);
    timer = null;
  }

  function setMarket(value) {
    market = value === "BTCUSD" ? "BTCUSD" : "XAUUSD";
    lastUpdate = null;
  }

  function status() {
    return { running: timer !== null, market, lastUpdate };
  }

  return { start, stop, setMarket, status };
})();
