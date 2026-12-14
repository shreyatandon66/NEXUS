import { describe, expect, it } from "vitest";
import { parseYouTubeId } from "@/lib/nexus/youtube";
import { extractRoomId, pickNext, type QueueItem } from "@/lib/nexus/store";

describe("parseYouTubeId", () => {
  it("accepts watch, youtu.be and embed links", () => {
    expect(parseYouTubeId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
    expect(parseYouTubeId("https://www.youtube.com/embed/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });
  it("rejects other links", () => {
    expect(parseYouTubeId("https://vimeo.com/123")).toBeNull();
    expect(parseYouTubeId("hello")).toBeNull();
  });
});

describe("rooms", () => {
  it("reads a room ID from a link or code", () => {
    expect(extractRoomId("https://x.app/room/k7qx2m")).toBe("K7QX2M");
    expect(extractRoomId("ABC")).toBeNull();
  });
  it("plays the most-voted item next, ties in queue order", () => {
    const q = (id: string, votes: string[]): QueueItem => ({ id, videoId: id, title: null, by: "a", votes, addedAt: 0 });
    expect(pickNext([q("a", ["1"]), q("b", ["1", "2"]), q("c", ["3", "4"])])?.id).toBe("b");
  });
});
