window.GoldPriceFeed = (() => {
  const URL = "https://api.gold-api.com/price/XAU";
  let timer = null;
  let busy = false;
  let lastUpdate = null;

  async function fetchPrice(onPrice,onError) {
    if (busy) return;
    busy = true;

    try {
      const response = await fetch(URL,{
        cache:"no-store",
        headers:{"Accept":"application/json"}
      });

      if (!response.ok) {
        throw new Error("Error HTTP "+response.status);
      }

      const data = await response.json();

      if (!Number.isFinite(data.price) || data.price <= 0) {
        throw new Error("Precio recibido inválido");
      }

      const updated = Date.parse(data.updatedAt);
      if (!Number.isFinite(updated) ||
          Date.now()-updated > 120000 ||
          updated-Date.now() > 30000) {
        throw new Error("Precio demasiado antiguo");
      }

      lastUpdate = {
        price:data.price,
        updatedAt:data.updatedAt,
        currency:data.currency || "USD"
      };

      onPrice(lastUpdate);

    } catch(error) {
      if (onError) onError(error.message);
    } finally {
      busy = false;
    }
  }

  function start(onPrice,onError) {
    stop();
    fetchPrice(onPrice,onError);
    timer = setInterval(
      () => fetchPrice(onPrice,onError),
      30000
    );
  }

  function stop() {
    if (timer !== null) clearInterval(timer);
    timer = null;
  }

  function status() {
    return {running:timer !== null,lastUpdate};
  }

  return {start,stop,status};
})();
