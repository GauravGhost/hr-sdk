export type Options = {
    maxRetries?: number;
    retryDelay?: number;
    /** How long a request waiting for a response (getRoomUsers, getMessage...) may take. Default 15000ms. */
    requestTimeout?: number;
}
export enum EmitEvent {
    Ready = 'Ready',
    PlayerJoin = 'PlayerJoin',
    PlayerLeft = 'PlayerLeft',
    Chat = 'Chat',
    PlayerMovement = "PlayerMovement",
    PlayerSit = "PlayerSit",
    Error = "Error",
    Moderate = "Moderate",
    Message = "Message",
    Tip = "Tip",
    Channel = "Channel",
    Reaction = "Reaction",
    /** The socket closed (the SDK reconnects by itself unless close() was called). */
    Disconnected = "Disconnected",
    /** A reconnect is scheduled: `{ attempt, delay }`. */
    Reconnecting = "Reconnecting",
    /** All automatic reconnect attempts failed; call connect() to try again. */
    ReconnectFailed = "ReconnectFailed",
    /** A user performed an emote in the room. */
    Emote = "Emote",
    /** Voice chat status changed in the room. */
    Voice = "Voice",
    /**
     * The server refused the session and asked not to reconnect (`do_not_reconnect`),
     * e.g. an invalid token. `{ reason }`. The SDK will not retry by itself.
     */
    Stopped = "Stopped"
}

export enum Reaction {
    clap = "clap",
    heart = "heart",
    thumbs = "thumbs",
    wave = "wave",
    wink = "wink"
}

export enum Facing {
    FrontRight = "FrontRight",
    FrontLeft = "FrontLeft",
    BackRight = "BackRight",
    BackLeft = "BackLeft"
}

export enum ModerationAction {
    kick = "kick",
    ban = "ban",
    unban = "unban",
    mute = "mute",
    unmute = "unmute"
}

export enum PaymentMethod {
    bot_wallet_only = "bot_wallet_only"
}

export enum GoldBars {
    goldBar1 = "gold_bar_1",
    goldBar5 = "gold_bar_5",
    goldBar10 = "gold_bar_10",
    goldBar50 = "gold_bar_50",
    goldBar100 = "gold_bar_100",
    goldBar500 = "gold_bar_500",
    goldBar1k = "gold_bar_1k",
    goldBar5000 = "gold_bar_5000",
    goldBar10k = "gold_bar_10k"
};

export enum WalletType {
    gold = "gold",
    roomBoostTokens = "room_boost_tokens",
    roomVoiceTokens = "room_voice_tokens"
}

export enum PaymentResult {
    success = "success",
    insufficientFunds = "insufficient_funds",
    onlyTokenBought = "only_token_bought",
}

export enum MessageType {
    text = "text",
    invite = "invite",
    /** Direct messages only (sendMessageToUser), with `mediaId` from uploadMedia(). */
    media = "media"
}
export type UserWithPosition = [User, Position | AnchorPosition];

export interface Position {
    x: number,
    y: number,
    z: number,
    facing: string
}

export interface Item {
    type: string
    amount: number;
    id: string;
    accountBound: boolean
    activePalette: number | null
}

export interface CurrencyItem {
    type: string;
    amount: number
}


export interface RoomPermission {
    moderator: boolean | null;
    designer: boolean | null;
}
export type RoomPermissionType =
    | { designer: boolean; moderator?: boolean }
    | { designer?: boolean; moderator: boolean }
    | { designer: boolean; moderator: boolean };

export interface User {
    id: string;
    username: string;
}

export interface Conversation {
    id: string;
    didJoin: boolean;
    unreadCount: number;
    muted: boolean;
    lastMessage: Message;
    memberIds: string[];
    name: string;
    ownerId: string;
}

export interface Message {
    messageId: string;
    conversationId: string;
    createdAt: string | null;
    content: string;
    senderId: string;
    category: MessageType;
}


export interface RoomInfo {
    roomName: string;
    ownerId: string;
}


export interface AnchorPosition {
    entityId: string;
    anchorId: number;
}

export interface EmotePayload {
    emoteId: string,
    targetUserId?: string
}

export interface Wallet {
    type: WalletType;
    amount: number
}

export interface RoomUser {
    user: User;
    position: Position;
}

export interface RoomUsers {
    users: RoomUser[];
}

export interface WhisperPayload {
    message: string;
    whisperTargetId: string;
}

export interface AnchorHitPayload {
    entityId: string,
    anchorIx?: number,
}

