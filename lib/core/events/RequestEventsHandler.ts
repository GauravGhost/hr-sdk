import { AnchorHitPayload, ChangeRoomPrevilegePayload, EmotePayload, Facing, FloorHitPayload, GetBackpackResponse, GetRoomPrivilegePayload, GetRoomPrivilegeResponse, GoldBars, ModerateRoomPayload, ModerationAction, ReactionPayload, TeleportPayload, TipUserPayload, UserWithPosition, IndicatorPayload, ChangeBackpackPayload, VoiceStatus, MoveUserToRoomPayload, Wallet, WalletType, WhisperPayload, InviteSpeakerPayload, RemoveSpeakerPayload, GetUserOutfitPayload, GetUserOutfitResponse, GetConversationsPayload, GetConversationsResponse, SendMessagePayload, MessageType, SendBulkMessagePayload, GetMessagePayload, GetMessageResponse, Message, LeaveConversationPayload, Item, RoomPermission, BuyVoiceTimePayload, PaymentMethod, BuyVoiceTimeResponse, PaymentResult, BuyRoomBoostPayload, BuyRoomBoostResponse, BuyItemPayload, BuyItemResponse, ChannelPayload, SetOutfitPayload, GetInventoryPayload, GetInventoryResponse, MessageMediaPayload, MessageMediaResponse } from "../../types/types";
import hrCache from "../../utils/cache";
import { PayloadError, RequestError, ResponseError, WebSocketError } from "../../utils/error";
import { EmitEvent } from "../../types/types";
import {removeCustomKeys } from "../../utils/utils";
import { anchorSchema, buyItemSchema, buyRoomBoostSchema, buyVoiceTimeSchema, changeRoomPrivilegesSchema, channelSchema, emoteSchema, floorHitSchema, getConversationSchema, getMessageSchema, getOutfitSchema, getRoomPrivilegeSchema, inviteSpeakerSchema, leaveConversationSchema, messageMediaSchema, moderationSchema, moveUserToRoomSchema, positionSchema, removeSpeakerSchema, roomPermissionSchema, sendBulkMessageSchema, sendMessageSchema, setOutfitSchema, teleportSchema, tipUserSchema, userSchema, validate, validateAndThrow, validateEnum, whisperSchema } from "../../utils/validation";
import { Highrise } from "../highrise";
import RequestEventStrategy, { IndicatorHandler, ChangeBackpackHandler, CheckVoiceChatHandler, AnchorHitHandler, BuyItemHandler, BuyRoomBoostHandler, BuyVoiceTimeHandler, ChangeRoomPrevilegeHandler, ChannelHandler, ChatHandler, EmoteHandler, FloorHitHandler, GetBackpackHandler, GetConversationsHandler, GetInventoryHandler, GetMessageHandler, GetRoomPrivilegeHandler, GetUserOutfitHandler, InviteSpeakerHandler, LeaveConversationHandler, MessageMediaHandler, ModerationHandler, MoveUserToRoomHandler, ReactionHandler, RemoveSpeakerHandler, RequestEventWithPromiseStrategy, RoomUsersHandler, SendBulkMessageHandler, SendMessageHandler, SetOutfitHandler, TeleportHandler, TipUserHandler, WalletHandler } from "./RequestEvent";



/** Server limit for SendBulkMessageRequest. */
const MAX_BULK_RECIPIENTS = 100;

class RequestEvent {
    constructor(private readonly hr: Highrise) {
    }
    broadcastMessage(message: string): Promise<void> {
        try {
            if (!message) {
                throw new PayloadError("Invalid message payload");
            }
            const chatStrategy = new ChatHandler();
            const handler = new RequestEventStrategy(this.hr, chatStrategy);
            return handler.execute({ message: message });

        } catch (error) {
            throw error;
        }
    };

    whisper(data: WhisperPayload): Promise<void> {
        try {
            // Validation Handling.
            validateAndThrow(validate(data, whisperSchema));

            const chatStrategy = new ChatHandler();
            const handler = new RequestEventStrategy(this.hr, chatStrategy);
            return handler.execute({ ...data, whisper: true });

        } catch (error) {
            throw error;
        }
    };

