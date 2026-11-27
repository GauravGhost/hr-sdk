import { AxiosResponse } from "axios";
import WebApi from "./WebApi";
import {
    GetGrabsParams, GetItemsParams, GetPostsParams, GetRoomsParams, GetUsersParams,
    Grab, GrabsResponse, ItemResponse, ItemsResponse, Post, PostsResponse,
    RoomResponse, RoomsResponse, UserResponse, UsersResponse,
} from "../../types/types";
import { convertKeysToCamelCase, convertKeysToSnakeCase } from "../../utils/utils";

const webApi = new WebApi();

/** `/{collection}/{id}` → the camelCased `key` record of the response. */
function getOne<T>(collection: string, id: string, key: string): Promise<T> {
    if (!id) return Promise.reject(new Error(`${key} id is required`));
    return webApi.get(`/${collection}/${encodeURIComponent(id)}`)
        .then((response: AxiosResponse<any>) => {
            const record = response.data?.[key];
            if (!record) throw new Error(`${key[0].toUpperCase()}${key.slice(1)} not found`);
            return convertKeysToCamelCase(record);
        });
}

/** List endpoints: camelCase params → snake_case query (undefined dropped), camelCased reply. */
function getList<T>(collection: string, params: Record<string, any> = {}): Promise<T> {
    const query = convertKeysToSnakeCase(
        Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== null)),
    );
    return webApi.get(`/${collection}`, query)
        .then((response: AxiosResponse<any>) => convertKeysToCamelCase(response.data));
}

export const webApiImpl = {
    getUserById(userId: string): Promise<UserResponse> {
        return getOne<UserResponse>('users', userId, 'user');
    },

    getUserByUsername(username: string): Promise<UserResponse> {
        return webApi.get('/users', { username })
            .then((response: AxiosResponse<any>) => {
                // The search can return a different (similar) user, or none: `!user && ...`
                // crashed on an empty result and accepted any non-matching first hit.
                const users: any[] = response.data?.users ?? [];
                const wanted = username.toLowerCase();
                const user = users.find((u) => u?.username?.toLowerCase() === wanted);
                if (!user) {
                    throw new Error("User not found");
                }
                return webApiImpl.getUserById(user.user_id);
            });
    },

    /** Search/list users (`username`, pagination). */
    getUsers(params: GetUsersParams = {}): Promise<UsersResponse> {
        return getList<UsersResponse>('users', params);
    },

    getRoomById(roomId: string): Promise<RoomResponse> {
        return getOne<RoomResponse>('rooms', roomId, 'room');
    },

    /** Search/list rooms (`roomName`, `ownerId`, pagination). */
    getRooms(params: GetRoomsParams = {}): Promise<RoomsResponse> {
        return getList<RoomsResponse>('rooms', params);
    },

    getPost(postId: string): Promise<Post> {
        return getOne<Post>('posts', postId, 'post');
    },

    /** List posts (`authorId`, pagination). */
    getPosts(params: GetPostsParams = {}): Promise<PostsResponse> {
        return getList<PostsResponse>('posts', params);
    },

    /** An item with its related items and storefront listings. */
    getItem(itemId: string): Promise<ItemResponse> {
        if (!itemId) return Promise.reject(new Error('item id is required'));
        return webApi.get(`/items/${encodeURIComponent(itemId)}`)
            .then((response: AxiosResponse<any>) => {
                if (!response.data?.item) throw new Error('Item not found');
                return convertKeysToCamelCase(response.data);
            });
    },

    /** Search/list items (`rarity`, `itemName`, `category`, pagination). */
    getItems(params: GetItemsParams = {}): Promise<ItemsResponse> {
        return getList<ItemsResponse>('items', params);
    },

    getGrab(grabId: string): Promise<Grab> {
        return getOne<Grab>('grabs', grabId, 'grab');
    },

    /** List grabs (`title`, pagination). */
    getGrabs(params: GetGrabsParams = {}): Promise<GrabsResponse> {
        return getList<GrabsResponse>('grabs', params);
    },
}
