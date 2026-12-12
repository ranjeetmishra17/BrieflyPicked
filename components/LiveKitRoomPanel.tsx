"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, PhoneOff, Video, VideoOff } from "lucide-react";
import {
  ConnectionState,
  Room,
  RoomEvent,
  Track,
  type RemoteTrack,
} from "livekit-client";

export function LiveKitRoomPanel({
  serverUrl,
  token,
  roomName,
  recordingActive,
  onLeave,
}: {
  serverUrl: string;
  token: string;
  roomName: string;
  recordingActive: boolean;
  onLeave: () => void;
}) {
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteContainerRef = useRef<HTMLDivElement | null>(null);
  const roomRef = useRef<Room | null>(null);

  const [connState, setConnState] = useState<string>("Connecting...");
  const [error, setError] = useState("");
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [remoteCount, setRemoteCount] = useState(0);

  useEffect(() => {
    let active = true;
    const room = new Room({ adaptiveStream: true, dynacast: true });
    roomRef.current = room;

    const syncRemoteCount = () => {
      if (active) setRemoteCount(room.remoteParticipants.size);
    };

    const attachRemoteTrack = (track: RemoteTrack) => {
      if (!remoteContainerRef.current) return;
      if (track.kind === Track.Kind.Video || track.kind === Track.Kind.Audio) {
        const el = track.attach();
        el.setAttribute("data-lk-track", track.sid ?? "");
        if (track.kind === Track.Kind.Video) {
          el.style.width = "100%";
          el.style.height = "100%";
          el.style.objectFit = "cover";
          el.style.borderRadius = "8px";
        }
        remoteContainerRef.current.appendChild(el);
      }
    };

    const detachRemoteTrack = (track: RemoteTrack) => {
      track.detach().forEach((el) => el.remove());
    };

    room.on(RoomEvent.ConnectionStateChanged, (state: ConnectionState) => {
      if (!active) return;
      if (state === ConnectionState.Connected) setConnState("Connected");
      else if (state === ConnectionState.Reconnecting) setConnState("Reconnecting...");
      else if (state === ConnectionState.Disconnected) setConnState("Disconnected");
      else setConnState("Connecting...");
    });

    room.on(RoomEvent.ParticipantConnected, () => syncRemoteCount());
    room.on(RoomEvent.ParticipantDisconnected, () => syncRemoteCount());
    room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
      attachRemoteTrack(track);
      syncRemoteCount();
    });
    room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
      detachRemoteTrack(track);
    });

    async function connect() {
      try {
        await room.connect(serverUrl, token);
        if (!active) return;
        setConnState("Connected");
        syncRemoteCount();
        try {
          await room.localParticipant.enableCameraAndMicrophone();
          const videoPub = Array.from(room.localParticipant.videoTrackPublications.values())[0];
          if (videoPub?.track && localVideoRef.current) {
            videoPub.track.attach(localVideoRef.current);
          }
        } catch (mediaErr: unknown) {
          const msg =
            mediaErr instanceof Error
              ? mediaErr.message
              : "Camera or microphone permission was denied.";
          if (active) setError(`Joined room, but media unavailable: ${msg}`);
          if (active) {
            setMicEnabled(false);
            setCamEnabled(false);
          }
        }
      } catch (connErr: unknown) {
        if (!active) return;
        setConnState("Error");
        setError(
          connErr instanceof Error
            ? connErr.message
            : "Could not connect to LiveKit room."
        );
      }
    }

    void connect();

    return () => {
      active = false;
      room.removeAllListeners();
      void room.disconnect();
      roomRef.current = null;
    };
  }, [serverUrl, token]);

  async function toggleMic() {
    const room = roomRef.current;
    if (!room) return;
    const next = !micEnabled;
    try {
      await room.localParticipant.setMicrophoneEnabled(next);
      setMicEnabled(next);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not toggle microphone.");
    }
  }

  async function toggleCam() {
    const room = roomRef.current;
    if (!room) return;
    const next = !camEnabled;
    try {
      await room.localParticipant.setCameraEnabled(next);
      setCamEnabled(next);
      if (next) {
        const videoPub = Array.from(room.localParticipant.videoTrackPublications.values())[0];
        if (videoPub?.track && localVideoRef.current) {
          videoPub.track.attach(localVideoRef.current);
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not toggle camera.");
    }
  }

  function handleLeave() {
    void roomRef.current?.disconnect();
    onLeave();
  }

  return (
    <div className="card stack" style={{ padding: 14, gap: 12 }}>
      <div className="row wrap" style={{ justifyContent: "space-between", gap: 8 }}>
        <div className="row wrap" style={{ gap: 8 }}>
          <strong className="text-sm">LiveKit Room</strong>
          <span className="badge mono">{roomName}</span>
          <span className={connState === "Connected" ? "badge solid" : "badge"}>{connState}</span>
          <span className={recordingActive ? "badge solid" : "badge"}>
            {recordingActive ? "Recording ON" : "Recording OFF"}
          </span>
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button
            type="button"
            className="btn secondary sm"
            onClick={() => void toggleMic()}
            aria-label={micEnabled ? "Mute microphone" : "Unmute microphone"}
          >
            {micEnabled ? <Mic size={14} /> : <MicOff size={14} />}
            <span>{micEnabled ? "Mic on" : "Muted"}</span>
          </button>
          <button
            type="button"
            className="btn secondary sm"
            onClick={() => void toggleCam()}
            aria-label={camEnabled ? "Turn camera off" : "Turn camera on"}
          >
            {camEnabled ? <Video size={14} /> : <VideoOff size={14} />}
            <span>{camEnabled ? "Cam on" : "Cam off"}</span>
          </button>
          <button type="button" className="btn secondary sm" onClick={handleLeave}>
            <PhoneOff size={14} />
            <span>Leave</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="auth-error" role="alert">
          <span className="text-xs">{error}</span>
        </div>
      )}

      <div className="grid grid-2" style={{ gap: 10 }}>
        <div
          style={{
            position: "relative",
            background: "#0b1220",
            borderRadius: 8,
            aspectRatio: "16 / 9",
            overflow: "hidden",
            display: "grid",
            placeItems: "center",
          }}
        >
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
          <span
            className="mono"
            style={{
              position: "absolute",
              left: 8,
              bottom: 8,
              fontSize: 11,
              color: "#ffffff",
              background: "rgba(11,18,32,0.7)",
              padding: "2px 6px",
              borderRadius: 4,
            }}
          >
            You
          </span>
        </div>

        <div
          ref={remoteContainerRef}
          style={{
            position: "relative",
            background: "#0b1220",
            borderRadius: 8,
            aspectRatio: "16 / 9",
            overflow: "hidden",
            display: "grid",
            placeItems: "center",
          }}
        >
          {remoteCount === 0 && (
            <span className="text-xs" style={{ color: "rgba(255,255,255,0.65)" }}>
              Waiting for the other participant to join...
            </span>
          )}
          <span
            className="mono"
            style={{
              position: "absolute",
              left: 8,
              bottom: 8,
              fontSize: 11,
              color: "#ffffff",
              background: "rgba(11,18,32,0.7)",
              padding: "2px 6px",
              borderRadius: 4,
            }}
          >
            {remoteCount > 0 ? `${remoteCount} connected` : "Remote"}
          </span>
        </div>
      </div>
    </div>
  );
}