    emote(data: EmotePayload): Promise<void> {
        try {
            // Validation Handling.
            validateAndThrow(validate(data, emoteSchema));

            const emoteStrategy = new EmoteHandler();
            const handler = new RequestEventStrategy(this.hr, emoteStrategy);
            return handler.execute(data);

        } catch (error) {
            throw error;
        }
    };

    sit({ entityId, anchorIx = 0 }: AnchorHitPayload): Promise<void> {
        try {
            // Validation Handling.
            validateAndThrow(validate({ entityId, anchorIx }, anchorSchema));

            const anchorHitStrategy = new AnchorHitHandler();
            const handler = new RequestEventStrategy(this.hr, anchorHitStrategy);
            const result = handler.execute({ entityId, anchorIx });
            // PlayerSit used to come from the reply to the bot's own sit; keep emitting it.
            result.then(() => this.hr.emit(EmitEvent.PlayerSit, { entityId, anchorIx }), () => { });
            return result;

        } catch (error) {
            throw error;
        }
    };

    async getWallet(): Promise<Array<Wallet>> {
        try {
            const walletStrategy = new WalletHandler();
            const handler = new RequestEventWithPromiseStrategy(this.hr, walletStrategy);
            const response = await handler.execute({});
            return response.content;

        } catch (error) {
            throw error;
        }
    };

    async getGold(): Promise<Wallet> {
        try {
            const wallet = await this.getWallet();
            const gold = wallet.find((token) => token.type === WalletType.gold);
            if (!gold) {
                throw new ResponseError("Wallet not found");
            }
            return gold;

        } catch (error) {
            throw error;
        }
    };

    async getBoostToken(): Promise<Wallet> {
        try {
            const wallet = await this.getWallet();
            const boostToken = wallet.find((token) => token.type === WalletType.roomBoostTokens);
            if (!boostToken) {
                throw new ResponseError("Boost token not found");
            }
            return boostToken;

        } catch (error) {
            throw error;
        }
    };

    async getVoiceToken(): Promise<Wallet> {
        try {
            const wallet = await this.getWallet();
            const voiceToken = wallet.find((token) => token.type === WalletType.roomVoiceTokens);
            if (!voiceToken) {
                throw new ResponseError(`Voice token not found`);
            }
            return voiceToken;

        } catch (error) {
            throw error;
        }
    };

    /**
     * @param {FloorHitPayload} data
     */

    walk(data: FloorHitPayload): Promise<void> {
        try {
            validateAndThrow(validate(data, floorHitSchema));

            const floorHitStrategy = new FloorHitHandler();
            const handler = new RequestEventStrategy(this.hr, floorHitStrategy);
            return handler.execute(data);
        } catch (error) {
            throw error;
        }
    };

    teleport(data: TeleportPayload): Promise<void> {
        try {

            // Validation Handling.
            validateAndThrow(validate(data, teleportSchema));
            validateAndThrow(validate(data.destination, positionSchema));
            validateAndThrow(validateEnum(data.destination.facing, Facing));

            const teleportStrategy = new TeleportHandler();
            const handler = new RequestEventStrategy(this.hr, teleportStrategy);
            return handler.execute(data);
        } catch (error) {
            throw error;
        }
    };

    reaction(data: ReactionPayload): Promise<void> {
        try {
            const reactionStrategy = new ReactionHandler();
            const handler = new RequestEventStrategy(this.hr, reactionStrategy);
            return handler.execute(data);

        } catch (error) {
            throw error;
        }
    }

    async getRoomUsers(): Promise<Array<UserWithPosition>> {
        try {
            const userStrategy = new RoomUsersHandler();
            const handler = new RequestEventWithPromiseStrategy(this.hr, userStrategy);
            const response = await handler.execute({});
            let users: Array<UserWithPosition> = response.content;
            // This client's own bot, not whichever bot in the process connected last.
            const botUserId = this.hr.session?.botUserId ?? hrCache.get('botUserId');
            users = users.filter(user => user[0].id !== botUserId);
            return users;
        } catch (error) {
            throw error;
        }
    };

    async getRoomUserByUsername(username: string): Promise<UserWithPosition> {
        try {
            if (!username) {
                throw new PayloadError("username cannot be empty");
            }
            const users = await this.getRoomUsers();
            const user = users.find((userData: UserWithPosition) => userData[0].username === username);
            if (!user) {
                throw new RequestError(`User with username "${username}" not found`);
            }
            return user;

        } catch (error) {
            throw error;
        }
    };

