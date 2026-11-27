import RequestEvent from "./events/RequestEventsHandler";
import { Highrise, SessionInfo } from "./highrise";

class HR {
    private readonly highrise: Highrise;
    public action: RequestEvent;
    public on: (...args: any[]) => void;
    public off: (...args: any[]) => void;
    public connect: (token: string, roomId: string, cb?: () => void) => void;

    constructor(token?: string, roomId?: string, options: any = {}) {
        this.highrise = new Highrise(token, roomId, options);
        this.connect = this.highrise.connect.bind(this.highrise);
        this.on = this.highrise.on.bind(this.highrise);
        this.off = this.highrise.off.bind(this.highrise);
        this.action = this.highrise.action;
    }

    /** Whether the socket is open right now. */
    public isConnected(): boolean {
        return this.highrise.isConnected();
    }

    /** This client's session identity (bot user id, room owner, room name), set on Ready. */
    public get session(): SessionInfo | null {
        return this.highrise.session;
    }

    /** Requests still waiting for a response (should stay near 0). */
    public pendingRequestCount(): number {
        return this.highrise.pendingRequestCount();
    }

    public changeRoom(token: string, newRoomId: string): Promise<void> {
        return this.highrise.changeRoom(token, newRoomId);
    }

    public close(): Promise<void> {
        return this.highrise.close();
    }
}

export default HR;
