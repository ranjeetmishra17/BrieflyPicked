import crypto from "node:crypto";

export type VideoJoinResult = {
  configured: boolean;
  provider: "livekit";
  roomName: string;
  serverUrl: string | null;
  token: string | null;
  recordingActive: boolean;
  setupHint?: string;
};

export function getVideoProviderConfig(): {
  configured: boolean;
  provider: "livekit";
  serverUrl: string | null;
} {
  const provider = (process.env.VIDEO_PROVIDER ?? "").trim().toLowerCase();
  const apiKey = (process.env.LIVEKIT_API_KEY ?? process.env.VIDEO_API_KEY ?? "").trim();
  const apiSecret = (process.env.LIVEKIT_API_SECRET ?? process.env.VIDEO_API_SECRET ?? "").trim();
  const serverUrl = (process.env.LIVEKIT_URL ?? process.env.NEXT_PUBLIC_VIDEO_PUBLIC_KEY ?? "").trim();

  const configured =
    (provider === "" || provider === "livekit") &&
    Boolean(apiKey) &&
    Boolean(apiSecret) &&
    Boolean(serverUrl);

  return {
    configured,
    provider: "livekit",
    serverUrl: serverUrl || null,
  };
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function signLiveKitJwt(args: {
  apiKey: string;
  apiSecret: string;
  identity: string;
  name: string;
  roomName: string;
  ttlSeconds?: number;
}): string {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + (args.ttlSeconds ?? 3600);
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: args.apiKey,
      sub: args.identity,
      name: args.name,
      nbf: now,
      exp,
      video: {
        roomCreate: true,
        roomJoin: true,
        room: args.roomName,
        canPublish: true,
        canSubscribe: true,
        canPublishData: true,
      },
    })
  );
  const signature = crypto
    .createHmac("sha256", args.apiSecret)
    .update(`${header}.${payload}`)
    .digest();
  return `${header}.${payload}.${base64UrlEncode(signature)}`;
}

export function getSessionRoomName(sessionId: string): string {
  return `bp-session-${sessionId}`;
}

export function issueLiveKitJoinToken(args: {
  sessionId: string;
  participantIdentity: string;
  participantName: string;
  recordingConsentAt?: string | null;
}): VideoJoinResult {
  const config = getVideoProviderConfig();
  const roomName = getSessionRoomName(args.sessionId);
  const recordingActive = Boolean(args.recordingConsentAt);

  if (!config.configured) {
    return {
      configured: false,
      provider: "livekit",
      roomName,
      serverUrl: null,
      token: null,
      recordingActive: false,
      setupHint:
        "Set LIVEKIT_URL, LIVEKIT_API_KEY, and LIVEKIT_API_SECRET in your environment (server-only).",
    };
  }

  const apiKey = (process.env.LIVEKIT_API_KEY ?? process.env.VIDEO_API_KEY ?? "").trim();
  const apiSecret = (process.env.LIVEKIT_API_SECRET ?? process.env.VIDEO_API_SECRET ?? "").trim();
  const token = signLiveKitJwt({
    apiKey,
    apiSecret,
    identity: args.participantIdentity,
    name: args.participantName,
    roomName,
  });

  return {
    configured: true,
    provider: "livekit",
    roomName,
    serverUrl: config.serverUrl,
    token,
    recordingActive,
  };
}