    async getRoomUserByUserId(userId: string): Promise<UserWithPosition> {
        try {
            if (!userId) {
                throw new PayloadError("userId cannot be empty");
            }
            const users = await this.getRoomUsers();
            const user = users.find((userData: UserWithPosition) => userData[0].id === userId);
            if (!user) {
                throw new RequestError(`User with userId "${userId}" not found`);
            }
            return user;

        } catch (error) {
            throw error;
        }
    };

    /**
     * Resolves with the result (`success`, `insufficient_funds`, ...). Safe without `await`:
     * failures are also emitted as an `Error` event.
     */
    tipUser(data: TipUserPayload): Promise<string> {
        try {
            // Validation Handling.
            validateAndThrow(validate(data, tipUserSchema));
            validateAndThrow(validateEnum(data.goldBar, GoldBars));

            if (!this.hr.isConnected()) {
                throw new WebSocketError("WebSocket is not open. Message cannot be sent");
            }
            // The request carries a rid, so its reply must be tracked: untracked replies are
            // dropped as stale. Failures surface as an Error event, as before.
            const handler = new RequestEventWithPromiseStrategy(this.hr, new TipUserHandler());
            const result: Promise<string> = handler.execute(data).then((response: any) => response?.result);
            result.then(
                (outcome) => {
                    if (outcome && outcome !== 'success') {
                        this.hr.emit(EmitEvent.Error, `Tip to ${data.userId} failed: ${outcome}`);
                    }
                },
                (error: Error) => this.hr.emit(EmitEvent.Error, error.message),
            );
            return result;

        } catch (error) {
            throw error;
        }
    };

    modAction(data: ModerateRoomPayload): Promise<void> {
        try {
            // Validation Handling.
            validateAndThrow(validate(data, moderationSchema));
            validateAndThrow(validateEnum(data.moderationAction, ModerationAction));

            const modStrategy = new ModerationHandler();
            const handler = new RequestEventStrategy(this.hr, modStrategy);
            return handler.execute(data);

        } catch (error) {
            throw error;
        }
    };

    async getRoomPrivilege(data: GetRoomPrivilegePayload): Promise<RoomPermission> {
        try {
            validateAndThrow(validate(data, getRoomPrivilegeSchema));

            const roomPrivilegeStrategy = new GetRoomPrivilegeHandler();
            const handler = new RequestEventWithPromiseStrategy(this.hr, roomPrivilegeStrategy);
            const response: GetRoomPrivilegeResponse = await handler.execute(data);
            return response.content;

        } catch (error) {
            throw error;
        }
    };

    changeRoomPrivilege(data: ChangeRoomPrevilegePayload): Promise<void> {
        try {
            validateAndThrow(validate(data, changeRoomPrivilegesSchema));
            validateAndThrow(validate(data.permission, roomPermissionSchema));

            const changeRoomPrivilegeStrategy = new ChangeRoomPrevilegeHandler();
            const handler = new RequestEventStrategy(this.hr, changeRoomPrivilegeStrategy);
            return handler.execute(data);

        } catch (error) {
            throw error;
        }
    };

    moveUserToRoom(data: MoveUserToRoomPayload): Promise<void> {
        try {
            validateAndThrow(validate(data, moveUserToRoomSchema));

            const moveUserToRoomStrategy = new MoveUserToRoomHandler();
            const handler = new RequestEventStrategy(this.hr, moveUserToRoomStrategy);
            return handler.execute(data);

        } catch (error) {
            throw error;
        }
    };

    async getBackpack(data: { userId: string }): Promise<{ [key: string]: number }> {
        try {
            if (!data.userId) {
                throw new PayloadError("userId is required");
            }

            // Keys are item ids (e.g. gold_bar_1): camelCasing them corrupted the ids.
            const payload: any = new GetBackpackHandler().createPayload(data);
            const response: GetBackpackResponse = await this.hr.request(payload, { raw: true });
            return response.backpack;

        } catch (error) {
            throw error;
        }
    };

    inviteSpeaker(data: InviteSpeakerPayload): Promise<void> {
        try {
            validateAndThrow(validate(data, inviteSpeakerSchema));

            const inviteSpeakerStrategy = new InviteSpeakerHandler();
            const handler = new RequestEventStrategy(this.hr, inviteSpeakerStrategy);
            return handler.execute(data);

        } catch (error) {
            throw error;
        }
    };