export interface FloorHitPayload extends Position {
}


export interface TeleportPayload {
    userId: string;
    destination: Position
}

export interface ReactionPayload {
    reaction: Reaction;
    targetUserId: string;
}

export interface ChannelPayload {
    message: string,
    tags?: Set<string> | Array<string>
    /** Limit delivery to these user ids. */
    onlyTo?: Set<string> | Array<string> | null
}

export interface ModerateRoomPayload {
    userId: string;
    moderationAction: ModerationAction;
    actionLength?: number;
}

// async
export interface GetRoomPrivilegePayload {
    userId: string;
}

export interface GetRoomPrivilegeResponse {
    content: RoomPermission
}

export interface ChangeRoomPrevilegePayload {
    userId: string;
    permission: RoomPermissionType;
}

export interface MoveUserToRoomPayload {
    userId: string;
    roomId: string;
}

// async backpack
export interface GetBackpackPayload {
    userId: string;
}

export interface GetBackpackResponse {
    backpack: { [key: string]: number };
}

export interface ChangeBackpackPayload {
    userId: string;
    /** Item id → amount to add (negative to remove), e.g. `{ "gold_bar_1": 2 }`. */
    changes: Record<string, number>
}

export interface IndicatorPayload {
    /** Icon shown over the bot; `null` clears it. */
    icon: string | null;
}

export type VoiceUserStatus = "invited" | "voice" | "muted";

export interface VoiceStatus {
    /** Seconds until voice chat ends. */
    secondsLeft: number;
    /** Users with voice by default (owner, moderators). */
    autoSpeakers: Array<string>;
    /** User id → voice status. */
    users: Record<string, VoiceUserStatus>;
}

export interface CheckVoiceChatPayload {

}

export interface CheckVoiceChatResponse {
    secondsLeft: number;
    autoSpeakers: string[];
    // users: 
}

export interface InviteSpeakerPayload {
    userId: string;
}

export interface RemoveSpeakerPayload {
    userId: string;
}

export interface GetUserOutfitPayload {
    userId: string;
}

export interface GetUserOutfitResponse {
    outfit: Array<Item>
}

export interface GetUserOutfitResponse {
    outfit: Array<Item>;
}

export interface SetUserOutfitPayload { }

export interface GetConversationsPayload {
    notJoined?: boolean;
    lastId?: string;
}

export interface GetConversationsResponse {
    conversations: Array<Conversation>
    notJoined: number;
}

interface MessagePayload {
    content: string;
    type: MessageType
    roomId?: string;
    worldId?: string;
}

export interface SendMessagePayload extends MessagePayload {
    conversationId: string;
    /** Required when `type` is `media` (id returned by uploadMedia()). */
    mediaId?: string;
}

export interface SendBulkMessagePayload extends MessagePayload {
    userIds: Array<string>;
}

export interface GetMessagePayload {
    conversationId: string;
    lastMessageId?: string | null;
}

export interface GetMessageResponse {
    messages: Message[];
}

export interface LeaveConversationPayload {
    conversationId: string;
}

export interface BuyVoiceTimePayload {
    paymentMethod: PaymentMethod
}

export interface BuyVoiceTimeResponse {
    result: PaymentResult;
}

export interface BuyRoomBoostPayload {
    paymentMethod: PaymentMethod;
    amount: number;
}

export interface BuyRoomBoostResponse {
    result: PaymentResult;
}

export interface TipUserPayload {
    userId: string;
    goldBar: GoldBars;
}

export interface TipUserResponse {
    result: PaymentResult;
}

export interface GetInventoryPayload {
}

export interface GetInventoryResponse {
    items: Array<Item>
}

export interface SetOutfitPayload {
    outfit: Array<Item>;
}

export interface BuyItemPayload {
    itemId: string;
}

export interface BuyItemResponse {
    result: PaymentResult;
}

export interface RateLimit {
    client: Array<number>;
    socials: Array<number>;
}

export interface MessageMedia {
    type: "image" | "gif";
    width: number;
    height: number;
    mediaSizeInBytes: number;
    thumbnailSizeInBytes: number;
    id?: string | null;
    url?: string | null;
    thumbnailUrl?: string | null;
}

export interface MessageMediaPayload {
    media: MessageMedia;
}

export interface MessageMediaResponse {
    media: MessageMedia;
    uploadUrl: string | null;
    thumbnailUploadUrl: string | null;
}

/**
 * ================== Events ==================
 */

export interface SessionMetadataEvent {
    userId: string;
    roomInfo: RoomInfo;
    connectionId: string;
    rateLimits: RateLimit
    sdkVersion: string;
}

