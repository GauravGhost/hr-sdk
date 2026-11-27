import { EventEmitter } from "stream";
import { cacheKeys, eventResponse } from "../../utils/constant";
import { AnchorHitPayload, ChatEvent, EmitEvent, PlayerJoinedEvent, PlayerLeftEvent, SessionMetadataEvent, PlayerMovedEvent, RoomModeratedEvent, MessageEvent, TipReactionEvent, ChannelEvent, ReactionEvent } from "../../types/types";
import hrCache, { HRCache } from "../../utils/cache";
import { convertKeysToCamelCase, removeCustomKeys } from "../../utils/utils";


export interface IMessageHandler {
    handle(data: any): void;
}

export class ResponseEventFactory {
    private readonly handlers: { [key: string]: IMessageHandler };

    constructor(emitter: EventEmitter) {
        this.handlers = {
            [eventResponse.Error]: new ErrorMessageHandler(emitter),
            [eventResponse.ChatEvent]: new ChatEventHandler(emitter),
            [eventResponse.SessionMetadata]: new SessionMetadataHandler(emitter),
            [eventResponse.UserJoinedEvent]: new PlayerJoinHandler(emitter),
            [eventResponse.UserLeftEvent]: new PlayerLeftHandler(emitter),
            [eventResponse.UserMovedEvent]: new PlayerMovementHandler(emitter),
            [eventResponse.AnchorHitResponse]: new AnchorHitResponseHandler(emitter),
            // Room moderation is broadcast as RoomModeratedEvent. ModerateRoomResponse is only
            // the (empty) ack to our own request and used to be emitted as a bogus Moderate event.
            [eventResponse.RoomModeratedEvent]: new RoomModeraterHander(emitter),
            [eventResponse.EmoteEvent]: new SimpleEventHandler(emitter, EmitEvent.Emote),
            [eventResponse.VoiceEvent]: new SimpleEventHandler(emitter, EmitEvent.Voice),
            [eventResponse.TipReactionEvent]: new TipReactionHandler(emitter),
            [eventResponse.ChannelEvent]: new ChannelHandler(emitter),
            [eventResponse.MessageEvent]: new MessageHandler(emitter),
            [eventResponse.ReactionEvent]: new ReactionHandler(emitter),
        } as { [key: string]: IMessageHandler };
    }
    getHandler(type: string): IMessageHandler | null {
        return this.handlers[type] || null;
    }
}

/**
 * @class ErrorMessageHandler
 * @implements {IMessageHandler}
 * @description Handles error messages by emitting them through an EventEmitter.
 */

export class ErrorMessageHandler implements IMessageHandler {
    private readonly emitter: EventEmitter;
    constructor(emitter: EventEmitter) {
        this.emitter = emitter;
    }
    handle(data: any): void {
        this.emitter.emit(EmitEvent.Error, data.message);
    }
}

/**
 * =============================== Event Handler ===============================
*/

export class SessionMetadataHandler implements IMessageHandler {
    private readonly emitter: EventEmitter;
    private readonly cache: HRCache
    constructor(emitter: EventEmitter) {
        this.emitter = emitter;
        this.cache = hrCache;
    }

    handle(data: SessionMetadataEvent): void {
        data = removeCustomKeys(data);
        data = convertKeysToCamelCase(data);

        // Identity belongs to this client: several bots (rooms) can run in one process,
        // so it must never live only in the process-wide cache.
        (this.emitter as any).session = {
            botUserId: data.userId,
            ownerId: data.roomInfo.ownerId,
            roomName: data.roomInfo.roomName,
            connectionId: data.connectionId,
        };
        // Kept for backwards compatibility (last connected client wins).
        this.cache.set(cacheKeys.ownerId, data.roomInfo.ownerId);
        this.cache.set(cacheKeys.botUserId, data.userId);
        this.cache.set(cacheKeys.roomName, data.roomInfo.roomName);

        this.emitter.emit(EmitEvent.Ready, data);
    }
}

/** Normalise keys and re-emit under `event`. */
class SimpleEventHandler implements IMessageHandler {
    constructor(private readonly emitter: EventEmitter, private readonly event: EmitEvent) { }

