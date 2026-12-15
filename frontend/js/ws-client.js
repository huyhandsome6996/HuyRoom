export class HuyRoomSocketClient {
  constructor({ url, onMessage, onStatusChange }) {
    this.url = url;
    this.onMessage = onMessage;
    this.onStatusChange = onStatusChange || (() => {});
    this.ws = null;
    this.pingTimer = null;
    this.reconnectDelay = 1000;
    this.closedByUser = false;
  }

  connect() {
    this.closedByUser = false;
    this.onStatusChange("connecting");
    this.ws = new WebSocket(this.url);

    this.ws.onopen = () => {
      this.reconnectDelay = 1000;
      this.onStatusChange("connected");
      this.pingTimer = window.setInterval(() => {
        this.send({ type: "ping" });
      }, 20000);
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type !== "pong") {
          this.onMessage(data);
        }
      } catch (err) {
        console.error("Invalid WS payload", err);
      }
    };

    this.ws.onclose = () => {
      window.clearInterval(this.pingTimer);
      this.onStatusChange("disconnected");
      if (!this.closedByUser) {
        window.setTimeout(() => this.connect(), this.reconnectDelay);
        this.reconnectDelay = Math.min(this.reconnectDelay * 1.618, 10000);
      }
    };
  }

  send(payload) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  close() {
    this.closedByUser = true;
    window.clearInterval(this.pingTimer);
    if (this.ws) this.ws.close();
  }
}
