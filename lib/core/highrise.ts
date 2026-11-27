import { EventEmitter } from "stream";
import WebSocket from 'ws';

import { constant, eventRequest, eventResponse } from '../utils/constant';

import { ResponseEventFactory } from "./events/ResponseEvent";
import { HighriseError, WebSocketError } from "../utils/error";
import RequestEvent from "./events/RequestEventsHandler";
import { EmitEvent, Options } from "../types/types";
import { convertKeysToCamelCase } from "../utils/utils";

interface PendingRequest {
  resolve: (value: any) => void;
  reject: (error: Error) => void;
  timer: NodeJS.Timeout;
}

/** Identity of the current session, from SessionMetadata (per client, never global). */
export interface SessionInfo {
  botUserId: string;
  ownerId: string;
  roomName: string;
  connectionId: string;
}

const DEFAULT_REQUEST_TIMEOUT_MS = 15_000;
const CLOSE_TIMEOUT_MS = 3_000;
const KEEPALIVE_MS = 14_000;

export class Highrise extends EventEmitter {

  public ws: WebSocket | null;
  public session: SessionInfo | null = null;
  private keepaliveInterval: NodeJS.Timeout | null;
  private reconnectTimeout: NodeJS.Timeout | null;
  private retryAttempts: number;
  private readonly maxRetries: number;
  private readonly retryDelay: number;
  private readonly requestTimeout: number;
  /** Requests waiting for a response, by rid. One message listener serves all of them. */
  private readonly pending = new Map<string, PendingRequest>();
  /** Set by close(): no automatic reconnect after an intentional close. */
  private closedByUser = false;
  public action: RequestEvent
  private isChangingRoom: boolean = false;
  private readonly responseEventFactory: ResponseEventFactory

  constructor(private token?: string, private roomId?: string, public options?: Options) {
    super();
    this.ws = null;
    this.options = options || {};
    this.keepaliveInterval = null;
    this.reconnectTimeout = null;
    this.retryAttempts = 0;
    this.maxRetries = this.options.maxRetries ?? 5;
    this.retryDelay = this.options.retryDelay ?? 2000;
    this.requestTimeout = this.options.requestTimeout ?? DEFAULT_REQUEST_TIMEOUT_MS;
    this.action = new RequestEvent(this)
    this.responseEventFactory = new ResponseEventFactory(this);

    // One persistent handler (a `once` per connect piled up and was consumed by the
    // first error of any kind). Multilogin goes through the normal bounded backoff.
    this.on(eventResponse.Error, (error: any) => {
      const message = typeof error === 'string' ? error : error?.message;
      if (message?.includes('Multilogin')) {
        console.log('Multilogin detected, reconnecting with backoff...');
        this.dropSocket();
        this.reconnect();
      }
    });
  }

  /** Whether the socket is open (messages can be sent). */
  isConnected(): boolean {
    return !!this.ws && this.ws.readyState === WebSocket.OPEN;
  }

  connect(token: string, roomId: string, cb?: () => void) {
    if ((!token || token === "") && (!this.token || this.token === "")) {
      this.emit(eventResponse.Error, new HighriseError("[Aborted] Please supply a bot token in your configuration file."));
      return;
    }

    if ((!roomId || roomId === "") && (!this.roomId || this.roomId === "")) {
      this.emit(eventResponse.Error, new HighriseError("[Aborted] Please supply a room ID in your configuration file."));
      return;
    }

    this.token = token || this.token;
    this.roomId = roomId || this.roomId;
    this.closedByUser = false;

    // Never leave a previous socket alive next to the new one.
    this.dropSocket();
    this.clearReconnectTimer();

    this.ws = new WebSocket(constant.WS_ENDPOINT, {
      headers: {
        'room-id': this.roomId,
        'api-token': this.token,
      },
    });

    this.addEventListeners(this.ws, cb);
  }