export interface ChatEvent {
    user: User;
    message: string;
    whisper: boolean
}
export interface EmoteEvent {
    user: User;
    emoteId: string;
    receiver: User | null;
}

export interface ReactionEvent {
    user: User
    reaction: Reaction
    receiver: User
}

export interface PlayerJoinedEvent {
    user: User
    position: Position | AnchorPosition;
}

export interface PlayerLeftEvent {
    user: User
}

export interface ChannelEvent {
    senderId: string;
    msg: string;
    tags: string[];
}

export interface TipReactionEvent {
    sender: User;
    receiver: User;
    item: Item | CurrencyItem
}

export interface PlayerMovedEvent {
    user: User,
    position: Position | AnchorPosition
}

// export interface VoiceUser{
//     user: User,


// }
export interface VoiceEvent {
    /** Users with voice privileges and their current status. */
    users: Array<[User, "voice" | "muted"]>
    secondsLeft: number
}

export interface MessageEvent {
    userId: string;
    conversationId: string;
    isNewConversation: boolean;
}

export interface RoomModeratedEvent {
    moderatorId: string;
    targetUserId: string;
    moderationType: ModerationAction;
    duration: number | null;
}

/**
 * ================== Web Api ==================
 */

export type SortOrder = "asc" | "desc";

/** Cursor pagination shared by every Web API list endpoint. */
export interface ListParams {
    startsAfter?: string;
    endsBefore?: string;
    sortOrder?: SortOrder;
    /** 1-100, default 20. */
    limit?: number;
}

export interface Paginated {
    total: number;
    firstId: string;
    lastId: string;
}

export interface GetUsersParams extends ListParams { username?: string }
export interface GetRoomsParams extends ListParams { roomName?: string; ownerId?: string }
export interface GetPostsParams extends ListParams { authorId?: string }
export interface GetGrabsParams extends ListParams { title?: string }
export interface GetItemsParams extends ListParams {
    /** Comma separated, e.g. `rare,epic,legendary,none`. */
    rarity?: string;
    itemName?: string;
    category?: string;
}

/** Web API records are large and change often; the commonly used fields are typed, the rest kept. */
export interface UserBasic { userId: string; username: string; [key: string]: any }
export interface RoomBasic { roomId: string; dispName: string; ownerId?: string; [key: string]: any }
export interface PostBasic { postId: string; authorId?: string; [key: string]: any }
export interface ItemBasic { itemId: string; itemName?: string; category?: string; rarity?: string; [key: string]: any }
export interface Grab { grabId: string; title?: string; [key: string]: any }
export interface Post extends PostBasic { }
export interface PublicItem extends ItemBasic { }

export interface UsersResponse extends Paginated { users: Array<UserBasic> }
export interface RoomsResponse extends Paginated { rooms: Array<RoomBasic> }
export interface PostsResponse extends Paginated { posts: Array<PostBasic> }
export interface ItemsResponse extends Paginated { items: Array<ItemBasic> }
export interface GrabsResponse extends Paginated { grabs: Array<Grab> }
export interface ItemResponse {
    item: PublicItem;
    relatedItems: any | null;
    storefrontListings: any | null;
}
export interface RoomResponse {
    roomId: string;
    dispName: string;
    createdAt: string;
    accessPolicy: string;
    category: string;
    ownerId?: string | null;
    locale: string[];
    isHomeRoom?: boolean | null;
    numConnected: number;
    moderatorIds: string[];
    designerIds: string[];
    description?: string | null;
    crewId?: string | null;
    bots?: string | null;
    indicators?: string | null;
    thumbnailUrl?: string | null;
    bannerUrl?: string | null;
}

export interface UserResponse {
    userId: string;
    username: string;
    outfit: Array<Outfit>;
    bio: string;
    lastOnlineIn?: null;
    numFollowers: number;
    numFollowing: number;
    numFriends: number;
    activeRoom?: ActiveRoomInfo | null;
    countryCode: string;
    crew?: Crew | null;
    voiceEnabled: boolean;
    discordId?: string | null;
}

interface Outfit {
    itemId: string;
    name: string;
    rarity: string;
    activePalette: number;
    parts: number;
    colors?: OutfitItemColors | null;
    linkedColors: string;
}
interface OutfitItemColors {
    linkedColors: string
}

interface ActiveRoomInfo {
    id: string;
    displayName: string;
    codeName?: string | null;
}

interface Crew {
    id: string;
    name: string;
}
