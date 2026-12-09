import { joinRoom, type JsonValue, type Room } from "trystero";
import { Emitter } from "./emitter";
import { parseMessage, type Message } from "./protocol";

export type PeerId = string;

/** A connection to the other browsers in a room. Real (Trystero) or in memory (tests). */
export interface RoomLink {
  /** Send to one peer, or to everyone in the room. */
  send(message: Message, to?: PeerId): void;
  onMessage(handler: (message: Message, from: PeerId) => void): () => void;
  onPeerJoin(handler: (peer: PeerId) => void): () => void;
  onPeerLeave(handler: (peer: PeerId) => void): () => void;
  leave(): void;
}

const APP_ID = "birpong";
const ACTION = "msg";

/**
 * Rooms still being left, by room id. Trystero refuses to join a room that is still active, and
 * leaving takes a moment, so a join of the same room waits for the leave to finish.
 */
const leaving = new Map<string, Promise<void>>();

/**
 * Peers find each other through Trystero's public relays and then talk over a WebRTC data
 * channel; no server of ours is involved.
 */
export function joinTrysteroRoom(code: string): RoomLink {
  const roomId = `${APP_ID}-${code}`;
  const messages = new Emitter<{ message: Message; from: PeerId }>();
  const joins = new Emitter<PeerId>();
  const leaves = new Emitter<PeerId>();

  // Everything goes through this promise, so sends made before the room is joined wait for it
  // and keep their order.
  const ready = (leaving.get(roomId) ?? Promise.resolve()).then(() => {
    // No saved identity: each visit gets throwaway keys, nothing is stored in the browser.
    const room = joinRoom({ appId: APP_ID, identity: "none" }, roomId);
    const action = room.makeAction<JsonValue>(ACTION);
    action.onMessage((data, { peerId }) => {
      const message = parseMessage(data);
      if (message) messages.emit({ message, from: peerId });
    });
    room.onPeerJoin(({ peerId }) => joins.emit(peerId));
    room.onPeerLeave(({ peerId }) => leaves.emit(peerId));
    return { room, action };
  });

  return {
    send: (message, to) =>
      void ready.then(({ action }) =>
        // Sending to a peer that has just left rejects; the leave event handles that case.
        action
          .send(message as unknown as JsonValue, to ? { target: to } : undefined)
          .catch(() => {}),
      ),
    onMessage: (handler) => messages.on(({ message, from }) => handler(message, from)),
    onPeerJoin: (handler) => joins.on(handler),
    onPeerLeave: (handler) => leaves.on(handler),
    leave: () => {
      const done = ready
        .then(({ room }: { room: Room }) => room.leave())
        .catch(() => {})
        .finally(() => {
          if (leaving.get(roomId) === done) leaving.delete(roomId);
        });
      leaving.set(roomId, done);
    },
  };
}
