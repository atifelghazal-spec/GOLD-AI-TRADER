window.GoldPriceFeed = (() => {
  let timer = null;
  let busy = false;
  let market = "XAUUSD";
  let lastUpdate = null;

  function endpoint() {
    return market === "BTCUSD"
      ? "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd"
      : "https://api.gold-api.com/price/XAU";
  }

  async function fetchPrice(onPrice, onError) {
    if (busy) return;
    busy = true;
    try {
      const response = await fetch(endpoint(), {
        cache: "no-store",
        headers: { "Accept": "application/json" }
      });
      if (!response.ok) throw new Error("Error HTTP " + response.status);
      const data = await response.json();
      const price = market === "BTCUSD" ? data?.bitcoin?.usd : data?.price;
      if (!Number.isFinite(price) || price <= 0) throw new Error("Precio recibido inválido");
      lastUpdate = { price, updatedAt: new Date().toISOString(), currency: "USD", market };
      onPrice(lastUpdate);
    } catch (error) {
      if (onError) onError(error.message || "No se pudo obtener el precio");
    } finally {
      busy = false;
    }
  }

  function start(onPrice, onError) {
    stop();
    fetchPrice(onPrice, onError);
    timer = setInterval(() => fetchPrice(onPrice, onError), 30000);
  }
  function stop() {
    if (timer !== null) clearInterval(timer);
    timer = null;
  }
  function setMarket(value) {
    market = value === "BTCUSD" ? "BTCUSD" : "XAUUSD";
    lastUpdate = null;
  }
  function status() { return { running: timer !== null, market, lastUpdate }; }
  return { start, stop, setMarket, status };
})();
