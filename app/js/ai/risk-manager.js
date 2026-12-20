window.GoldRiskManager = (() => {
  const config = {
    maxRiskPercent:0.25,
    maxDailyLossPercent:1,
    maxOpenPositions:1,
    maxUnits:0.01
  };

  function validate(account) {
    if (!account ||
        !Number.isFinite(account.equity) ||
        account.equity <= 0 ||
        !Number.isFinite(account.dailyLoss) ||
        account.dailyLoss < 0) {
      return {allowed:false,reason:"Cuenta inválida"};
    }

    if (account.dailyLoss >=
        account.equity*config.maxDailyLossPercent/100) {
      return {allowed:false,reason:"Límite diario alcanzado"};
    }

    if (account.openPositions >= config.maxOpenPositions) {
      return {allowed:false,reason:"Posición ya abierta"};
    }

    return {
      allowed:true,
      maxRiskMoney:account.equity*config.maxRiskPercent/100
    };
  }

  return {validate,config};
})();
