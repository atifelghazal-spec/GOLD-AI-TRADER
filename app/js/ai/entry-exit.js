window.GoldEntryExit = (() => {
  function evaluate(market, spreadEstimate) {
    if (!market || !market.valid || market.atr <= 0) {
      return {action:"WAIT",reason:"Datos insuficientes"};
    }

    if (!Number.isFinite(spreadEstimate) ||
        spreadEstimate < 0 ||
        spreadEstimate > Math.max(0.75,market.atr*0.25)) {
      return {action:"WAIT",reason:"Coste estimado elevado"};
    }

    if (!["BUY","SELL"].includes(market.action)) {
      return {action:"WAIT",reason:"Sin señal clara"};
    }

    return {
      action:market.action,
      stopDistance:Math.max(market.atr*1.5,0.50),
      targetDistance:Math.max(market.atr*2,0.70),
      reason:"Señal técnica experimental"
    };
  }

  function manage(position,price) {
    if (!position || !Number.isFinite(price)) {
      return {close:false,reason:"Datos inválidos"};
    }

    if (position.direction === "BUY") {
      if (price <= position.stopLoss)
        return {close:true,reason:"STOP LOSS"};
      if (price >= position.takeProfit)
        return {close:true,reason:"TAKE PROFIT"};
    }

    if (position.direction === "SELL") {
      if (price >= position.stopLoss)
        return {close:true,reason:"STOP LOSS"};
      if (price <= position.takeProfit)
        return {close:true,reason:"TAKE PROFIT"};
    }

    return {close:false,reason:"Posición abierta"};
  }

  return {evaluate,manage};
})();