  #sendKeepalive() {
    if (this.isConnected()) {
      this.ws!.send(JSON.stringify({ _type: eventRequest.KeepaliveRequest, rid: null }));
    }
  }

  private addEventListeners(ws: WebSocket, cb?: () => void) {
    ws.addEventListener('open', () => {
      if (ws !== this.ws) return;
      if (typeof cb == 'function') cb();
      this.#sendKeepalive();

      if (this.keepaliveInterval) {
        clearInterval(this.keepaliveInterval);
      }

      this.keepaliveInterval = setInterval(() => this.#sendKeepalive(), KEEPALIVE_MS);
      this.retryAttempts = 0;
      this.clearReconnectTimer();
    });
    ws.addEventListener('message', (message: any) => {
      if (ws === this.ws) this.handleMessage(message);
    });
    // 'close' always follows 'error', so reconnecting happens only here (doing it on
    // both opened two sockets for one drop).
    ws.addEventListener('close', () => {
      if (ws === this.ws) this.handleClose();
    });
    ws.addEventListener('error', (error: any) => {
      if (ws === this.ws) this.errorHandler(error);
    });
  }

  handleMessage(message: MessageEvent<any>) {
    let data: any;
    try {
      data = JSON.parse(message.data);
    } catch {
      console.warn('Ignoring malformed Highrise message');
      return;
    }
    if (data._type === 'KeepaliveResponse') {
      return;
    }

    // A response to one of our requests: settle it, don't broadcast it as an event.
    if (data.rid && this.pending.has(data.rid)) {
      this.settleRequest(data);
      return;
    }

    const handler = this.responseEventFactory.getHandler(data._type);
    if (!handler) return;
    try {
      handler.handle(data);
    } catch (error) {
      // A failing listener must never take the socket (and the process) down.
      console.error(`Highrise ${data._type} handler failed`, error);
    }
  }

  // ─────────────────────────── request / response ───────────────────────────

  /** Send a payload that carries `rid` and resolve with the matching response. */
  request(payload: { rid: string } & Record<string, any>): Promise<any> {
    if (!this.isConnected()) {
      return Promise.reject(new WebSocketError("WebSocket is not open. Message cannot be sent."));
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const entry = this.pending.get(payload.rid);
        if (!entry) return;
        this.pending.delete(payload.rid);
        reject(new WebSocketError(`Highrise request ${payload._type ?? ''} timed out after ${this.requestTimeout}ms`));
      }, this.requestTimeout);
      timer.unref?.();
      this.pending.set(payload.rid, { resolve, reject, timer });

      this.ws!.send(JSON.stringify(payload), (error?: Error) => {
        if (error) this.failRequest(payload.rid, error);
      });
    });
  }

  private settleRequest(data: any) {
    const entry = this.pending.get(data.rid)!;
    this.pending.delete(data.rid);
    clearTimeout(entry.timer);
    if (data._type === eventResponse.Error) {
      entry.reject(new HighriseError(data.message ?? 'Highrise request failed'));
    } else {
      entry.resolve(convertKeysToCamelCase(data));
    }
  }

  private failRequest(rid: string, error: Error) {
    const entry = this.pending.get(rid);
    if (!entry) return;
    this.pending.delete(rid);
    clearTimeout(entry.timer);
    entry.reject(error);
  }

  /** Reject every in-flight request (socket gone). */
  private rejectAllPending(reason: string) {
    for (const rid of [...this.pending.keys()]) {
      this.failRequest(rid, new WebSocketError(reason));
    }
  }

  /** Number of requests still waiting for a response (diagnostics). */
  pendingRequestCount(): number {
    return this.pending.size;
  }

  // ─────────────────────────── lifecycle ───────────────────────────

  handleClose() {
    console.log("WebSocket connection closed");
    this.stopKeepalive();
    this.rejectAllPending("WebSocket connection closed.");
    this.emit(EmitEvent.Disconnected);
    if (!this.closedByUser) this.reconnect();
  }

  reconnect() {
    if (this.closedByUser || this.reconnectTimeout) return; // stopped, or already scheduled
    if (this.retryAttempts >= this.maxRetries) {
      console.error("Max retry attempts reached. Connection failed.");
      this.emit(EmitEvent.ReconnectFailed);
      return;
    }

    const delay = this.retryDelay * Math.pow(2, this.retryAttempts); // Exponential backoff
    console.log(`Reconnecting in ${delay / 1000} seconds...`);
    this.retryAttempts++;
    this.emit(EmitEvent.Reconnecting, { attempt: this.retryAttempts, delay });

    this.reconnectTimeout = setTimeout(() => {
      this.reconnectTimeout = null;
      console.log("Attempting to reconnect...");
      this.connect(this.token!, this.roomId!);
    }, delay);
  }

  async changeRoom(token: string, newRoomId: string): Promise<void> {
    if (this.isChangingRoom) {
      throw new Error('Room change already in progress');
    }
    this.isChangingRoom = true;
    try {
      const oldRoomId = this.roomId;

      await this.cleanupConnection();
      // Wait before establishing new connection
      await new Promise(resolve => setTimeout(resolve, 1000));

      await new Promise<void>((resolve, reject) => {
        const errorHandler = (error: any) => {
          this.removeListener(EmitEvent.Ready, readyHandler);
          reject(error instanceof Error ? error : new HighriseError(String(error)));
        };
        const readyHandler = () => {
          this.removeListener(eventResponse.Error, errorHandler);
          this.emit('roomChanged', { oldRoomId, newRoomId });
          resolve();
        };
        this.once(eventResponse.Error, errorHandler);
        this.once(EmitEvent.Ready, readyHandler);
        this.connect(token, newRoomId);
      });
    } finally {
      this.isChangingRoom = false;
    }
  }

  private stopKeepalive() {
    if (this.keepaliveInterval) {
      clearInterval(this.keepaliveInterval);
      this.keepaliveInterval = null;
    }
  }

  private clearReconnectTimer() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
  }

  /** Detach and close the current socket immediately, without triggering a reconnect. */
  private dropSocket() {
    const ws = this.ws;
    if (!ws) return;
    this.ws = null;
    this.stopKeepalive();
    this.rejectAllPending("WebSocket connection replaced.");
    ws.removeAllListeners();
    ws.on('error', () => { /* ignore errors from a socket we are discarding */ });
    try {
      ws.terminate();
    } catch {
      // already closed
    }
  }

  private async cleanupConnection(): Promise<void> {
    this.stopKeepalive();
    this.clearReconnectTimer();
    this.rejectAllPending("WebSocket connection closed.");

    const ws = this.ws;
    if (!ws) return;
    this.ws = null;
    ws.removeAllListeners();
    ws.on('error', () => { /* ignore errors during shutdown */ });

    if (ws.readyState === WebSocket.CLOSED) return;

    // Graceful close, but never wait forever ('close' may never come).
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        try { ws.terminate(); } catch { /* ignore */ }
        resolve();
      }, CLOSE_TIMEOUT_MS);
      ws.once('close', () => {
        clearTimeout(timer);
        resolve();
      });
      try {
        ws.close();
      } catch {
        clearTimeout(timer);
        resolve();
      }
    });
  }

  async close(): Promise<void> {
    this.closedByUser = true;
    await this.cleanupConnection();
    this.emit('closed');
  }

  errorHandler(error: ErrorEvent) {
    // Reconnect is driven by the 'close' event that always follows.
    console.log("websocket error", error?.message);
  }
}