    handle(data: any): void {
        data = removeCustomKeys(data);
        data = convertKeysToCamelCase(data);
        this.emitter.emit(this.event, data);
    }
}

export class AnchorHitResponseHandler implements IMessageHandler {
    private readonly emitter: EventEmitter;
    constructor(emitter: EventEmitter) {
        this.emitter = emitter;
    }

    handle(data: AnchorHitPayload): void {
        data = removeCustomKeys(data);
        data = convertKeysToCamelCase(data);
        this.emitter.emit(EmitEvent.PlayerSit, data);
    }
}

export class ChatEventHandler implements IMessageHandler {
    private readonly emitter: EventEmitter;
    constructor(emitter: EventEmitter) {
        this.emitter = emitter;
    }

    handle(data: ChatEvent): void {
        data = removeCustomKeys(data);
        data = convertKeysToCamelCase(data);
        // The server echoes the bot's own messages back. Like the official SDK, drop them so
        // a bot can never trigger itself (e.g. a reply that contains a command).
        const botUserId = (this.emitter as any).session?.botUserId;
        if (botUserId && data.user?.id === botUserId) return;
        this.emitter.emit(EmitEvent.Chat, data);
    }
}

export class PlayerJoinHandler implements IMessageHandler {
    private readonly emitter: EventEmitter;
    constructor(emitter: EventEmitter) {
        this.emitter = emitter;
    }

    handle(data: PlayerJoinedEvent): void {
        data = removeCustomKeys(data);
        data = convertKeysToCamelCase(data);
        this.emitter.emit(EmitEvent.PlayerJoin, data);
    }
}

export class PlayerLeftHandler implements IMessageHandler {
    private readonly emitter: EventEmitter;
    constructor(emitter: EventEmitter) {
        this.emitter = emitter;
    }

    handle(data: PlayerLeftEvent): void {
        data = removeCustomKeys(data);
        data = convertKeysToCamelCase(data);
        this.emitter.emit(EmitEvent.PlayerLeft, data);
    }
}

export class PlayerMovementHandler implements IMessageHandler {
    private readonly emitter: EventEmitter;
    constructor(emitter: EventEmitter) {
        this.emitter = emitter;
    }

    handle(data: PlayerMovedEvent): void {
        data = removeCustomKeys(data);
        data = convertKeysToCamelCase(data);
        this.emitter.emit(EmitEvent.PlayerMovement, data);
    }
}

export class RoomModeraterHander {
    private readonly emitter: EventEmitter;
    constructor(emitter: EventEmitter) {
        this.emitter = emitter;
    }

    handle(data: RoomModeratedEvent): void {
        data = removeCustomKeys(data);
        data = convertKeysToCamelCase(data);
        this.emitter.emit(EmitEvent.Moderate, data);
    }
}

export class MessageHandler {
    private readonly emitter: EventEmitter;
    constructor(emitter: EventEmitter) {
        this.emitter = emitter;
    }

    handle(data: MessageEvent): void {
        data = removeCustomKeys(data);
        data = convertKeysToCamelCase(data);
        this.emitter.emit(EmitEvent.Message, data);
    }
}

export class TipReactionHandler {
    private readonly emitter: EventEmitter;
    constructor(emitter: EventEmitter) {
        this.emitter = emitter;
    }

    handle(data: TipReactionEvent) {
        data = removeCustomKeys(data);
        data = convertKeysToCamelCase(data);
        this.emitter.emit(EmitEvent.Tip, data);
    }
}

export class ChannelHandler {
    private readonly emitter: EventEmitter;
    constructor(emitter: EventEmitter) {
        this.emitter = emitter;
    }

    handle(data: ChannelEvent) {
        data = removeCustomKeys(data);
        data = convertKeysToCamelCase(data);
        this.emitter.emit(EmitEvent.Channel, data);
    }
}

export class ReactionHandler {
    private readonly emitter: EventEmitter;
    constructor(emitter: EventEmitter) {
        this.emitter = emitter;
    }

    handle(data: ReactionEvent) {
        data = removeCustomKeys(data);
        data = convertKeysToCamelCase(data);
        this.emitter.emit(EmitEvent.Reaction, data);
    }
}