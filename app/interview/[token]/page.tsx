"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, Code2, Mic, Play } from "lucide-react";
import { CodeEditor } from "@/components/CodeEditor";
import { LiveKitRoomPanel } from "@/components/LiveKitRoomPanel";
import { Logo } from "@/components/Logo";
import { starterCode } from "@/lib/demo-data";
import { runTwoSumTests } from "@/lib/code-runner";
import type { SessionStatus, TestResult } from "@/lib/types";

type InviteMeta = {
  sessionId: string;
  status: SessionStatus;
  candidateName: string;
  roleTitle: string;
  roleLevel: string;
  aiAssistancePolicy: string;
  consentRecorded: boolean;
  recordingConsentAt?: string;
  codeSnapshot?: string;
  testResults?: TestResult[];
};

type VideoState = {
  configured: boolean;
  roomName: string;
  serverUrl?: string | null;
  token?: string | null;
  recordingActive: boolean;
  setupHint?: string;
};

export default function CandidateInterviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [meta, setMeta] = useState<InviteMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [linkError, setLinkError] = useState("");
  const [consent, setConsent] = useState(false);
  const [identity, setIdentity] = useState(false);
  const [aiRule, setAiRule] = useState(false);
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [code, setCode] = useState(starterCode);
  const [tests, setTests] = useState<TestResult[]>([]);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState("");
  const [videoState, setVideoState] = useState<VideoState | null>(null);
  const [togglingRecording, setTogglingRecording] = useState(false);
  const [execModeNote, setExecModeNote] = useState("");
  const [deviceCheck, setDeviceCheck] = useState<{
    camera: "pending" | "ready" | "blocked";
    mic: "pending" | "ready" | "blocked";
    checking: boolean;
    error: string;
  }>({ camera: "pending", mic: "pending", checking: false, error: "" });
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ready = consent && identity && aiRule;
  const isCompleted = meta?.status === "completed";

  const loadVideoState = useCallback(async () => {
    const res = await fetch(`/api/guest/interview/${encodeURIComponent(token)}/video`, {
      method: "POST",
    });
    if (res.ok) {
      const data = (await res.json()) as VideoState;
      setVideoState(data);
    }
  }, [token]);

  useEffect(() => {
    fetch(`/api/guest/interview/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? "This interview link is invalid.");
        return data as InviteMeta;
      })
      .then((data) => {
        setMeta(data);
        if (typeof data.codeSnapshot === "string" && data.codeSnapshot.length > 0) {
          setCode(data.codeSnapshot);
        }
        if (Array.isArray(data.testResults)) {
          setTests(data.testResults);
        }
        if (data.consentRecorded && (data.status === "live" || data.status === "completed")) {
          setConsent(true);
          setIdentity(true);
          setAiRule(true);
          setJoined(true);
          if (data.status !== "completed") {
            void loadVideoState();
          }
        }
      })
      .catch((err: unknown) => {
        setLinkError(err instanceof Error ? err.message : "This interview link is invalid.");
      })
      .finally(() => setLoading(false));
  }, [token, loadVideoState]);

  const persistGuestSession = useCallback(
    async (payload: { codeSnapshot?: string; testResults?: TestResult[] }) => {
      setSaveState("saving");
      setSaveError("");
      try {
        const res = await fetch(`/api/guest/interview/${encodeURIComponent(token)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error ?? "Failed to save progress.");
        }
        setSaveState("saved");
      } catch (err: unknown) {
        setSaveState("error");
        setSaveError(err instanceof Error ? err.message : "Failed to save progress.");
      }
    },
    [token]
  );

  function handleCodeChange(nextCode: string) {
    setCode(nextCode);
    if (isCompleted) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    setSaveState("saving");
    saveTimerRef.current = setTimeout(() => {
      void persistGuestSession({ codeSnapshot: nextCode });
    }, 600);
  }

  async function handleRunTests() {
    if (isCompleted) return;
    setExecModeNote("");
    try {
      const res = await fetch(`/api/guest/interview/${encodeURIComponent(token)}/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, language: "javascript" }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        configured?: boolean;
        tests?: TestResult[];
        stdout?: string;
        stderr?: string;
        timedOut?: boolean;
        setupHint?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Execution failed.");
      }
      if (data.configured && Array.isArray(data.tests)) {
        setTests(data.tests);
        setSaveState("saved");
        if (data.timedOut) setExecModeNote("Sandbox execution timed out.");
        else if (data.stderr) setExecModeNote(data.stderr);
        return;
      }
      setExecModeNote("Demo runner (isolated sandbox not configured)");
    } catch (err: unknown) {
      setExecModeNote(err instanceof Error ? err.message : "Sandbox unavailable; using demo runner.");
    }
    const nextTests = runTwoSumTests(code);
    setTests(nextTests);
    void persistGuestSession({ codeSnapshot: code, testResults: nextTests });
  }

  async function handleJoin() {
    setJoining(true);
    const res = await fetch(`/api/guest/interview/${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        consent,
        identityConfirmed: identity,
        aiRuleAcknowledged: aiRule,
      }),
    });
    setJoining(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setLinkError(data.error ?? "This interview link is no longer valid.");
      return;
    }
    setJoined(true);
    void loadVideoState();
  }

  async function runDeviceCheck() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setDeviceCheck({
        camera: "blocked",
        mic: "blocked",
        checking: false,
        error: "Browser media devices API is unavailable.",
      });
      return;
    }
    setDeviceCheck((prev) => ({ ...prev, checking: true, error: "" }));
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const hasCam = stream.getVideoTracks().length > 0;
      const hasMic = stream.getAudioTracks().length > 0;
      stream.getTracks().forEach((t) => t.stop());
      setDeviceCheck({
        camera: hasCam ? "ready" : "blocked",
        mic: hasMic ? "ready" : "blocked",
        checking: false,
        error: "",
      });
    } catch (err: unknown) {
      setDeviceCheck({
        camera: "blocked",
        mic: "blocked",
        checking: false,
        error: err instanceof Error ? err.message : "Camera or microphone permission was denied.",
      });
    }
  }

  async function toggleRecordingConsent() {
    if (isCompleted) return;
    setTogglingRecording(true);
    const nextAction = videoState?.recordingActive
      ? "withdraw_recording_consent"
      : "grant_recording_consent";
    const res = await fetch(`/api/guest/interview/${encodeURIComponent(token)}/video`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: nextAction }),
    });
    setTogglingRecording(false);
    if (res.ok) {
      const data = (await res.json()) as { recordingActive: boolean };
      setVideoState((prev) =>
        prev ? { ...prev, recordingActive: data.recordingActive } : prev
      );
    }
  }

  return (
    <>
      <header className="public-header">
        <div className="public-header-inner">
          <Logo />
          <span className="demo-pill">Interview invite</span>
        </div>
      </header>

      <main className="public-shell stack">
        {loading ? (
          <section className="card">
            <p className="muted text-sm">Verifying interview link...</p>
          </section>
        ) : linkError || !meta ? (
          <section className="card stack">
            <h1>Interview link unavailable</h1>
            <p className="muted text-sm">{linkError || "This link is invalid or expired."}</p>
          </section>
        ) : (
          <>
            <div className="stack" style={{ gap: 6 }}>
              <div className="eyebrow">Technical interview · {meta.candidateName}</div>
              <h1 style={{ fontSize: "clamp(24px, 4vw, 32px)" }}>
                {meta.roleTitle} {meta.roleLevel ? `(${meta.roleLevel})` : ""}
              </h1>
              <p className="muted">
                No account needed. Review consent, instructions, and device check before starting the
                coding exercise. AI policy for this round:{" "}
                <strong style={{ textTransform: "capitalize" }}>
                  {meta.aiAssistancePolicy.replace("_", " ")}
                </strong>
                .
              </p>
            </div>

            {!joined ? (
              <div className="grid grid-2">
                <section className="card stack">
                  <h2>Before you join</h2>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                    />
                    <span>
                      I consent to interview notes, code evaluation, and AI-assisted report generation
                      for this hiring process.
                    </span>
                  </label>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={identity}
                      onChange={(e) => setIdentity(e.target.checked)}
                    />
                    <span>I confirm I am the invited candidate ({meta.candidateName}).</span>
                  </label>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={aiRule}
                      onChange={(e) => setAiRule(e.target.checked)}
                    />
                    <span>
                      I understand the AI-assistance rule for this round (
                      {meta.aiAssistancePolicy.replace("_", " ")}).
                    </span>
                  </label>
                  <button
                    type="button"
                    className="btn"
                    disabled={!ready || joining}
                    onClick={handleJoin}
                  >
                    {joining ? "Joining..." : "Join interview"}
                  </button>
                </section>

                <section className="card stack">
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <h2>Device check</h2>
                    <button
                      type="button"
                      className="btn secondary sm"
                      disabled={deviceCheck.checking}
                      onClick={() => void runDeviceCheck()}
                    >
                      {deviceCheck.checking ? "Checking..." : "Test camera & mic"}
                    </button>
                  </div>
                  {deviceCheck.error && (
                    <div className="notice text-xs" role="alert">
                      {deviceCheck.error}
                    </div>
                  )}
                  <div className="hairline-row">
                    <span className="row">
                      <Camera size={16} /> Camera
                    </span>
                    <span className={deviceCheck.camera === "ready" ? "badge solid" : "badge gold"}>
                      {deviceCheck.camera === "ready"
                        ? "Ready"
                        : deviceCheck.camera === "blocked"
                          ? "Permission needed"
                          : "Check pending"}
                    </span>
                  </div>
                  <div className="hairline-row">
                    <span className="row">
                      <Mic size={16} /> Microphone
                    </span>
                    <span className={deviceCheck.mic === "ready" ? "badge solid" : "badge gold"}>
                      {deviceCheck.mic === "ready"
                        ? "Ready"
                        : deviceCheck.mic === "blocked"
                          ? "Permission needed"
                          : "Check pending"}
                    </span>
                  </div>
                  <div className="hairline-row">
                    <span className="row">
                      <Code2 size={16} /> Code editor
                    </span>
                    <span className="badge solid">Ready</span>
                  </div>
                </section>
              </div>
            ) : (
              <section className="card stack">
                <div className="row wrap">
                  <div>
                    <h2>Two Sum</h2>
                    <p className="muted">
                      Explain your approach, write the solution, then run the sample tests.
                    </p>
                  </div>
                  <div className="row" style={{ gap: 8 }}>
                    {saveState === "saving" && <span className="badge">Saving...</span>}
                    {saveState === "saved" && <span className="badge">Saved</span>}
                    {isCompleted && <span className="badge">Completed (read-only)</span>}
                    <span className="badge gold">
                      <CheckCircle2 size={14} /> Consent recorded
                    </span>
                  </div>
                </div>

                {saveState === "error" && (
                  <div className="notice" role="alert">
                    {saveError || "Unable to save your latest changes."}
                  </div>
                )}

                {videoState?.configured && videoState.serverUrl && videoState.token && !isCompleted && (
                  <LiveKitRoomPanel
                    serverUrl={videoState.serverUrl}
                    token={videoState.token}
                    roomName={videoState.roomName}
                    recordingActive={videoState.recordingActive}
                    onLeave={() =>
                      setVideoState((prev) => (prev ? { ...prev, token: null } : null))
                    }
                  />
                )}

                <div className="notice row wrap" style={{ gap: 8 }}>
                  <div className="row wrap" style={{ gap: 8 }}>
                    <span className="badge">
                      {!videoState
                        ? "Loading video room..."
                        : videoState.configured
                          ? `Video room: ${videoState.roomName}`
                          : "Video disabled (LiveKit not configured)"}
                    </span>
                    <span className={videoState?.recordingActive ? "badge solid" : "badge"}>
                      {videoState?.recordingActive
                        ? "Recording ON (consent active)"
                        : "Recording OFF (default)"}
                    </span>
                  </div>
                  {!isCompleted && (
                    <button
                      type="button"
                      className="btn secondary sm"
                      disabled={togglingRecording}
                      onClick={() => void toggleRecordingConsent()}
                    >
                      {videoState?.recordingActive
                        ? "Stop recording (withdraw consent)"
                        : "Allow recording & transcription"}
                    </button>
                  )}
                </div>

                <CodeEditor
                  value={code}
                  onChange={handleCodeChange}
                  filename="two-sum.js"
                  language="JavaScript"
                  ariaLabel="Candidate code editor"
                />

                <div className="row wrap" style={{ gap: 8 }}>
                  <button
                    type="button"
                    className="btn"
                    disabled={isCompleted}
                    onClick={() => void handleRunTests()}
                  >
                    <Play size={15} /> Run sample tests
                  </button>
                  {execModeNote && <span className="badge">{execModeNote}</span>}
                </div>

                {tests.map((test) => (
                  <div className="test" key={test.name}>
                    <span>
                      <strong>{test.name}</strong>
                      <br />
                      <span className="muted">{test.detail}</span>
                    </span>
                    <span className={test.passed ? "pass" : "fail"}>
                      {test.passed ? "PASS" : "FAIL"}
                    </span>
                  </div>
                ))}
              </section>
            )}
          </>
        )}
      </main>
    </>
  );
}
