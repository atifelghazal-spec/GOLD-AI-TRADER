(() => {
  "use strict";

  let started = false;
  let samples = [];
  let lastResult = null;
  let lastPrice = null;

  const root = document.querySelector("main") || document.body;

  root.innerHTML = `
    <div class="trader">

      <header class="topbar">
        <div>
          <div class="brand">GOLD <span>AI</span> TRADER</div>
          <div class="subtitle">INTELLIGENT GOLD TRADING SYSTEM</div>
        </div>
        <div class="connection">
          <span id="connection-dot" class="dot"></span>
          <span id="connection-text">DESCONECTADO</span>
        </div>
      </header>

      <section class="hero">
        <div class="section-label">MERCADO · XAU/USD</div>
        <div class="price" id="live-price">---.-- <small>USD</small></div>
        <div class="price-info">
          <span id="live-updated">Esperando cotización...</span>
          <span class="market-tag">ORO / USD</span>
        </div>
        <div class="chart-wrap">
          <svg id="price-chart" viewBox="0 0 600 180"
               preserveAspectRatio="none">
            <line x1="0" y1="45" x2="600" y2="45" class="chart-grid"/>
            <line x1="0" y1="90" x2="600" y2="90" class="chart-grid"/>
            <line x1="0" y1="135" x2="600" y2="135" class="chart-grid"/>
            <polyline id="chart-line" points="" class="chart-line"/>
          </svg>
          <div class="chart-footer">
            <span>ÚLTIMAS MUESTRAS</span>
            <span id="sample-count">0 / 30</span>
          </div>
        </div>
      </section>

      <section class="robot-card">
        <div>
          <div class="section-label">ESTADO DEL ROBOT</div>
          <div id="live-status" class="robot-status">PREPARADO</div>
          <div id="live-message" class="muted">Pulsa iniciar para comenzar.</div>
        </div>
        <div class="robot-icon">AI</div>
      </section>

      <section class="signal-card">
        <div class="section-label">SEÑAL DEL MERCADO</div>
        <div id="live-signal" class="signal wait">WAIT</div>
        <div id="signal-detail" class="muted">Esperando datos suficientes.</div>
      </section>

      <section class="stats-grid">
        <div class="stat-card">
          <div class="section-label">SALDO SIMULADO</div>
          <div id="balance" class="stat-value">10,000.00 $</div>
        </div>
        <div class="stat-card">
          <div class="section-label">RESULTADO TOTAL</div>
          <div id="total-profit" class="stat-value">+0.00 $</div>
        </div>
        <div class="stat-card">
          <div class="section-label">OPERACIONES</div>
          <div id="trade-count" class="stat-value">0</div>
        </div>
        <div class="stat-card">
          <div class="section-label">OPERACIONES POSITIVAS</div>
          <div id="win-rate" class="stat-value">0%</div>
        </div>
      </section>

      <section class="section-card">
        <div class="section-heading">OPERACIÓN ABIERTA</div>
        <div id="open-position" class="empty-state">
          No hay ninguna operación abierta.
        </div>
      </section>

      <section class="section-card">
        <div class="section-heading">HISTORIAL DE OPERACIONES</div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>TIPO</th>
                <th>ENTRADA</th>
                <th>SALIDA</th>
                <th>RESULTADO</th>
              </tr>
            </thead>
            <tbody id="history-body">
              <tr><td colspan="4" class="empty-cell">Todavía no hay operaciones.</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="controls">
        <button id="live-start" class="start-button">▶ INICIAR ROBOT</button>
        <button id="live-stop" class="stop-button">■ DETENER ROBOT</button>
      </section>

      <div class="disclaimer">
        MODO SIMULACIÓN · No se envían órdenes reales a un bróker.
        El precio público spot no es una cotización ejecutable.
        Los resultados simulados no garantizan beneficios reales.
      </div>
    </div>
  `;

  const $ = id => document.getElementById(id);

  const money = value =>
    Number(value || 0).toLocaleString("es-ES", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });

  function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
  }

  function setConnection(connected) {
    $("connection-dot").classList.toggle("connected", connected);
    setText("connection-text", connected ? "CONECTADO" : "DESCONECTADO");
  }

  function setSignal(action, detail) {
    const signal = $("live-signal");
    signal.textContent = action || "WAIT";
    signal.className = "signal " +
      (action === "BUY" ? "buy" :
       action === "SELL" ? "sell" : "wait");

    setText("signal-detail", detail || "Analizando mercado.");
  }

  function drawChart() {
    const values = samples.map(item => item.close);
    if (values.length < 2) return;

    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;

    const points = values.map((value, index) => {
      const x = index / (values.length - 1) * 600;
      const y = 165 - ((value - min) / range) * 150;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");

    $("chart-line").setAttribute("points", points);
  }

  function renderHistory(history) {
    const body = $("history-body");
    body.innerHTML = "";

    if (!history.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 4;
      cell.className = "empty-cell";
      cell.textContent = "Todavía no hay operaciones cerradas.";
      row.appendChild(cell);
      body.appendChild(row);
      return;
    }

    history.slice().reverse().slice(0, 20).forEach(trade => {
      const row = document.createElement("tr");
      const values = [
        trade.direction,
        money(trade.entry),
        money(trade.exit),
        (trade.profit >= 0 ? "+" : "") + money(trade.profit) + " $"
      ];

      values.forEach((value, index) => {
        const cell = document.createElement("td");
        cell.textContent = value;
        if (index === 0) {
          cell.className = trade.direction === "BUY" ? "buy-text" : "sell-text";
        }
        if (index === 3) {
          cell.className = trade.profit >= 0 ? "buy-text" : "sell-text";
        }
        row.appendChild(cell);
      });

      body.appendChild(row);
    });
  }

  function renderPosition(position) {
    const box = $("open-position");

    if (!position) {
      box.textContent = "No hay ninguna operación abierta.";
      box.className = "empty-state";
      return;
    }

    box.className = "position-grid";

    const items = [
      ["DIRECCIÓN", position.direction],
      ["ENTRADA", money(position.entryPrice) + " $"],
      ["STOP LOSS", money(position.stopLoss) + " $"],
      ["TAKE PROFIT", money(position.takeProfit) + " $"],
      ["UNIDADES SIMULADAS", Number(position.units).toFixed(4)]
    ];

    box.innerHTML = "";

    items.forEach(([label, value]) => {
      const item = document.createElement("div");
      item.className = "position-item";

      const heading = document.createElement("span");
      heading.textContent = label;

      const content = document.createElement("strong");
      content.textContent = value;

      item.append(heading, content);
      box.appendChild(item);
    });
  }

  function refreshAccount() {
    if (!window.GoldController) return;

    const status = GoldController.getStatus();
    const account = status.account;
    const history = status.history || [];
    const profit = account.equity - 10000;
    const wins = history.filter(item => item.profit > 0).length;
    const winRate = history.length
      ? wins / history.length * 100
      : 0;

    setText("balance", money(account.equity) + " $");

    const total = $("total-profit");
    total.textContent = (profit >= 0 ? "+" : "") + money(profit) + " $";
    total.className = "stat-value " +
      (profit >= 0 ? "buy-text" : "sell-text");

    setText("trade-count", String(history.length));
    setText("win-rate", winRate.toFixed(1) + "%");

    renderPosition(status.position);
    renderHistory(history);
  }

  function start() {
    if (started) return;

    if (!window.GoldPriceFeed || !window.GoldController) {
      setText("live-status", "ERROR");
      setText("live-message", "No se han cargado los módulos del robot.");
      return;
    }

    started = true;
    samples = [];
    lastResult = null;

    try {
      GoldController.start();
      setText("live-status", "CONECTANDO");
      setText("live-message", "Conectando con el precio público del oro...");
      setConnection(false);
      setSignal("WAIT", "Esperando datos del mercado.");

      GoldPriceFeed.start(onPrice, onError);
    } catch (error) {
      started = false;
      setText("live-status", "ERROR");
      setText("live-message", error.message);
    }
  }

  function stop() {
    started = false;

    if (window.GoldPriceFeed &&
        typeof GoldPriceFeed.stop === "function") {
      GoldPriceFeed.stop();
    }

    if (window.GoldController) {
      GoldController.stop();
    }

    setText("live-status", "DETENIDO");
    setText("live-message", "Análisis detenido.");
    setConnection(false);
    refreshAccount();
  }

  function onPrice(data) {
    if (!started || !data || !Number.isFinite(Number(data.price))) return;

    lastPrice = Number(data.price);
    setConnection(true);

    setText("live-price", money(lastPrice) + " USD");

    const updated = data.updatedAt ? new Date(data.updatedAt) : new Date();
    setText("live-updated",
      "Última actualización: " +
      (Number.isNaN(updated.getTime())
        ? new Date().toLocaleTimeString()
        : updated.toLocaleTimeString()));

    const previous = samples.length
      ? samples[samples.length - 1].close
      : lastPrice;

    samples.push({
      open: previous,
      high: Math.max(previous, lastPrice) + 0.01,
      low: Math.min(previous, lastPrice) - 0.01,
      close: lastPrice
    });

    if (samples.length > 200) samples.shift();

    setText("sample-count", samples.length + " / 30");
    drawChart();

    if (samples.length < 30) {
      setText("live-status", "RECOGIENDO DATOS");
      setText("live-message",
        "Datos recibidos. Preparando el análisis del mercado.");
      setSignal("WAIT", "Necesitamos 30 muestras para iniciar el análisis.");
      return;
    }

    try {
      const result = GoldController.ingestCandles(samples, 0.50);
      lastResult = result;

      setText("live-status", "ANALIZANDO");

      if (result.action === "BUY" || result.action === "SELL") {
        setSignal(result.action, result.reason || "Señal detectada.");
        setText("live-message",
          "Entrada simulada: " + money(result.entry) + " USD");
      } else if (result.action === "CLOSED") {
        setSignal("WAIT", "Operación cerrada: " + result.reason);
        setText("live-message",
          "Resultado de la operación: " +
          (result.profit >= 0 ? "+" : "") + money(result.profit) + " USD");
      } else if (result.action === "HOLD") {
        setSignal("WAIT", "Operación abierta. Esperando condición de salida.");
        setText("live-message", "Gestionando la operación abierta.");
      } else {
        setSignal("WAIT", result.reason || "Sin señal válida por ahora.");
        setText("live-message", result.reason || "Analizando mercado.");
      }

      refreshAccount();
    } catch (error) {
      setText("live-status", "ERROR DE ANÁLISIS");
      setText("live-message", error.message);
    }
  }

  function onError(message) {
    setConnection(false);
    setText("live-status", "ERROR DE CONEXIÓN");
    setText("live-message", String(message || "No se pudo obtener el precio."));
  }

  $("live-start").addEventListener("click", start);
  $("live-stop").addEventListener("click", stop);

  refreshAccount();
  setText("live-status", "PREPARADO");
  setText("live-message", "Pulsa INICIAR ROBOT para comenzar.");
  console.log("GOLD AI TRADER: panel profesional cargado");
})();
