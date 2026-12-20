(() => {
  let running = false;
  let samples = [];
  let feedStarted = false;

  function status(message) {
    let el = document.getElementById("gold-status");
    if (!el) {
      el = document.createElement("p");
      el.id = "gold-status";
      document.querySelector("main")?.appendChild(el);
    }
    el.textContent = message;
  }

  function showPrice(data) {
    let el = document.getElementById("gold-price");
    if (!el) {
      el = document.createElement("p");
      el.id = "gold-price";
      document.querySelector("main")?.appendChild(el);
    }
    el.textContent = `Oro XAU: ${data.price} ${data.currency}`;
  }

  function showSignal(signal) {
    let el = document.getElementById("gold-signal");
    if (!el) {
      el = document.createElement("p");
      el.id = "gold-signal";
      document.querySelector("main")?.appendChild(el);
    }
    el.textContent = "Señal: " + signal;
  }

  function onPrice(data) {
    showPrice(data);
    samples.push({
      time: Date.now(),
      close: data.price
    });
    if (samples.length > 200) samples.shift();

    if (samples.length < 30) {
      status(`Recopilando precios: ${samples.length}/30`);
      showSignal("ESPERANDO DATOS");
      return;
    }

    try {
      const closes = samples.map(x => x.close);
      let result = null;

      if (window.GoldMarketAnalyzer?.analyze) {
        result = window.GoldMarketAnalyzer.analyze(closes);
      } else if (window.GoldAI?.analyze) {
        result = window.GoldAI.analyze(closes);
      }

      const signal =
        result?.signal || result?.action || result?.decision || "WAIT";

      showSignal(signal);
      status("Bot activo · análisis actualizado");
    } catch (e) {
      status("Error de análisis: " + e.message);
    }
  }

  function start() {
    if (running) return;
    if (!window.GoldPriceFeed) {
      status("ERROR: no se ha cargado el módulo de precios");
      return;
    }

    running = true;
    samples = [];
    status("Conectando con el precio del oro...");

    window.GoldPriceFeed.start(
      onPrice,
      error => status("Error de precio: " + error)
    );
  }

  function stop() {
    running = false;
    window.GoldPriceFeed?.stop();
    status("Bot detenido · modo simulación");
  }

  function bind() {
    ["start", "gold-start"].forEach(id => {
      document.getElementById(id)?.addEventListener("click", start);
    });
    ["stop", "gold-stop"].forEach(id => {
      document.getElementById(id)?.addEventListener("click", stop);
    });
    status("Preparado · pulsa ACTIVAR ROBOT");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }
})();
