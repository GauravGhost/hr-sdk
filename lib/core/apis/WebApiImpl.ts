import { AxiosResponse } from "axios";
import WebApi from "./WebApi";
import { RoomResponse, UserResponse } from "../../types/types";
import { convertKeysToCamelCase } from "../../utils/utils";

const webApi = new WebApi();

export const webApiImpl = {
    getUserById(userId: string): Promise<UserResponse> {
        const endpoint = `/users/${encodeURIComponent(userId)}`;
        return webApi.get(endpoint)
            .then((response: AxiosResponse) => convertKeysToCamelCase(response.data.user))
            .catch((error) => {
                throw error;
            });
    },

    getUserByUsername(username: string): Promise<UserResponse> {
        const endpoint = '/users';
        const queryParams = { username };
        return webApi.get(endpoint, queryParams)
            .then((response: AxiosResponse) => {
                // The search can return a different (similar) user, or none: `!user && ...`
                // crashed on an empty result and accepted any non-matching first hit.
                const users: any[] = response.data?.users ?? [];
                const wanted = username.toLowerCase();
                const user = users.find((u) => u?.username?.toLowerCase() === wanted);
                if (!user) {
                    throw new Error("User not found");
                }
                return this.getUserById(user.user_id)
                    .then((userResponse: UserResponse) => userResponse);
            })
            .catch((error) => {
                throw error;
            });
    },

    getRoomById(roomId: string): Promise<RoomResponse> {
        const endpoint = `/rooms/${encodeURIComponent(roomId)}`;
        return webApi.get(endpoint)
            .then((response: AxiosResponse) => {
                const roomData = response.data.room;
                if (!roomData) { throw new Error("Room not found") }
                return convertKeysToCamelCase(roomData);
            })
            .catch((error) => {
                throw error;
            })
    }
}


