
import "./style.css";

const APP_ID = import.meta.env.VITE_DERIV_APP_ID || "";

const SYMBOLS = [
  ["Volatility 10", "R_10"],
  ["Volatility 25", "R_25"],
  ["Volatility 50", "R_50"],
  ["Volatility 75", "R_75"],
  ["Volatility 100", "R_100"],
  ["Volatility 10 (1s)", "1HZ10V"],
  ["Volatility 25 (1s)", "1HZ25V"],
  ["Volatility 50 (1s)", "1HZ50V"],
  ["Volatility 75 (1s)", "1HZ75V"],
  ["Volatility 100 (1s)", "1HZ100V"]
];

const markets = SYMBOLS.map(([name, symbol]) => ({
  name, symbol, ticks: [], last: "—"
}));

let socket = null;
let running = false;
let selected = "R_10";
let autoSwitch = true;
let windowSize = 100;
let overBarrier = 2;
let underBarrier = 7;
let cooldown = 0;

const app = document.querySelector("#app");

function stats(m) {
  const ticks = m.ticks.slice(-windowSize);
  const counts = Array(10).fill(0);

  ticks.forEach(d => counts[d]++);

  const total = ticks.length;
  const over = total
    ? ticks.filter(d => d > overBarrier).length / total * 100 : 0;
  const under = total
    ? ticks.filter(d => d < underBarrier).length / total * 100 : 0;

  const most = total ? counts.indexOf(Math.max(...counts)) : "—";
  const least = total ? counts.indexOf(Math.min(...counts)) : "—";

  const ready = total >= 50;
  const score = Math.round(Math.min(100, total / 50 * 100));

  return { total, counts, over, under, most, least, ready, score };
}

function bestMarket() {
  return [...markets]
    .filter(m => m.ticks.length >= 50)
    .sort((a, b) => stats(b).score - stats(a).score)[0] || null;
}

