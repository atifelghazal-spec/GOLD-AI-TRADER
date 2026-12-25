(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const money = n => Number(n || 0).toLocaleString("es-ES", {minimumFractionDigits:2, maximumFractionDigits:2});
  const todayMarket = () => [0,6].includes(new Date().getDay()) ? "BTCUSD" : "XAUUSD";
  let market = todayMarket(), marketMode = "AUTO", running = false, locked = false, samples = [], basket = [], history = [];
  let balance = 10000, lastSignal = "WAIT", lastPrice = null, cycle = 0, dailyLoss = 0;
  let waitingForReset = false;

  document.querySelector("main").innerHTML = `
    <div class="trader">
      <header class="topbar"><div><div class="brand">GOLD <span>AI</span> TRADER</div><div class="subtitle">AI MARKET ANALYSIS · MULTI-ASSET SIMULATOR</div></div><div class="connection"><span id="dot" class="dot"></span><span id="connection">DESCONECTADO</span></div></header>
      <div class="dashboard">
        <section class="left-column">
          <section class="hero"><div class="section-label">MERCADO · <span id="market-name">XAU/USD</span></div><div class="price" id="price">---.-- <small>USD</small></div><div class="price-info"><span id="updated">Esperando cotización...</span><span class="market-tag" id="market-tag">ORO / USD</span></div><div class="chart-wrap"><svg id="price-chart" viewBox="0 0 600 180" preserveAspectRatio="none"><line x1="0" y1="45" x2="600" y2="45" class="chart-grid"/><line x1="0" y1="90" x2="600" y2="90" class="chart-grid"/><line x1="0" y1="135" x2="600" y2="135" class="chart-grid"/><polyline id="chart-line" points="" class="chart-line"/></svg><div class="chart-footer"><span>ÚLTIMAS MUESTRAS</span><span id="sample-count">0 / 21</span></div></div></section>
          <section class="robot-card"><div><div class="section-label">ESTADO DEL ROBOT</div><div id="robot-status" class="robot-status">PREPARADO</div><div id="robot-message" class="muted">Pulsa INICIAR ROBOT para comenzar.</div></div><div class="robot-icon">AI</div></section>
          <section class="signal-card"><div class="section-label">SEÑAL DEL MERCADO · IA</div><div id="signal" class="signal wait">WAIT</div><div id="signal-detail" class="muted">Esperando datos suficientes para confirmar la tendencia.</div></section>
          <section class="section-card ai-analysis"><div class="section-heading">ANÁLISIS INTELIGENTE DEL MERCADO</div><div class="ai-grid"><div><span>TENDENCIA EMA 9 / 21</span><strong id="ai-trend">—</strong></div><div><span>RSI (14)</span><strong id="ai-rsi">—</strong></div><div><span>ATR (14)</span><strong id="ai-atr">—</strong></div><div><span>FUERZA DE SEÑAL</span><strong id="ai-score">—</strong></div></div><p id="ai-explanation" class="muted">La IA analizará tendencia, impulso y volatilidad cuando haya suficientes muestras.</p></section>
          <section class="section-card"><div class="section-heading">OPERACIONES ABIERTAS · <span id="position-count">0 / 5</span></div><div id="positions" class="empty-state">No hay operaciones abiertas.</div><div class="basket-total"><span>BENEFICIO NETO ESTIMADO</span><strong id="basket-profit">0,00 $</strong></div></section>
        </section>
        <aside class="right-column">
          <section class="section-card account-card"><div class="section-heading">SALDO Y RESULTADOS · SIMULACIÓN</div><div class="account-line"><span>Balance</span><strong id="balance">10.000,00 $</strong></div><div class="account-line"><span>Equity estimada</span><strong id="equity">10.000,00 $</strong></div><div class="account-line"><span>Margen usado</span><strong>—</strong></div><div class="account-line"><span>Margen libre</span><strong>—</strong></div><div class="account-line"><span>Resultado total</span><strong id="total-profit" class="buy-text">+0,00 $</strong></div></section>
          <section class="section-card"><div class="section-heading">CONFIGURACIÓN DEL SISTEMA</div><label class="switch-row"><span>Automático</span><input id="auto" type="checkbox" checked></label><label class="switch-row"><span>Bloquear nuevas entradas</span><input id="lock" type="checkbox"></label><label for="market-select">Mercado</label><select id="market-select"><option value="AUTO">AUTO · Oro entre semana / Bitcoin fin de semana</option><option value="XAUUSD">XAUUSD · Oro</option><option value="BTCUSD">BTCUSD · Bitcoin</option></select><div class="mode-grid"><button id="buy-mode" class="mode-button">BUY ONLY</button><button id="sell-mode" class="mode-button">SELL ONLY</button><button id="both-mode" class="mode-button selected">BUY + SELL</button><button id="auto-mode" class="mode-button">SEÑAL IA</button></div><label for="target">Objetivo neto por ciclo (€)</label><div class="range-row"><input id="target" type="range" min="0.75" max="1.50" step="0.05" value="1.00"><strong id="target-value">1,00 €</strong></div><label for="stop">Pérdida máxima por cesta ($)</label><input id="stop" type="number" min="1" max="100" step="0.5" value="5"><label for="units">Unidades simuladas por operación</label><input id="units" type="number" min="0.0001" max="1" step="0.0001" value="0.01"><p class="muted tiny">Las unidades son de simulación, no lotes MT5. El coste estimado de cada cesta se descuenta del resultado.</p></section>
          <section class="section-card"><div class="section-heading">ESTADÍSTICAS</div><div class="stats-grid compact"><div class="stat-card"><div class="section-label">CICLOS CERRADOS</div><div id="cycles" class="stat-value">0</div></div><div class="stat-card"><div class="section-label">OPERACIONES</div><div id="trades" class="stat-value">0</div></div><div class="stat-card"><div class="section-label">VICTORIAS</div><div id="wins" class="stat-value">0</div></div><div class="stat-card"><div class="section-label">PÉRDIDAS DIARIAS</div><div id="daily-loss" class="stat-value">0,00 $</div></div></div></section>
        </aside>
      </div>
      <section class="controls"><button id="start" class="start-button">▶ INICIAR ROBOT</button><button id="stop-btn" class="stop-button">■ DETENER ROBOT</button><button id="close" class="close-button">CERRAR CESTA</button></section>
      <section class="section-card"><div class="section-heading">HISTORIAL DE CICLOS</div><div class="table-scroll"><table><thead><tr><th>CICLO</th><th>MERCADO</th><th>DIRECCIÓN</th><th>OPERACIONES</th><th>RESULTADO</th></tr></thead><tbody id="history"><tr><td colspan="5" class="empty-cell">Todavía no hay ciclos cerrados.</td></tr></tbody></table></div></section>
      <div class="disclaimer"><strong>ANÁLISIS DE MERCADO Y OPERACIONES SIMULADAS.</strong> La IA utiliza indicadores técnicos (EMA, RSI y ATR) sobre precios públicos. Las cinco posiciones, el balance y los beneficios son simulados; no se envían órdenes reales y no se garantizan beneficios.</div>
    </div>`;

  let mode = "BOTH";
  function text(id, value) { const el=$(id); if(el) el.textContent=value; }
  function signal(action, detail) { const el=$("signal"); el.textContent=action; el.className="signal "+(action==="BUY"?"buy":action==="SELL"?"sell":"wait"); text("signal-detail",detail); }
  function drawChart(){ if(samples.length<2)return; const v=samples.map(x=>x.close),min=Math.min(...v),max=Math.max(...v),r=max-min||1; $("chart-line").setAttribute("points",v.map((p,i)=>`${i/(v.length-1)*600},${165-(p-min)/r*150}`).join(" ")); }
  function getSignal(){ return GoldAI.analyze(samples, market); }
  function renderAI(a){
    if(!a || !a.valid){text("ai-trend","Calculando");text("ai-rsi","—");text("ai-atr","—");text("ai-score","—");text("ai-explanation",a?.reason || "Esperando datos suficientes.");return;}
    text("ai-trend",a.emaFast>a.emaSlow?"ALCISTA":a.emaFast<a.emaSlow?"BAJISTA":"LATERAL");
    text("ai-rsi",Number(a.rsi).toFixed(1));text("ai-atr",money(a.atr));text("ai-score",`${a.score>0?"+":""}${a.score} / 2`);
    const trend=a.emaFast>a.emaSlow?"EMA rápida por encima de EMA lenta":a.emaFast<a.emaSlow?"EMA rápida por debajo de EMA lenta":"EMAs sin dirección clara";
    const momentum=a.rsi>=70?"RSI en zona alta":a.rsi<=30?"RSI en zona baja":`RSI en zona neutral (${a.rsi.toFixed(1)})`;
    text("ai-explanation",`${trend}. ${momentum}. ATR ${money(a.atr)}: mide la volatilidad. Señal basada en confluencia técnica; no predice ni garantiza el próximo movimiento.`);
  }
  function targetUsd(){ return Number($("target").value)*1.05; }
  function costUsd(){ return 0.10; }
  function openCycle(direction){
    if(basket.length||locked||!$("auto").checked||mode==="LOCK")return;
    if(dailyLoss >= balance * 0.01){text("robot-status","LÍMITE DIARIO");text("robot-message","Entradas bloqueadas: se alcanzó el límite diario simulado del 1%.");return;}
    const units=Number($("units").value);
    if(!Number.isFinite(units)||units<=0)return;
    const analysis=getSignal();
    const risk=GoldScalpingEngine.plan({
      direction, entry:lastPrice, atr:Number(analysis?.atr),
      equity:balance, dailyLoss, units
    });
    if(!risk.allowed){
      text("robot-status","ENTRADA BLOQUEADA");
      text("robot-message",risk.reason);
      return;
    }
    if(5*units*risk.targetDistance<=costUsd()){text("robot-status","ENTRADA BLOQUEADA");text("robot-message","El beneficio posible no cubre el coste estimado.");return;}
    cycle++;
    basket=Array.from({length:5},(_,i)=>GoldScalpingEngine.createPosition(i+1,direction,lastPrice,units,risk));
    waitingForReset=true;
    text("robot-message",`Cesta simulada ${cycle}: 5 ${direction} abiertas.`);
    render();
  }
  function updateBasket(){
    if(!basket.length)return;
    let exitReason=null;
    basket.forEach(p=>{
      const reason=GoldScalpingEngine.manage(p,lastPrice);
      if(reason && !exitReason) exitReason=reason;
    });
    if(exitReason){
      closeBasket(exitReason);
      return;
    }
    const net=basket.reduce((s,p)=>s+p.profit,0)-costUsd();
    text("basket-profit",(net>=0?"+":"")+money(net)+" $");
    if(net>=targetUsd()) closeBasket("OBJETIVO NETO");
    else if(net<=-Math.abs(Number($("stop").value)||5)) closeBasket("STOP DE CESTA");
  }
  function closeBasket(reason){
    if(!basket.length)return;
    const net=basket.reduce((s,p)=>s+p.profit,0)-costUsd();
    balance+=net; if(net<0)dailyLoss+=Math.abs(net);
    history.push({cycle,market,direction:basket[0].direction,count:5,net,reason});
    basket=[]; waitingForReset=true; render();
    text("robot-message",`Cesta cerrada: ${reason}. Resultado estimado ${net>=0?"+":""}${money(net)} $. Esperando una nueva señal.`);
    signal("WAIT","Cesta cerrada. Se necesita una nueva señal después de un cambio de mercado.");
  }
  function render(){
    text("position-count",`${basket.length} / 5`);
    const box=$("positions");
    if(!basket.length){box.className="empty-state";box.textContent="No hay operaciones abiertas.";}
    else{box.className="table-scroll";box.innerHTML=`<table><thead><tr><th>#</th><th>TIPO</th><th>ENTRADA</th><th>PRECIO</th><th>P/L $</th></tr></thead><tbody>${basket.map(p=>`<tr><td>${p.id}</td><td class="${p.direction.toLowerCase()}-text">${p.direction}</td><td>${money(p.entry)}</td><td>${money(p.current)}</td><td class="${p.profit>=0?"buy-text":"sell-text"}">${p.profit>=0?"+":""}${money(p.profit)}</td></tr>`).join("")}</tbody></table>`;}
    const net= basket.reduce((s,p)=>s+p.profit,0)-(basket.length?costUsd():0);
    text("basket-profit",(net>=0?"+":"")+money(net)+" $"); text("balance",money(balance)+" $"); text("equity",money(balance+net)+" $");
    const total=balance-10000;text("total-profit",(total>=0?"+":"")+money(total)+" $");$("total-profit").className=total>=0?"buy-text":"sell-text";
    text("cycles",String(history.length));text("trades",String(history.length*5+basket.length));text("wins",String(history.filter(h=>h.net>0).length));text("daily-loss",money(dailyLoss)+" $");
    const h=$("history");h.innerHTML=history.length?history.slice().reverse().slice(0,20).map(x=>`<tr><td>${x.cycle}</td><td>${x.market}</td><td class="${x.direction.toLowerCase()}-text">${x.direction}</td><td>${x.count}</td><td class="${x.net>=0?"buy-text":"sell-text"}">${x.net>=0?"+":""}${money(x.net)} $</td></tr>`).join(""):`<tr><td colspan="5" class="empty-cell">Todavía no hay ciclos cerrados.</td></tr>`;
  }
  function refreshAutomaticMarket(){
    if(marketMode !== "AUTO") return false;
    const desired = todayMarket();
    if(desired === market) return false;
    market = desired;
    samples = [];
    waitingForReset = false;
    GoldPriceFeed.setMarket(market);
    text("market-name",market==="XAUUSD"?"XAU/USD":"BTC/USD");
    text("market-tag",market==="XAUUSD"?"ORO / USD":"BITCOIN / USD");
    text("sample-count","0 / 21");
    signal("WAIT","Cambio automático de mercado. Recogiendo nuevas muestras.");
    GoldPriceFeed.start(onPrice,msg=>text("robot-message",msg));
    text("robot-message",`Cambio automático: ${market}. Recogiendo datos nuevos.`);
    return true;
  }
  function onPrice(data){
    if(!running)return;
    if(refreshAutomaticMarket()) return;
    lastPrice=Number(data.price);$("dot").classList.add("connected");text("connection","PRECIO RECIBIDO");text("price",money(lastPrice)+" USD");text("updated","Actualizado: "+new Date(data.updatedAt).toLocaleTimeString());
    const prev=samples.length?samples[samples.length-1].close:lastPrice;samples.push({open:prev,high:Math.max(prev,lastPrice),low:Math.min(prev,lastPrice),close:lastPrice});if(samples.length>200)samples.shift();text("sample-count",`${samples.length} / 21`);drawChart();
    if(samples.length<21){text("robot-status","RECOGIENDO DATOS");text("robot-message","Recibiendo precios para el análisis. Todavía no se abren operaciones.");signal("WAIT","Se necesitan 21 muestras para analizar.");return;}
    const analysis=getSignal();renderAI(analysis);const action=analysis.valid?analysis.action:"WAIT";lastSignal=action;signal(action,action==="WAIT"?"No hay confluencia suficiente entre tendencia e impulso.":"Confluencia técnica detectada. Señal experimental, no garantía.");
    if(basket.length){updateBasket();text("robot-status","CESTA ACTIVA");}
    else if(!locked&&$("auto").checked&&action!=="WAIT"&&!waitingForReset){const allowed=mode==="BOTH"||mode==="AI"||(mode==="BUY"&&action==="BUY")||(mode==="SELL"&&action==="SELL");if(allowed)openCycle(action);else text("robot-message","La señal no coincide con el modo seleccionado.");}
    else if(action==="WAIT")waitingForReset=false;
    text("robot-status",basket.length?"CESTA ACTIVA":"ANALIZANDO");render();
  }
  function start(){if(running)return;running=true;samples=[];waitingForReset=false;GoldPriceFeed.setMarket(market);text("robot-status","CONECTANDO");text("robot-message","Conectando al precio público. Modo simulación.");text("connection","CONECTANDO");$("dot").classList.remove("connected");GoldPriceFeed.start(onPrice,msg=>{text("robot-status","ERROR DE PRECIO");text("robot-message",msg);text("connection","SIN PRECIO");$("dot").classList.remove("connected");});}
  function stop(){running=false;GoldPriceFeed.stop();text("robot-status","DETENIDO");text("robot-message","Análisis detenido. La cesta simulada permanece abierta hasta cerrarla manualmente o reiniciar.");text("connection","DESCONECTADO");$("dot").classList.remove("connected");}
  $("start").addEventListener("click",start);$("stop-btn").addEventListener("click",stop);$("close").addEventListener("click",()=>closeBasket("CIERRE MANUAL"));
  $("target").addEventListener("input",e=>text("target-value",Number(e.target.value).toFixed(2).replace(".",",")+" €"));
  $("lock").addEventListener("change",e=>{locked=e.target.checked;text("robot-message",locked?"Entradas bloqueadas. Las operaciones abiertas siguen vigiladas.":"Entradas desbloqueadas.");});
  $("market-select").addEventListener("change",e=>{marketMode=e.target.value;market=marketMode==="AUTO"?todayMarket():marketMode;samples=[];waitingForReset=false;if(running){GoldPriceFeed.setMarket(market);GoldPriceFeed.start(onPrice,msg=>text("robot-message",msg));}text("market-name",market==="XAUUSD"?"XAU/USD":"BTC/USD");text("market-tag",market==="XAUUSD"?"ORO / USD":"BITCOIN / USD");text("sample-count","0 / 21");signal("WAIT","Recogiendo datos del mercado seleccionado.");});
  ["buy-mode","sell-mode","both-mode","auto-mode"].forEach(id=>$(id).addEventListener("click",()=>{document.querySelectorAll(".mode-button").forEach(b=>b.classList.remove("selected"));$(id).classList.add("selected");mode=id==="buy-mode"?"BUY":id==="sell-mode"?"SELL":id==="auto-mode"?"AI":"BOTH";}));
  // Selección automática por día: oro entre semana y Bitcoin en fin de semana.
  $("market-select").value="AUTO";text("market-name",market==="XAUUSD"?"XAU/USD":"BTC/USD");text("market-tag",market==="XAUUSD"?"ORO / USD":"BITCOIN / USD");
  text("target-value","1,00 €");render();
})();
