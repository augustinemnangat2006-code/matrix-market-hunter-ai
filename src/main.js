
function connect() {
  if (!APP_ID) {
    running = false;
    connectionMessage = "Missing App ID";
    alert("Configure VITE_DERIV_APP_ID in Netlify.");
    render();
    return;
  }

  if (socket && (
    socket.readyState === WebSocket.OPEN ||
    socket.readyState === WebSocket.CONNECTING
  )) return;

  connectionMessage = "Connecting to Deriv...";
  render();

  socket = new WebSocket(
    `wss://ws.derivws.com/websockets/v3?app_id=${encodeURIComponent(APP_ID)}`
  );

  socket.onopen = () => {
    connectionMessage = "Connected - waiting for ticks";

    socket.send(JSON.stringify({
      ticks: SYMBOLS.map(item => item[1]),
      subscribe: 1
    }));

    render();
  };

  socket.onmessage = event => {
    let msg;

    try {
      msg = JSON.parse(event.data);
    } catch {
      connectionMessage = "Invalid server response";
      render();
      return;
    }

    if (msg.error) {
      connectionMessage = "Deriv error: " + msg.error.message;
      console.error("Deriv API error:", msg.error);
      render();
      return;
    }

    if (msg.msg_type !== "tick" || !msg.tick) return;

    const tick = msg.tick;
    const m = markets.find(x => x.symbol === tick.symbol);

    if (!m) return;

    const decimals = Number(tick.pip_size ?? 2);
    const quote = Number(tick.quote).toFixed(decimals);
    const digit = Number(quote.replace(".", "").slice(-1));

    m.last = digit;
    m.ticks.push(digit);

    if (m.ticks.length > 1000) m.ticks.shift();

    connectionMessage = "LIVE - receiving ticks";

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

  socket.onerror = error => {
    connectionMessage = "WebSocket connection error";
    console.error("WebSocket error:", error);
    render();
  };

  socket.onclose = event => {
    connectionMessage =
      `Disconnected (${event.code}): ${event.reason || "No reason provided"}`;

    socket = null;
    render();

    if (running) {
      setTimeout(() => {
        if (running && !socket) connect();
      }, 5000);
    }
  };
}