    removeSpeaker(data: RemoveSpeakerPayload): Promise<void> {
        try {
            validateAndThrow(validate(data, removeSpeakerSchema));

            const removeSpeakerStrategy = new RemoveSpeakerHandler();
            const handler = new RequestEventStrategy(this.hr, removeSpeakerStrategy);
            return handler.execute(data);

        } catch (error) {
            throw error;
        }
    };

    async getOutfitasync(data: GetUserOutfitPayload): Promise<Array<Item>> {
        try {
            validateAndThrow(validate(data, getOutfitSchema));

            const getOutfitStrategy = new GetUserOutfitHandler();
            const handler = new RequestEventWithPromiseStrategy(this.hr, getOutfitStrategy);
            const response: GetUserOutfitResponse = await handler.execute(data);
            return response.outfit;

        } catch (error) {
            throw error;
        }
    };

    setOutfit(data: SetOutfitPayload): Promise<void> {
        try {
            validateAndThrow(validate(data, setOutfitSchema))

            const setOutfitStrategy = new SetOutfitHandler();
            const handler = new RequestEventStrategy(this.hr, setOutfitStrategy);
            return handler.execute(data);

        } catch (error) {
            throw error;
        }
    };

    async getConversation(data: GetConversationsPayload) {
        try {
            validateAndThrow(validate(data, getConversationSchema));

            const getConversationStrategy = new GetConversationsHandler();
            const handler = new RequestEventWithPromiseStrategy(this.hr, getConversationStrategy);
            const response = await handler.execute(data);
            const newResponse: GetConversationsResponse = removeCustomKeys(response);
            return newResponse;

        } catch (error) {
            throw error;
        }
    };

    sendMessageToUser(data: SendMessagePayload): Promise<void> {
        try {
            validateAndThrow(validate(data, sendMessageSchema));
            validateAndThrow(validateEnum(data.type, MessageType));
            if (data.type === MessageType.media && !data.mediaId) {
                throw new PayloadError("mediaId is required for media messages");
            }

            const sendMessageStrategy = new SendMessageHandler();
            const handler = new RequestEventStrategy(this.hr, sendMessageStrategy)
            return handler.execute(data);

        } catch (error) {
            throw error;
        }
    };

    sendBulkMessageToUser = ((data: SendBulkMessagePayload): Promise<void> => {
        try {
            validateAndThrow(validate(data, sendBulkMessageSchema));
            validateAndThrow(validateEnum(data.type, MessageType));
            if (data.type === MessageType.media) {
                throw new PayloadError("Bulk messages support only text and invite");
            }
            if (!Array.isArray(data.userIds) || data.userIds.length === 0 || data.userIds.length > MAX_BULK_RECIPIENTS) {
                throw new PayloadError(`userIds must contain 1-${MAX_BULK_RECIPIENTS} users`);
            }

            const sendBulkMessageStrategy = new SendBulkMessageHandler();
            const handler = new RequestEventStrategy(this.hr, sendBulkMessageStrategy);
            return handler.execute(data);

        } catch (error) {
            throw error;
        }
    });

    getMessage = (async (data: GetMessagePayload): Promise<Message[]> => {
        try {
            validateAndThrow(validate(data, getMessageSchema));

            const getMessageStrategy = new GetMessageHandler();
            const handler = new RequestEventWithPromiseStrategy(this.hr, getMessageStrategy);
            const response: GetMessageResponse = await handler.execute(data);
            return response.messages;

        } catch (error) {
            throw error;
        }
    });

    leaveConversation = ((data: LeaveConversationPayload): Promise<void> => {
        try {
            validateAndThrow(validate(data, leaveConversationSchema));

            const leaveConversationStrategy = new LeaveConversationHandler();
            const handler = new RequestEventStrategy(this.hr, leaveConversationStrategy);
            return handler.execute(data);

        } catch (error) {
            throw error;
        }
    });

    buyVoice = (async (data: BuyVoiceTimePayload): Promise<PaymentResult> => {
        try {
            validateAndThrow(validate(data, buyVoiceTimeSchema));
            validateAndThrow(validateEnum(data.paymentMethod, PaymentMethod));

            const buyVoiceStrategy = new BuyVoiceTimeHandler();
            const handler = new RequestEventWithPromiseStrategy(this.hr, buyVoiceStrategy);
            const response: BuyVoiceTimeResponse = await handler.execute(data);
            return response.result;

        } catch (error) {
            throw error;
        }
    });

