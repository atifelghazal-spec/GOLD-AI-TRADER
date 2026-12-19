const status = document.getElementById("status");
const start = document.getElementById("start");
const stop = document.getElementById("stop");

let running = false;
let trades = 0;
let profit = 0;

start.addEventListener("click", () => {
  running = true;
  status.textContent = "SIMULACIÓN ACTIVA";
  document.querySelector(".indicator").style.background = "#22c55e";
});

stop.addEventListener("click", () => {
  running = false;
  status.textContent = "DETENIDO";
  document.querySelector(".indicator").style.background = "#d49b36";
});

console.log("GOLD AI TRADER iniciado");
console.log("Modo local de simulación");