function render() {
  const m = markets.find(x => x.symbol === selected) || markets[0];
  const s = stats(m);
  const best = bestMarket();

  app.innerHTML = `
    <header>
      <div class="brand">
        <span class="logo">M</span>
        <div><b>MATRIX</b><small>MARKET HUNTER AI</small></div>
      </div>
      <span class="${socket?.readyState === 1 ? "online" : "offline"}">
        ${socket?.readyState === 1 ? "● LIVE" : "● OFFLINE"}
      </span>
    </header>

    <main>
      <section class="hero">
        <div class="eyebrow">DERIV MARKET INTELLIGENCE</div>
        <h1>Hunt the <em>best market.</em></h1>
        <p>Live volatility scanner and digit analysis.</p>
        <button id="start" class="primary">
          ${running ? "PAUSE SCANNER" : "START LIVE SCANNER"}
        </button>
      </section>

      <section class="stats">
        <article>
          <label>BEST MARKET</label>
          <strong>${best ? best.name : "Collecting data"}</strong>
          <small>${best ? "Sample readiness: " + stats(best).score + "%" : "Waiting for ticks"}</small>
        </article>
        <article>
          <label>ACTIVE MARKET</label>
          <strong>${m.name}</strong>
          <small>${s.total} ticks collected</small>
        </article>
        <article>
          <label>LAST DIGIT</label>
          <strong class="green">${m.last}</strong>
          <small>Most frequent: ${s.most}</small>
        </article>
      </section>

      <section class="panel">
        <label>LIVE VOLATILITY RADAR</label>
        <h2>Choose a market</h2>
        <div class="marketlist">
          ${markets.map(x => `
            <button class="market ${x.symbol === selected ? "active" : ""}"
              data-symbol="${x.symbol}">
              <span>${x.name}</span>
              <b>${x.ticks.length} ticks</b>
            </button>
          `).join("")}
        </div>
      </section>

      <section class="panel">
        <label>DIGIT FREQUENCY ANALYSIS</label>
        <h2>Digits 0–9</h2>
        <div class="digits">
          ${s.counts.map((n, i) => `
            <div class="digit">
              <b>${i}</b>
              <div class="bar">
                <i style="height:${s.total ? Math.max(3, n / Math.max(1, ...s.counts) * 100) : 3}%"></i>
              </div>
              <small>${s.total ? (n / s.total * 100).toFixed(1) : 0}%</small>
            </div>
          `).join("")}
        </div>
        <div class="rates">
          <div><label>DIGIT OVER ${overBarrier}</label>
            <strong>${s.over.toFixed(1)}%</strong></div>
          <div><label>DIGIT UNDER ${underBarrier}</label>
            <strong>${s.under.toFixed(1)}%</strong></div>
        </div>
        <p class="notice">
          ${s.ready
            ? "Minimum sample reached. Historical frequencies do not predict the next digit."
            : "Collecting at least 50 ticks before evaluating the market."}
        </p>
      </section>

      <section class="panel">
        <label>STRATEGY SETTINGS</label>
        <h2>Over and Under</h2>
        <div class="settings">
          <div>
            <label>Over barrier</label>
            <select id="over">
              ${[0,1,2,3,4,5,6,7,8].map(n =>
                `<option ${n === overBarrier ? "selected" : ""}>${n}</option>`
              ).join("")}
            </select>
          </div>
          <div>
            <label>Under barrier</label>
            <select id="under">
              ${[1,2,3,4,5,6,7,8,9].map(n =>
                `<option ${n === underBarrier ? "selected" : ""}>${n}</option>`
              ).join("")}
            </select>
          </div>
          <div>
            <label>Analysis window</label>
            <select id="window">
              ${[50,100,250,500].map(n =>
                `<option ${n === windowSize ? "selected" : ""}>${n}</option>`
              ).join("")}
            </select>
          </div>
        </div>

        <label class="check">
          <input id="auto" type="checkbox" ${autoSwitch ? "checked" : ""}>
          Automatically switch to the best qualifying market
        </label>
        <button id="reset" class="outline">RESET ANALYSIS</button>
      </section>

      <section class="panel">
        <label>DEMO MONITOR</label>
        <h2>Paper trading mode</h2>
        <p>Live market data is active. Demo contract execution is not yet enabled.</p>
        <p class="notice">No real orders are placed. Digit frequency is not a guarantee of future results.</p>
      </section>
      <footer>MATRIX MARKET HUNTER AI · DERIV LIVE DATA</footer>
    </main>
  `;

  document.querySelector("#start").onclick = () => {
    running = !running;
    if (running) connect();
    else disconnect();
    render();
  };

  document.querySelectorAll("[data-symbol]").forEach(btn => {
    btn.onclick = () => {
      selected = btn.dataset.symbol;
      render();
    };
  });

  document.querySelector("#over").onchange = e => {
    overBarrier = Number(e.target.value);
    render();
  };

  document.querySelector("#under").onchange = e => {
    underBarrier = Number(e.target.value);
    render();
  };

  document.querySelector("#window").onchange = e => {
    windowSize = Number(e.target.value);
    render();
  };

  document.querySelector("#auto").onchange = e => {
    autoSwitch = e.target.checked;
  };

  document.querySelector("#reset").onclick = () => {
    markets.forEach(m => {
      m.ticks = [];
      m.last = "—";
    });
    cooldown = 0;
    render();
  };
}

function connect() {
  if (!APP_ID) {
    running = false;
    alert("Please configure VITE_DERIV_APP_ID in Netlify first.");
    render();
    return;
  }

  if (socket && socket.readyState === WebSocket.OPEN) return;

  socket = new WebSocket(
    `wss://ws.derivws.com/websockets/v3?app_id=${encodeURIComponent(APP_ID)}`
  );

  socket.onopen = () => {
    markets.forEach(m => {
      socket.send(JSON.stringify({
        ticks: m.symbol,
        subscribe: 1
      }));
    });
    render();
  };

  socket.onmessage = event => {
    const msg = JSON.parse(event.data);

    if (msg.error || msg.msg_type !== "tick") return;

    const tick = msg.tick;
    const m = markets.find(x => x.symbol === tick.symbol);
    if (!m) return;

    const decimals = Number(tick.pip_size ?? 2);
    const quote = Number(tick.quote).toFixed(decimals);
    const digit = Number(quote.replace(".", "").slice(-1));

    m.last = digit;
    m.ticks.push(digit);

    if (m.ticks.length > 1000) m.ticks.shift();

    if (autoSwitch && cooldown <= 0) {
      const best = bestMarket();
      const current = markets.find(x => x.symbol === selected);

      if (best && best.symbol !== selected &&
          (!current || !stats(current).ready)) {
        selected = best.symbol;
      }

      cooldown = 30;
    } else if (cooldown > 0) {
      cooldown--;
    }

    render();
  };

  socket.onclose = () => {
    socket = null;
    render();
    if (running) setTimeout(connect, 3000);
  };

  socket.onerror = () => {
    render();
  };
}

function disconnect() {
  if (socket) {
    socket.onclose = null;
    socket.close();
    socket = null;
  }
}

render();
        