    buyBoost = (async (data: BuyRoomBoostPayload): Promise<PaymentResult> => {
        try {
            validateAndThrow(validate(data, buyRoomBoostSchema));
            validateAndThrow(validateEnum(data.paymentMethod, PaymentMethod));

            const buyRoomBoostStrategy = new BuyRoomBoostHandler();
            const handler = new RequestEventWithPromiseStrategy(this.hr, buyRoomBoostStrategy);
            const response: BuyRoomBoostResponse = await handler.execute(data);
            return response.result;

        } catch (error) {
            throw error;
        }
    });

    buyItem = (async (data: BuyItemPayload): Promise<PaymentResult> => {
        try {
            validateAndThrow(validate(data, buyItemSchema));

            const buyItemStrategy = new BuyItemHandler();
            const handler = new RequestEventWithPromiseStrategy(this.hr, buyItemStrategy);
            const response: BuyItemResponse = await handler.execute(data);
            return response.result;

        } catch (error) {
            throw error;
        }
    });

    channel = ((data: ChannelPayload): Promise<void> => {
        try {
            validateAndThrow(validate(data, channelSchema));

            const channelStrategy = new ChannelHandler();
            const handler = new RequestEventStrategy(this.hr, channelStrategy);
            return handler.execute(data);

        } catch (error) {
            throw error;
        }
    });

    getInventory = (async (): Promise<Array<Item>> => {
        try {
            const getInventoryStrategy = new GetInventoryHandler();
            const handler = new RequestEventWithPromiseStrategy(this.hr, getInventoryStrategy);
            const response: GetInventoryResponse = await handler.execute({})
            return response.items;

        } catch (error) {
            throw error;
        }
    })

    /** Show an icon over the bot (`null` clears it). */
    setIndicator = ((data: IndicatorPayload): Promise<void> => {
        if (!data || (data.icon !== null && typeof data.icon !== 'string')) {
            throw new PayloadError("icon must be a string or null");
        }
        return new RequestEventStrategy(this.hr, new IndicatorHandler()).execute(data);
    })

    /** Add (positive) or remove (negative) items in a user's backpack. */
    changeBackpack = (async (data: ChangeBackpackPayload): Promise<void> => {
        if (!data?.userId) throw new PayloadError("userId is required");
        const entries = Object.entries(data.changes ?? {});
        if (entries.length === 0 || entries.some(([, amount]) => !Number.isInteger(amount))) {
            throw new PayloadError("changes must map item ids to integer amounts");
        }
        const payload: any = new ChangeBackpackHandler().createPayload(data);
        await this.hr.request(payload, { raw: true });
    })

    /** Voice chat status: time left, default speakers, and each user's voice state. */
    getVoiceStatus = (async (): Promise<VoiceStatus> => {
        const payload: any = new CheckVoiceChatHandler().createPayload({});
        // `users` is keyed by user id: keep the keys as sent.
        const response = await this.hr.request(payload, { raw: true });
        return {
            secondsLeft: response.seconds_left,
            autoSpeakers: response.auto_speakers ?? [],
            users: response.users ?? {},
        };
    })

    /** The bot's own outfit. */
    getMyOutfit = (async (): Promise<Array<Item>> => {
        const botUserId = this.hr.session?.botUserId;
        if (!botUserId) throw new RequestError("Not connected yet: the bot's user id is unknown");
        return this.getOutfitasync({ userId: botUserId });
    })

    /** Alias with the corrected name; `getOutfitasync` is kept for compatibility. */
    getOutfit = ((data: GetUserOutfitPayload): Promise<Array<Item>> => this.getOutfitasync(data))

    uploadMedia = (async (data: MessageMediaPayload): Promise<MessageMediaResponse> => {
        try {
            validateAndThrow(validate(data, messageMediaSchema));

            const uploadMediaStrategy = new MessageMediaHandler();
            const handler = new RequestEventWithPromiseStrategy(this.hr, uploadMediaStrategy);
            const response: MessageMediaResponse = await handler.execute(data);
            return response;

        } catch (error) {
            throw error;
        }
    })

}
export default RequestEvent;