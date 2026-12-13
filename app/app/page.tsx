"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  ClipboardList,
  Clock,
  Eye,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  Play,
  Plus,
  Search,
  Share2,
  Trash2,
  Video,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { LandingPage } from "@/components/LandingPage";
import { Logo } from "@/components/Logo";

const CodeEditor = dynamic(
  () => import("@/components/CodeEditor").then((m) => m.CodeEditor),
  {
    ssr: false,
    loading: () => <div className="skeleton" style={{ height: 260, borderRadius: 10 }} />,
  }
);

const LiveKitRoomPanel = dynamic(
  () => import("@/components/LiveKitRoomPanel").then((m) => m.LiveKitRoomPanel),
  {
    ssr: false,
    loading: () => (
      <div className="card stack" style={{ padding: 14 }}>
        <div className="skeleton" style={{ height: 22, width: 180 }} />
        <div className="skeleton" style={{ height: 180, borderRadius: 8 }} />
      </div>
    ),
  }
);
import { demoState, starterCode } from "@/lib/demo-data";
import { runTwoSumTests } from "@/lib/code-runner";
import { averageRubric, EMPTY_RUBRIC, generateDemoReport } from "@/lib/report";
import { getSupabaseBrowserClient, isDemoMode } from "@/lib/providers/supabase";
import type {
  AuditEvent,
  Candidate,
  Decision,
  DemoState,
  InterviewSession,
  Offer,
  OfferStatus,
  Role,
  Rubric,
  SessionStatus,
  Stage,
  TestResult,
  WorkspaceType,
} from "@/lib/types";

type Section = "Pipeline" | "Interview" | "Reports" | "Offers" | "Workspace";

const sections: { name: Section; icon: typeof LayoutDashboard }[] = [
  { name: "Pipeline", icon: LayoutDashboard },
  { name: "Interview", icon: Video },
  { name: "Reports", icon: ClipboardList },
  { name: "Offers", icon: FileCheck2 },
  { name: "Workspace", icon: Building2 },
];

const stages: Stage[] = ["Applied", "Screening", "Technical", "Report Ready", "Offer", "Rejected"];

const rubricLabels: [keyof Rubric, string][] = [
  ["problem", "Problem understanding"],
  ["approach", "Approach"],
  ["correctness", "Correctness"],
  ["edgeCases", "Edge cases"],
  ["complexity", "Complexity"],
  ["codeQuality", "Code quality"],
  ["communication", "Communication"],
];

function nextStepForStage(stage: Stage): { label: string; nextStage?: Stage; goTo?: Section } {
  if (stage === "Applied") return { label: "Screen", nextStage: "Screening" };
  if (stage === "Screening") return { label: "Invite to round", nextStage: "Technical" };
  if (stage === "Technical") return { label: "Open room", goTo: "Interview" };
  if (stage === "Report Ready") return { label: "Review report", goTo: "Reports" };
  if (stage === "Offer") return { label: "View offer", goTo: "Offers" };
  return { label: "Reopen", nextStage: "Applied" };
}

type LiveWorkspace = {
  id: string;
  name: string;
  type: WorkspaceType;
  role: string;
  clientId: string | null;
};

type LiveMember = {
  userId: string;
  role: string;
  clientId: string | null;
  email: string;
  fullName: string;
};

type LiveInvite = {
  id: string;
  email: string;
  role: string;
  expires_at: string;
  accepted_at: string | null;
};

const emptyLiveState: DemoState = {
  workspace: { id: "", name: "Loading workspace...", type: "company" },
  clients: [],
  roles: [],
  candidates: [],
  reports: [],
  offers: [],
};

export default function Home() {
  const router = useRouter();
  const [section, setSection] = useState<Section>("Pipeline");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [liveMode, setLiveMode] = useState(() => !isDemoMode());
  const [authChecked, setAuthChecked] = useState(() => isDemoMode());
  const [demoEntered, setDemoEntered] = useState(false);
  const [loadingData, setLoadingData] = useState(() => !isDemoMode());
  const [auditLogs, setAuditLogs] = useState<AuditEvent[]>([]);
  const [interviewTab, setInterviewTab] = useState<"context" | "code" | "notes">("code");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [previewOffer, setPreviewOffer] = useState<Offer | null>(null);
  const [confirmDecision, setConfirmDecision] = useState<{ reportId: string; decision: Decision } | null>(null);
  const [liveWorkspaces, setLiveWorkspaces] = useState<LiveWorkspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [members, setMembers] = useState<LiveMember[]>([]);
  const [invites, setInvites] = useState<LiveInvite[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("recruiter");
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState("");
  const [guestLinkInfo, setGuestLinkInfo] = useState<{
    sessionId: string;
    url: string;
    emailStatus?: { ok: boolean; label: string };
  } | null>(null);
  const [shareLinkInfo, setShareLinkInfo] = useState<{ shareId: string; url: string } | null>(null);
  const [state, setState] = useState<DemoState>(() => (isDemoMode() ? demoState : emptyLiveState));
  const [candidateId, setCandidateId] = useState(() =>
    isDemoMode() ? demoState.candidates[0].id : ""
  );
  const [expandedCandidateId, setExpandedCandidateId] = useState<string | null>(null);
  const [pipelineTab, setPipelineTab] = useState<"candidates" | "roles">("candidates");
  const [showAddCandidate, setShowAddCandidate] = useState(false);
  const [showAddOffer, setShowAddOffer] = useState(false);
  const [activeReportId, setActiveReportId] = useState(() =>
    isDemoMode() ? demoState.reports[0]?.id ?? "" : ""
  );
  const [stageFilter, setStageFilter] = useState<Stage | "All">("All");
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [showInlineClient, setShowInlineClient] = useState(false);

  useEffect(() => {
    if (!switcherOpen) return;
    function onDocClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (target && !target.closest(".workspace-switcher")) {
        setSwitcherOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setSwitcherOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [switcherOpen]);
  const [code, setCode] = useState(starterCode);
  const [tests, setTests] = useState<TestResult[]>([]);
  const [notes, setNotes] = useState("");
  const [rubric, setRubric] = useState<Rubric>(EMPTY_RUBRIC);
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sessionSaveState, setSessionSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [sessionSaveError, setSessionSaveError] = useState("");
  const [videoInfo, setVideoInfo] = useState<{
    configured: boolean;
    roomName: string;
    serverUrl?: string | null;
    token?: string | null;
    recordingActive: boolean;
    setupHint?: string;
  } | null>(null);
  const [executionNote, setExecutionNote] = useState("");
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [joiningVideo, setJoiningVideo] = useState(false);
  const [runningTests, setRunningTests] = useState(false);
  const [startingSession, setStartingSession] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [savingCandidate, setSavingCandidate] = useState(false);
  const [resumeTextInput, setResumeTextInput] = useState("");
  const [extractingClaims, setExtractingClaims] = useState(false);
  const [claimsStatus, setClaimsStatus] = useState("");
  const [actionBanner, setActionBanner] = useState("");

  function recordActionClick(action: string) {
    const payload = {
      action,
      liveMode,
      hasWorkspaceId: Boolean(activeWorkspaceId),
      hasCandidateId: Boolean(candidate?.id),
      hasSessionId: Boolean(activeSession?.id),
      hasRoleId: Boolean(role?.id),
      isCompleted: isSessionCompleted,
    };
    if (process.env.NODE_ENV !== "production") {
      const stamp = new Date().toLocaleTimeString();
      setActionBanner(`Clicked: ${action} at ${stamp}`);
      console.info("[ACTION CLICK]", payload);
    }
    if (liveMode) {
      try {
        void fetch("/api/debug/action-click", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          keepalive: true,
        });
      } catch {
        // Non-blocking diagnostic beacon
      }
    }
  }
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSessionPatchRef = useRef<{
    notes?: string;
    rubric?: Rubric;
    codeSnapshot?: string;
    testResults?: TestResult[];
    status?: SessionStatus;
  }>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [newClient, setNewClient] = useState("");
  const [newRole, setNewRole] = useState(() => ({
    title: "",
    jd: "",
    clientId: isDemoMode() ? demoState.clients[0]?.id ?? "" : "",
  }));
  const [newCandidate, setNewCandidate] = useState(() => ({
    name: "",
    email: "",
    roleId: isDemoMode() ? demoState.roles[0].id : "",
    claims: "",
  }));
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [newOffer, setNewOffer] = useState(() => ({
    candidateId: isDemoMode() ? demoState.candidates[0].id : "",
    compensation: "",
    startDate: "",
    expiryDate: "",
  }));

  useEffect(() => {
    if (!isDemoMode()) return;
    const saved =
      window.localStorage.getItem("brieflypicked-demo-state") ??
      window.localStorage.getItem("hirvanta-demo-state");
    if (saved) {
      try {
        setState(JSON.parse(saved) as DemoState);
      } catch {
        /* keep seed */
      }
    }
  }, []);

  useEffect(() => {
    if (!isDemoMode()) return;
    window.localStorage.setItem("brieflypicked-demo-state", JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(t);
  }, [message]);

  useEffect(() => {
    if (isDemoMode()) return;
    setLiveMode(true);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setAuthChecked(true);
      setLoadingData(false);
      return;
    }
    supabase.auth.getUser().then(({ data }) => {
      const email = data.user?.email ?? null;
      setUserEmail(email);
      setAuthChecked(true);
      if (!email) {
        setLoadingData(false);
        return;
      }

      fetch("/api/workspaces")
        .then((res) => (res.ok ? res.json() : null))
        .then((wsData: { workspaces?: LiveWorkspace[] } | null) => {
          if (!wsData?.workspaces) {
            setLoadingData(false);
            return;
          }
          if (wsData.workspaces.length === 0) {
            setLoadingData(false);
            router.push("/onboarding");
            return;
          }
          setLiveWorkspaces(wsData.workspaces);
          let preferredId: string | null = null;
          try {
            preferredId = window.localStorage.getItem("bp_active_workspace_id");
          } catch {
            preferredId = null;
          }
          const restored =
            (preferredId ? wsData.workspaces.find((w) => w.id === preferredId) : null) ??
            wsData.workspaces[0];
          setActiveWorkspaceId(restored.id);
          setState((current) => ({
            ...current,
            workspace: { id: restored.id, name: restored.name, type: restored.type },
          }));
        })
        .catch(() => {
          setLoadingData(false);
        });
    });
  }, [router]);

  const applySessionToRoom = useCallback(
    (session: InterviewSession | undefined, fallbackRubric?: Rubric) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      pendingSessionPatchRef.current = {};
      if (session) {
        setActiveSessionId(session.id);
        setCode(session.codeSnapshot || starterCode);
        setNotes(session.notes);
        setRubric(session.rubric);
        setTests(session.testResults);
      } else {
        setActiveSessionId(null);
        setCode(starterCode);
        setNotes("");
        setRubric(fallbackRubric ?? EMPTY_RUBRIC);
        setTests([]);
      }
      setSessionSaveState("idle");
      setSessionSaveError("");
    },
    []
  );

  useEffect(() => {
    if (!liveMode || !activeWorkspaceId) return;
    setLoadingData(true);
    setError("");

    fetch(`/api/workspaces/${activeWorkspaceId}/data`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? "Failed to load workspace data.");
        return data as DemoState & { sessions?: InterviewSession[]; auditLogs?: AuditEvent[] };
      })
      .then((data) => {
        const nextSessions = data.sessions ?? [];
        const firstCandId = data.candidates?.[0]?.id ?? "";
        const firstRep = data.reports?.find((r) => r.candidateId === firstCandId);
        const firstSession = nextSessions.find((s) => s.candidateId === firstCandId);

        setState({
          workspace: data.workspace,
          clients: data.clients ?? [],
          roles: data.roles ?? [],
          candidates: data.candidates ?? [],
          reports: data.reports ?? [],
          offers: data.offers ?? [],
        });
        setSessions(nextSessions);
        setAuditLogs(data.auditLogs ?? []);
        setCandidateId(firstCandId);
        applySessionToRoom(firstSession, firstRep?.rubric);
        setActiveReportId(data.reports?.[0]?.id ?? "");
        setNewRole((prev) => ({ ...prev, clientId: data.clients?.[0]?.id ?? "" }));
        setNewCandidate((prev) => ({ ...prev, roleId: data.roles?.[0]?.id ?? "" }));
        setNewOffer((prev) => ({ ...prev, candidateId: firstCandId }));
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Failed to load workspace data.");
      })
      .finally(() => setLoadingData(false));

    fetch(`/api/workspaces/${activeWorkspaceId}/members`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { members?: LiveMember[] } | null) => {
        if (data?.members) setMembers(data.members);
      });
    fetch(`/api/workspaces/${activeWorkspaceId}/invites`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { invites?: LiveInvite[] } | null) => {
        if (data?.invites) setInvites(data.invites);
        else setInvites([]);
      });
  }, [liveMode, activeWorkspaceId, applySessionToRoom]);

  const activeLiveWorkspace = liveWorkspaces.find((w) => w.id === activeWorkspaceId) ?? null;

  function switchLiveWorkspace(ws: LiveWorkspace) {
    setActiveWorkspaceId(ws.id);
    try {
      window.localStorage.setItem("bp_active_workspace_id", ws.id);
    } catch {
      // Ignore storage restrictions.
    }
    setState((current) => ({
      ...current,
      workspace: { id: ws.id, name: ws.name, type: ws.type },
    }));
    setSwitcherOpen(false);
    setGeneratedInviteUrl("");
  }

  async function sendTeamInvite() {
    if (!activeWorkspaceId || !inviteEmail.trim()) {
      setError("Enter an email address to invite.");
      return;
    }
    setError("");
    const res = await fetch(`/api/workspaces/${activeWorkspaceId}/invites`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      invite?: LiveInvite;
      inviteUrl?: string;
      emailStatus?: { ok: boolean; mode: string; error?: string };
    };
    if (!res.ok) {
      setError(data.error ?? "Could not create invite.");
      return;
    }
    if (data.invite) setInvites((prev) => [data.invite!, ...prev]);
    if (data.inviteUrl) setGeneratedInviteUrl(`${window.location.origin}${data.inviteUrl}`);
    setInviteEmail("");
    if (data.emailStatus && !data.emailStatus.ok) {
      setError(`Invite created, but email failed: ${data.emailStatus.error ?? "Delivery error"}`);
    } else if (data.emailStatus?.mode === "log-only") {
      setMessage("Invite created (email logged — provider not configured).");
    } else {
      setMessage("Invite created.");
    }
  }

  async function updateMemberRole(targetUserId: string, role: string) {
    if (!activeWorkspaceId) return;
    setError("");
    const res = await fetch(`/api/workspaces/${activeWorkspaceId}/members`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: targetUserId, role }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Could not update role.");
      return;
    }
    setMembers((prev) => prev.map((m) => (m.userId === targetUserId ? { ...m, role } : m)));
    setMessage("Member role updated.");
  }

  async function handleLogout() {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    window.location.assign("/");
  }

  const candidate = state.candidates.find((item) => item.id === candidateId) ?? state.candidates[0];
  const role = state.roles.find((item) => item.id === candidate?.roleId) ?? state.roles[0];
  const activeReport = state.reports.find((r) => r.id === activeReportId) ?? state.reports[0];
  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ??
    (candidate ? sessions.find((s) => s.candidateId === candidate.id) : undefined);
  const isSessionCompleted = activeSession?.status === "completed";

  const filteredCandidates = useMemo(() => {
    if (stageFilter === "All") return state.candidates;
    return state.candidates.filter((item) => item.stage === stageFilter);
  }, [stageFilter, state.candidates]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return [
      ...state.candidates
        .filter((item) => item.name.toLowerCase().includes(q) || item.email.toLowerCase().includes(q))
        .map((item) => ({
          id: `cand-${item.id}`,
          label: item.name,
          detail: `Candidate · ${item.stage}`,
          section: "Pipeline" as Section,
          candidateId: item.id,
        })),
      ...state.roles
        .filter((item) => item.title.toLowerCase().includes(q))
        .map((item) => ({
          id: `role-${item.id}`,
          label: item.title,
          detail: `Role · ${item.level}`,
          section: "Pipeline" as Section,
          candidateId: undefined,
        })),
      ...state.clients
        .filter((item) => item.name.toLowerCase().includes(q))
        .map((item) => ({
          id: `client-${item.id}`,
          label: item.name,
          detail: "Client",
          section: "Workspace" as Section,
          candidateId: undefined,
        })),
    ].slice(0, 6);
  }, [query, state]);

  const rubricAverage = useMemo(() => averageRubric(rubric).toFixed(1), [rubric]);

  useEffect(() => {
    setElapsedSeconds(0);
  }, [candidateId, activeSessionId]);

  useEffect(() => {
    if (section !== "Interview" || activeSession?.status !== "live") return;
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [section, activeSession?.status]);

  function selectCandidate(id: string) {
    setCandidateId(id);
    setGuestLinkInfo(null);
    setCopiedInvite(false);
    setVideoInfo(null);
    setExecutionNote("");
    setActionBanner("");
    setClaimsStatus("");
    setResumeTextInput("");
    const existingReport = state.reports.find((rep) => rep.candidateId === id);
    if (liveMode) {
      const candSession = sessions.find((s) => s.candidateId === id);
      applySessionToRoom(candSession, existingReport?.rubric);
      return;
    }
    setCode(starterCode);
    setNotes("");
    setTests([]);
    setRubric(existingReport ? existingReport.rubric : EMPTY_RUBRIC);
  }

  async function extractClaimsForCandidate() {
    recordActionClick("extract-claims");
    if (!liveMode || !activeWorkspaceId || !candidate) {
      setClaimsStatus("Select a candidate in live mode first.");
      return;
    }
    const text = resumeTextInput.trim();
    if (!text) {
      setClaimsStatus("Paste resume text above to extract claims with Gemini.");
      return;
    }
    setExtractingClaims(true);
    setClaimsStatus("Extracting claims with Gemini...");
    setError("");
    try {
      const res = await fetch(
        `/api/workspaces/${activeWorkspaceId}/candidates/${candidate.id}/claims`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resumeText: text }),
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        candidate?: Candidate;
        extraction?: { isDemoFallback?: boolean; modelName?: string; claims?: string[] };
        error?: string;
      };
      if (!res.ok || !data.candidate) {
        const msg = data.error ?? `Extraction failed (HTTP ${res.status}).`;
        setClaimsStatus(`Failed: ${msg}`);
        setError(msg);
        return;
      }
      setState((current) => ({
        ...current,
        candidates: current.candidates.map((c) =>
          c.id === data.candidate!.id ? data.candidate! : c
        ),
      }));
      setResumeTextInput("");
      const count = data.candidate.resumeClaims.length;
      const modeLabel = data.extraction?.isDemoFallback
        ? "fallback"
        : data.extraction?.modelName ?? "Gemini";
      setClaimsStatus(`Extracted ${count} claim${count === 1 ? "" : "s"} (${modeLabel}).`);
      setMessage(`Extracted ${count} resume claims for ${data.candidate.name}.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Extraction failed.";
      setClaimsStatus(`Failed: ${msg}`);
      setError(msg);
    } finally {
      setExtractingClaims(false);
    }
  }

  const persistInterviewSession = useCallback(
    async (patch: {
      notes?: string;
      rubric?: Rubric;
      codeSnapshot?: string;
      testResults?: TestResult[];
      status?: SessionStatus;
    }) => {
      if (!liveMode || !activeWorkspaceId || !candidate) return;
      setSessionSaveState("saving");
      setSessionSaveError("");
      try {
        let sessionIdToUse = activeSession?.id ?? null;
        if (!sessionIdToUse) {
          const createRes = await fetch(`/api/workspaces/${activeWorkspaceId}/sessions`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              candidateId: candidate.id,
              codeSnapshot: patch.codeSnapshot ?? code,
              notes: patch.notes ?? notes,
              rubric: patch.rubric ?? rubric,
              testResults: patch.testResults ?? tests,
            }),
          });
          const createData = (await createRes.json().catch(() => ({}))) as {
            session?: InterviewSession;
            error?: string;
          };
          if (!createRes.ok || !createData.session) {
            throw new Error(createData.error ?? "Failed to create interview session.");
          }
          sessionIdToUse = createData.session.id;
          setActiveSessionId(createData.session.id);
          setSessions((prev) => [
            createData.session!,
            ...prev.filter((s) => s.id !== createData.session!.id),
          ]);
          if (!patch.status) {
            pendingSessionPatchRef.current = {};
            setSessionSaveState("saved");
            return;
          }
        }

        const res = await fetch(`/api/workspaces/${activeWorkspaceId}/sessions`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: sessionIdToUse, ...patch }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          session?: InterviewSession;
          error?: string;
        };
        if (!res.ok || !data.session) {
          throw new Error(data.error ?? "Failed to save interview session.");
        }
        pendingSessionPatchRef.current = {};
        setActiveSessionId(data.session.id);
        setSessions((prev) => [data.session!, ...prev.filter((s) => s.id !== data.session!.id)]);
        setSessionSaveState("saved");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to save interview session.";
        setSessionSaveState("error");
        setSessionSaveError(msg);
      }
    },
    [activeSession?.id, activeWorkspaceId, candidate, code, liveMode, notes, rubric, tests]
  );

  function scheduleSessionAutosave(patch: {
    notes?: string;
    rubric?: Rubric;
    codeSnapshot?: string;
    testResults?: TestResult[];
  }) {
    if (!liveMode || isSessionCompleted) return;
    pendingSessionPatchRef.current = { ...pendingSessionPatchRef.current, ...patch };
    setSessionSaveState("saving");
    setSessionSaveError("");
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      const payload = pendingSessionPatchRef.current;
      void persistInterviewSession(payload);
    }, 600);
  }

  async function startNewSessionForCandidate() {
    recordActionClick("new-session");
    if (!liveMode) {
      setError("New session is available in live mode only.");
      return;
    }
    if (!activeWorkspaceId || !candidate) {
      setError(`Cannot start session: workspace=${Boolean(activeWorkspaceId)}, candidate=${Boolean(candidate)}.`);
      return;
    }
    setError("");
    setStartingSession(true);
    try {
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId: candidate.id, forceNew: true }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        session?: InterviewSession;
        error?: string;
      };
      if (!res.ok || !data.session) {
        setError(data.error ?? "Failed to start new interview session.");
        return;
      }
      setSessions((prev) => [data.session!, ...prev]);
      applySessionToRoom(data.session);
      setVideoInfo(null);
      setMessage("New interview session started.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to start new interview session.");
    } finally {
      setStartingSession(false);
    }
  }

  async function requestInterviewerVideoJoin() {
    recordActionClick("video-room");
    if (!liveMode) {
      setError("Video room is available in live mode only.");
      return;
    }
    if (!activeWorkspaceId || !candidate) {
      setError(`Cannot open video room: workspace=${Boolean(activeWorkspaceId)}, candidate=${Boolean(candidate)}.`);
      return;
    }
    setError("");
    setJoiningVideo(true);
    try {
      let targetSessionId = activeSession?.id;
      if (!targetSessionId) {
        const sRes = await fetch(`/api/workspaces/${activeWorkspaceId}/sessions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ candidateId: candidate.id }),
        });
        const sData = (await sRes.json().catch(() => ({}))) as {
          session?: InterviewSession;
          error?: string;
        };
        if (!sRes.ok || !sData.session) {
          setError(sData.error ?? "Could not initialize interview session for video.");
          return;
        }
        setSessions((prev) => [sData.session!, ...prev.filter((s) => s.id !== sData.session!.id)]);
        setActiveSessionId(sData.session.id);
        targetSessionId = sData.session.id;
      }
      const res = await fetch(
        `/api/workspaces/${activeWorkspaceId}/sessions/${targetSessionId}/video`,
        { method: "POST" }
      );
      const data = (await res.json().catch(() => ({}))) as {
        configured?: boolean;
        roomName?: string;
        serverUrl?: string | null;
        token?: string | null;
        recordingActive?: boolean;
        setupHint?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Unable to initialize video room.");
        return;
      }
      setVideoInfo({
        configured: Boolean(data.configured),
        roomName: data.roomName ?? `bp-session-${targetSessionId}`,
        serverUrl: data.serverUrl ?? null,
        token: data.token ?? null,
        recordingActive: Boolean(data.recordingActive),
        setupHint: data.setupHint,
      });
      setMessage(
        data.configured
          ? `LiveKit room ${data.roomName ?? `bp-session-${targetSessionId}`} is ready.`
          : "Video room requires LiveKit configuration."
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unable to initialize video room.");
    } finally {
      setJoiningVideo(false);
    }
  }

  async function runInterviewCodeTests() {
    recordActionClick("run-tests");
    if (liveMode && isSessionCompleted) {
      setError("This session is completed and immutable. Click 'New session' to run tests again.");
      return;
    }
    setError("");
    setExecutionNote("");
    setRunningTests(true);
    try {
      if (liveMode && activeWorkspaceId && activeSession?.id) {
        const res = await fetch(
          `/api/workspaces/${activeWorkspaceId}/sessions/${activeSession.id}/execute`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ code, language: "javascript" }),
          }
        );
        const data = (await res.json().catch(() => ({}))) as {
          configured?: boolean;
          provider?: string;
          tests?: TestResult[];
          stderr?: string;
          timedOut?: boolean;
          error?: string;
        };
        if (!res.ok) {
          setError(data.error ?? "Sandbox execution failed.");
          return;
        }
        if (data.configured && Array.isArray(data.tests)) {
          setTests(data.tests);
          setSessionSaveState("saved");
          const passed = data.tests.filter((t) => t.passed).length;
          if (data.timedOut) {
            setExecutionNote(`Timed out · ${passed}/${data.tests.length} passed`);
          } else if (data.stderr) {
            setExecutionNote(`Error: ${data.stderr.slice(0, 120)}`);
          } else {
            setExecutionNote(`${data.provider ?? "Sandbox"} · ${passed}/${data.tests.length} passed`);
          }
          setMessage(`Tests finished: ${passed}/${data.tests.length} passed.`);
          return;
        }
        setExecutionNote("Sandbox not configured");
      }
      const nextTests = runTwoSumTests(code);
      const passed = nextTests.filter((t) => t.passed).length;
      setTests(nextTests);
      setExecutionNote(`Local check · ${passed}/${nextTests.length} passed`);
      if (liveMode && !isSessionCompleted) {
        void persistInterviewSession({ codeSnapshot: code, testResults: nextTests });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Code execution failed.");
    } finally {
      setRunningTests(false);
    }
  }

  async function updateCandidate(id: string, patch: Partial<Candidate>) {
    if (liveMode && activeWorkspaceId) {
      setError("");
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/candidates`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const data = (await res.json().catch(() => ({}))) as { candidate?: Candidate; error?: string };
      if (!res.ok || !data.candidate) {
        setError(data.error ?? "Failed to update candidate.");
        return;
      }
      setState((current) => ({
        ...current,
        candidates: current.candidates.map((item) => (item.id === id ? data.candidate! : item)),
      }));
      return;
    }

    setState((current) => ({
      ...current,
      candidates: current.candidates.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }

  function setWorkspaceType(type: WorkspaceType) {
    setState((current) => ({ ...current, workspace: { ...current.workspace, type } }));
    setSwitcherOpen(false);
    setMessage(type === "agency" ? "Agency workspace enabled." : "Company workspace enabled.");
  }

  async function addClient() {
    if (!newClient.trim()) {
      setError("Enter a client name before adding.");
      return;
    }
    setError("");
    if (liveMode && activeWorkspaceId) {
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/clients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newClient.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { client?: DemoState["clients"][number]; error?: string };
      if (!res.ok || !data.client) {
        setError(data.error ?? "Failed to add client.");
        return;
      }
      setState((current) => ({ ...current, clients: [...current.clients, data.client!] }));
      setNewClient("");
      setMessage("Client added.");
      return;
    }

    const client = {
      id: `client-${Date.now()}`,
      workspaceId: state.workspace.id,
      name: newClient.trim(),
      contactEmail: "",
    };
    setState((current) => ({ ...current, clients: [...current.clients, client] }));
    setNewClient("");
    setMessage("Client added.");
  }

  async function addRole() {
    if (!newRole.title.trim() || !newRole.jd.trim()) {
      setError("Provide both a role title and job description.");
      return;
    }
    setError("");
    if (liveMode && activeWorkspaceId) {
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/roles`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newRole.title.trim(),
          jd: newRole.jd.trim(),
          clientId: state.workspace.type === "agency" ? newRole.clientId || undefined : undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { role?: Role; error?: string };
      if (!res.ok || !data.role) {
        setError(data.error ?? "Failed to create role.");
        return;
      }
      setState((current) => ({ ...current, roles: [...current.roles, data.role!] }));
      setNewCandidate((prev) => ({ ...prev, roleId: prev.roleId || data.role!.id }));
      setNewRole({ title: "", jd: "", clientId: state.clients[0]?.id ?? "" });
      setMessage("Role created.");
      return;
    }

    const roleToAdd: Role = {
      id: `role-${Date.now()}`,
      workspaceId: state.workspace.id,
      clientId: state.workspace.type === "agency" ? newRole.clientId : undefined,
      title: newRole.title.trim(),
      level: "Mid-level",
      jd: newRole.jd.trim(),
      skills: ["JavaScript", "Problem solving"],
    };
    setState((current) => ({ ...current, roles: [...current.roles, roleToAdd] }));
    setNewRole({ title: "", jd: "", clientId: state.clients[0]?.id ?? "" });
    setMessage("Role created.");
  }

  async function addCandidate() {
    if (savingCandidate) return;
    const targetRoleId = newCandidate.roleId || state.roles[0]?.id;
    if (!newCandidate.name.trim() || !newCandidate.email.trim() || !targetRoleId) {
      setError("Provide candidate name, email, and role (create a role first if none exist).");
      return;
    }
    setError("");
    const claims = newCandidate.claims
      .split(",")
      .map((claim) => claim.trim())
      .filter(Boolean);

    if (liveMode && activeWorkspaceId) {
      setSavingCandidate(true);
      try {
        const res = await fetch(`/api/workspaces/${activeWorkspaceId}/candidates`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: newCandidate.name.trim(),
            email: newCandidate.email.trim(),
            roleId: targetRoleId,
            resumeClaims: claims,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as { candidate?: Candidate; error?: string };
        if (!res.ok || !data.candidate) {
          setError(data.error ?? "Failed to add candidate.");
          return;
        }
        let savedCandidate = data.candidate;
        if (resumeFile) {
          const formData = new FormData();
          formData.append("file", resumeFile);
          const upRes = await fetch(
            `/api/workspaces/${activeWorkspaceId}/candidates/${savedCandidate.id}/resume`,
            { method: "POST", body: formData }
          );
          const upData = (await upRes.json().catch(() => ({}))) as {
            resumePath?: string;
            error?: string;
          };
          if (!upRes.ok) {
            setError(upData.error ?? "Candidate created, but resume upload failed.");
          } else if (upData.resumePath) {
            savedCandidate = { ...savedCandidate, resumePath: upData.resumePath };
          }
        }

        setState((current) => ({ ...current, candidates: [...current.candidates, savedCandidate] }));
        setCandidateId(savedCandidate.id);
        setNewOffer((prev) => ({ ...prev, candidateId: prev.candidateId || savedCandidate.id }));
        setNewCandidate({ name: "", email: "", roleId: state.roles[0]?.id ?? "", claims: "" });
        setResumeFile(null);
        setShowAddCandidate(false);
        setMessage("Candidate added.");
        return;
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to add candidate.");
        return;
      } finally {
        setSavingCandidate(false);
      }
    }

    const candidateToAdd: Candidate = {
      id: `cand-${Date.now()}`,
      workspaceId: state.workspace.id,
      roleId: targetRoleId,
      name: newCandidate.name.trim(),
      email: newCandidate.email.trim(),
      stage: "Applied",
      consent: false,
      resumeClaims: claims,
    };
    setState((current) => ({ ...current, candidates: [...current.candidates, candidateToAdd] }));
    setCandidateId(candidateToAdd.id);
    setNewCandidate({ name: "", email: "", roleId: state.roles[0]?.id ?? "", claims: "" });
    setShowAddCandidate(false);
    setMessage("Candidate added.");
  }

  async function uploadCandidateResume(targetCandidateId: string, file: File) {
    if (!activeWorkspaceId) return;
    setError("");
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(
      `/api/workspaces/${activeWorkspaceId}/candidates/${targetCandidateId}/resume`,
      { method: "POST", body: formData }
    );
    const data = (await res.json().catch(() => ({}))) as {
      resumePath?: string;
      error?: string;
    };
    if (!res.ok || !data.resumePath) {
      setError(data.error ?? "Resume upload failed.");
      return;
    }
    setState((current) => ({
      ...current,
      candidates: current.candidates.map((item) =>
        item.id === targetCandidateId ? { ...item, resumePath: data.resumePath } : item
      ),
    }));
    setMessage("Resume uploaded.");
  }

  async function createGuestInterviewLink() {
    recordActionClick("candidate-invite");
    if (!activeWorkspaceId || !candidate) {
      setError(`Cannot create invite: workspace=${Boolean(activeWorkspaceId)}, candidate=${Boolean(candidate)}.`);
      return;
    }
    setError("");
    setCreatingInvite(true);
    setCopiedInvite(false);
    try {
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/interview-links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateId: candidate.id }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        link?: { id: string };
        inviteUrl?: string;
        emailStatus?: { ok: boolean; mode: string; error?: string };
        error?: string;
      };
      if (!res.ok || !data.link || !data.inviteUrl) {
        setError(data.error ?? "Failed to create candidate invite link.");
        return;
      }
      const emailStatus =
        data.emailStatus && !data.emailStatus.ok
          ? { ok: false, label: `Email failed: ${data.emailStatus.error ?? "Delivery error"}` }
          : data.emailStatus?.mode === "log-only"
            ? { ok: false, label: "Email logged (provider not configured)" }
            : { ok: true, label: `Invite email sent to ${candidate.email}` };
      setGuestLinkInfo({
        sessionId: data.link.id,
        url: `${window.location.origin}${data.inviteUrl}`,
        emailStatus,
      });
      if (data.emailStatus && !data.emailStatus.ok) {
        const hint = data.emailStatus.error?.includes("verify a domain")
          ? " Verify your domain in Resend and update EMAIL_FROM to send to external recipients."
          : "";
        setError(
          `Invite link created below, but email delivery failed: ${data.emailStatus.error ?? "Delivery error"}.${hint}`
        );
      } else if (data.emailStatus?.mode === "log-only") {
        setMessage("Candidate invite link created (email logged — provider not configured).");
      } else {
        setMessage("Candidate invite link created and sent.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create candidate invite link.");
    } finally {
      setCreatingInvite(false);
    }
  }

  async function revokeGuestInterviewLink() {
    if (!activeWorkspaceId || !guestLinkInfo) return;
    setError("");
    const res = await fetch(`/api/workspaces/${activeWorkspaceId}/interview-links`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: guestLinkInfo.sessionId }),
    });
    if (!res.ok) {
      setError("Failed to revoke interview link.");
      return;
    }
    setGuestLinkInfo(null);
    setMessage("Candidate invite link revoked.");
  }

  async function createReportShareLink(reportId: string) {
    if (!activeWorkspaceId) return;
    setError("");
    const res = await fetch(`/api/workspaces/${activeWorkspaceId}/report-shares`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      share?: { id: string };
      shareUrl?: string;
      emailStatus?: { ok: boolean; mode: string; error?: string } | null;
      error?: string;
    };
    if (!res.ok || !data.share || !data.shareUrl) {
      setError(data.error ?? "Failed to create share link.");
      return;
    }
    setShareLinkInfo({ shareId: data.share.id, url: `${window.location.origin}${data.shareUrl}` });
    if (data.emailStatus && !data.emailStatus.ok) {
      setError(`Share link created, but email failed: ${data.emailStatus.error ?? "Delivery error"}`);
    } else {
      setMessage("Shareable report link created.");
    }
  }

  async function revokeReportShareLink() {
    if (!activeWorkspaceId || !shareLinkInfo) return;
    setError("");
    const res = await fetch(`/api/workspaces/${activeWorkspaceId}/report-shares`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shareId: shareLinkInfo.shareId }),
    });
    if (!res.ok) {
      setError("Failed to revoke share link.");
      return;
    }
    setShareLinkInfo(null);
    setMessage("Report share link revoked.");
  }

  async function viewCandidateResume(targetCandidateId: string) {
    if (!activeWorkspaceId) return;
    setError("");
    const res = await fetch(
      `/api/workspaces/${activeWorkspaceId}/candidates/${targetCandidateId}/resume`
    );
    const data = (await res.json().catch(() => ({}))) as { signedUrl?: string; error?: string };
    if (!res.ok || !data.signedUrl) {
      setError(data.error ?? "Unable to open resume.");
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function createReport() {
    recordActionClick("generate-report");
    if (!candidate || !role) {
      setError(`Cannot generate report: candidate=${Boolean(candidate)}, role=${Boolean(role)}.`);
      return;
    }
    if (liveMode && activeWorkspaceId) {
      setError("");
      setGeneratingReport(true);
      try {
        const res = await fetch(`/api/workspaces/${activeWorkspaceId}/reports`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            candidateId: candidate.id,
            sessionId: activeSession?.id,
            rubric,
            tests,
            notes,
            code,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          report?: DemoState["reports"][number];
          error?: string;
        };
        if (!res.ok || !data.report) {
          setError(data.error ?? `Report generation failed (HTTP ${res.status}).`);
          return;
        }
        if (activeSession?.id) {
          setSessions((prev) =>
            prev.map((s) =>
              s.id === activeSession.id
                ? { ...s, status: "completed", codeSnapshot: code, notes, rubric, testResults: tests }
                : s
            )
          );
        }
        setState((current) => ({
          ...current,
          reports: [data.report!, ...current.reports],
        }));
        setActiveReportId(data.report.id);
        setSection("Reports");
        setMessage("Evidence report generated. Human decision is required.");
        return;
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to generate report.");
        return;
      } finally {
        setGeneratingReport(false);
      }
    }

    const report = generateDemoReport({
      workspaceId: state.workspace.id,
      candidate,
      role,
      rubric,
      tests,
      notes,
    });
    setState((current) => ({
      ...current,
      reports: [report, ...current.reports],
    }));
    setActiveReportId(report.id);
    setSection("Reports");
    setMessage("Demo report generated. Human decision is required.");
  }

  async function decide(reportId: string, decision: Decision) {
    const targetReport = state.reports.find((r) => r.id === reportId);
    if (liveMode && activeWorkspaceId) {
      setError("");
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/reports`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: reportId, decision }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        report?: DemoState["reports"][number];
        updatedStage?: Stage | null;
        error?: string;
      };
      if (!res.ok || !data.report) {
        setError(data.error ?? "Failed to save decision.");
        return;
      }
      setState((current) => ({
        ...current,
        reports: current.reports.map((report) => (report.id === reportId ? data.report! : report)),
        candidates: data.updatedStage
          ? current.candidates.map((c) =>
              c.id === data.report!.candidateId ? { ...c, stage: data.updatedStage! } : c
            )
          : current.candidates,
      }));
      setConfirmDecision(null);
      setMessage(`Decision recorded: ${decision}.`);
      return;
    }

    const demoStage: Stage | null =
      decision === "Advance"
        ? "Offer"
        : decision === "Reject"
          ? "Rejected"
          : decision === "Hold"
            ? "Report Ready"
            : null;
    setState((current) => ({
      ...current,
      reports: current.reports.map((report) => (report.id === reportId ? { ...report, decision } : report)),
      candidates:
        demoStage && targetReport
          ? current.candidates.map((c) =>
              c.id === targetReport.candidateId ? { ...c, stage: demoStage } : c
            )
          : current.candidates,
    }));
    setConfirmDecision(null);
    setMessage(`Decision recorded: ${decision}.`);
  }

  async function deleteCandidate(targetId: string) {
    if (!window.confirm("Remove this candidate and their associated records?")) return;
    if (liveMode && activeWorkspaceId) {
      setError("");
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/candidates?id=${encodeURIComponent(targetId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Failed to delete candidate.");
        return;
      }
    }
    setState((current) => ({
      ...current,
      candidates: current.candidates.filter((c) => c.id !== targetId),
    }));
    if (candidateId === targetId) setCandidateId("");
    setMessage("Candidate removed.");
  }

  async function deleteRole(targetId: string) {
    if (!window.confirm("Remove this role? Candidates under this role may also be removed.")) return;
    if (liveMode && activeWorkspaceId) {
      setError("");
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/roles?id=${encodeURIComponent(targetId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Failed to delete role.");
        return;
      }
    }
    setState((current) => ({
      ...current,
      roles: current.roles.filter((r) => r.id !== targetId),
    }));
    setMessage("Role removed.");
  }

  async function deleteClient(targetId: string) {
    if (!window.confirm("Remove this client?")) return;
    if (liveMode && activeWorkspaceId) {
      setError("");
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/clients?id=${encodeURIComponent(targetId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Failed to delete client.");
        return;
      }
    }
    setState((current) => ({
      ...current,
      clients: current.clients.filter((c) => c.id !== targetId),
    }));
    setMessage("Client removed.");
  }

  async function deleteOffer(targetId: string) {
    if (!window.confirm("Delete this offer draft?")) return;
    if (liveMode && activeWorkspaceId) {
      setError("");
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/offers?id=${encodeURIComponent(targetId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error ?? "Failed to delete offer.");
        return;
      }
    }
    setState((current) => ({
      ...current,
      offers: current.offers.filter((o) => o.id !== targetId),
    }));
    if (previewOffer?.id === targetId) setPreviewOffer(null);
    setMessage("Offer removed.");
  }

  async function addOffer() {
    const targetCandidateId = newOffer.candidateId || state.candidates[0]?.id;
    const offerCandidate = state.candidates.find((item) => item.id === targetCandidateId);
    if (!offerCandidate) {
      setError("Add a candidate before creating an offer.");
      return;
    }
    setError("");
    if (liveMode && activeWorkspaceId) {
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/offers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId: offerCandidate.id,
          compensation: newOffer.compensation || "To be confirmed",
          title: "Offer letter",
          startDate: newOffer.startDate || undefined,
          expiryDate: newOffer.expiryDate || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        offer?: DemoState["offers"][number];
        error?: string;
      };
      if (!res.ok || !data.offer) {
        setError(data.error ?? "Failed to create offer.");
        return;
      }
      setState((current) => ({ ...current, offers: [data.offer!, ...current.offers] }));
      setNewOffer({ candidateId: state.candidates[0]?.id ?? "", compensation: "", startDate: "", expiryDate: "" });
      setShowAddOffer(false);
      setMessage("Offer draft created.");
      return;
    }

    setState((current) => ({
      ...current,
      offers: [
        {
          id: `offer-${Date.now()}`,
          workspaceId: state.workspace.id,
          candidateId: offerCandidate.id,
          roleId: offerCandidate.roleId,
          title: "Offer letter",
          compensation: newOffer.compensation || "To be confirmed",
          startDate: newOffer.startDate || undefined,
          expiryDate: newOffer.expiryDate || undefined,
          status: "Draft",
        },
        ...current.offers,
      ],
    }));
    setNewOffer({ candidateId: state.candidates[0]?.id ?? "", compensation: "", startDate: "", expiryDate: "" });
    setShowAddOffer(false);
    setMessage("Offer draft created.");
  }

  async function updateOfferStatus(offerId: string, status: OfferStatus) {
    if (liveMode && activeWorkspaceId) {
      setError("");
      const res = await fetch(`/api/workspaces/${activeWorkspaceId}/offers`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: offerId, status }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        offer?: DemoState["offers"][number];
        emailStatus?: { ok: boolean; mode: string; error?: string } | null;
        error?: string;
      };
      if (!res.ok || !data.offer) {
        setError(data.error ?? "Failed to update offer status.");
        return;
      }
      if (status === "Sent" && data.emailStatus && !data.emailStatus.ok) {
        setState((current) => ({
          ...current,
          offers: current.offers.map((item) =>
            item.id === offerId ? { ...data.offer!, status: "Draft" } : item
          ),
        }));
        setError(
          `Email failed — retry. Status kept as Draft: ${data.emailStatus.error ?? "Delivery error"}`
        );
      } else {
        setState((current) => ({
          ...current,
          offers: current.offers.map((item) => (item.id === offerId ? data.offer! : item)),
        }));
        if (data.emailStatus?.mode === "log-only") {
          setMessage("Offer saved (email logged — provider not configured).");
        } else if (data.emailStatus?.ok) {
          setMessage("Offer email sent.");
        }
      }
      return;
    }

    setState((current) => ({
      ...current,
      offers: current.offers.map((item) => (item.id === offerId ? { ...item, status } : item)),
    }));
  }

  function renderHeaderAction() {
    if (section === "Pipeline") {
      return (
        <button
          type="button"
          className="btn"
          onClick={() => {
            setPipelineTab("candidates");
            setShowAddCandidate((open) => !open);
          }}
        >
          <Plus size={16} />
          <span>Add candidate</span>
        </button>
      );
    }
    if (section === "Interview") {
      if (!candidate || !role) return null;
      return (
        <button
          type="button"
          data-testid="generate-report"
          className="btn"
          disabled={generatingReport}
          onClick={() => void createReport()}
        >
          <ClipboardList size={16} />
          <span>{generatingReport ? "Generating..." : "Generate report"}</span>
        </button>
      );
    }
    if (section === "Reports") {
      return (
        <button type="button" className="btn" onClick={() => setSection("Interview")}>
          <Video size={16} />
          <span>New interview</span>
        </button>
      );
    }
    if (section === "Offers") {
      return (
        <button type="button" className="btn" onClick={() => setShowAddOffer((open) => !open)}>
          <Plus size={16} />
          <span>New offer</span>
        </button>
      );
    }
    if (liveMode) {
      return (
        <Link className="btn secondary" href="/onboarding">
          <Plus size={16} />
          <span>New workspace</span>
        </Link>
      );
    }
    return null;
  }

  if (liveMode && !authChecked) {
    return (
      <div className="app-shell" aria-busy="true" aria-label="Loading workspace">
        <aside className="sidebar" aria-hidden="true">
          <Logo />
          <div className="skeleton" style={{ width: "100%", height: 52, borderRadius: 10 }} />
          <div className="stack" style={{ gap: 8, marginTop: 8 }}>
            <div className="skeleton" style={{ width: "100%", height: 38, borderRadius: 8 }} />
            <div className="skeleton" style={{ width: "100%", height: 38, borderRadius: 8 }} />
            <div className="skeleton" style={{ width: "100%", height: 38, borderRadius: 8 }} />
            <div className="skeleton" style={{ width: "100%", height: 38, borderRadius: 8 }} />
            <div className="skeleton" style={{ width: "100%", height: 38, borderRadius: 8 }} />
          </div>
        </aside>
        <div className="main-area">
          <div className="content-header">
            <div className="skeleton" style={{ width: 120, height: 26 }} />
            <div className="skeleton" style={{ width: 128, height: 38, borderRadius: 10 }} />
          </div>
          <main className="content-body">
            <div className="metrics-strip">
              <div className="skeleton" style={{ height: 74, borderRadius: 14 }} />
              <div className="skeleton" style={{ height: 74, borderRadius: 14 }} />
              <div className="skeleton" style={{ height: 74, borderRadius: 14 }} />
              <div className="skeleton" style={{ height: 74, borderRadius: 14 }} />
            </div>
            <div className="card stack" style={{ gap: 12 }}>
              <div className="skeleton" style={{ width: "100%", height: 48, borderRadius: 10 }} />
              <div className="skeleton" style={{ width: "100%", height: 48, borderRadius: 10 }} />
              <div className="skeleton" style={{ width: "100%", height: 48, borderRadius: 10 }} />
            </div>
          </main>
        </div>
      </div>
    );
  }

  if ((liveMode && authChecked && !userEmail) || (!liveMode && !demoEntered)) {
    return (
      <LandingPage
        demoAvailable={!liveMode}
        onEnterDemo={() => setDemoEntered(true)}
      />
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Workspace navigation">
        <div className="sidebar-brand">
          <Logo />
        </div>

        <div className="workspace-switcher">
          <button
            type="button"
            className="workspace-trigger"
            onClick={() => setSwitcherOpen((open) => !open)}
            aria-expanded={switcherOpen}
            aria-label="Switch workspace type"
          >
            <span className="workspace-meta">
              <span className="workspace-name">{state.workspace.name}</span>
              <span className="workspace-type">
                {state.workspace.type === "agency" ? "Agency" : "Company"}
              </span>
            </span>
            <ChevronsUpDown size={15} className="workspace-chevron" aria-hidden="true" />
          </button>

          {switcherOpen && (
            <div className="workspace-menu" role="menu">
              {liveMode && liveWorkspaces.length > 0 ? (
                <>
                  {liveWorkspaces.map((ws) => (
                    <button
                      key={ws.id}
                      type="button"
                      className={`workspace-option ${activeWorkspaceId === ws.id ? "active" : ""}`}
                      onClick={() => switchLiveWorkspace(ws)}
                      role="menuitem"
                    >
                      <span>
                        {ws.name}
                        <small>
                          {ws.type === "agency" ? "Agency" : "Company"} · {ws.role}
                        </small>
                      </span>
                      {activeWorkspaceId === ws.id && <Check size={15} />}
                    </button>
                  ))}
                  <div className="divider" />
                  <Link className="workspace-option" href="/onboarding" role="menuitem">
                    <span>+ New workspace</span>
                  </Link>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className={`workspace-option ${state.workspace.type === "agency" ? "active" : ""}`}
                    onClick={() => setWorkspaceType("agency")}
                    role="menuitem"
                  >
                    <span>
                      Hiring agency
                      <small>Includes client layer</small>
                    </span>
                    {state.workspace.type === "agency" && <Check size={15} />}
                  </button>
                  <button
                    type="button"
                    className={`workspace-option ${state.workspace.type === "company" ? "active" : ""}`}
                    onClick={() => setWorkspaceType("company")}
                    role="menuitem"
                  >
                    <span>
                      Startup / company
                      <small>Direct hiring</small>
                    </span>
                    {state.workspace.type === "company" && <Check size={15} />}
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <nav className="sidebar-nav" aria-label="Primary">
          {sections.map(({ name, icon: Icon }) => (
            <button
              key={name}
              type="button"
              className={`sidebar-item ${section === name ? "active" : ""}`}
              onClick={() => setSection(name)}
              aria-current={section === name ? "page" : undefined}
              title={name}
            >
              <span className="sidebar-item-left">
                <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                <span className="sidebar-label">{name}</span>
              </span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer stack" style={{ gap: 8 }}>
          {!liveMode && (
            <Link className="sidebar-guest-link" href="/interview/demo-interview">
              <span className="sidebar-guest-text">Sample candidate link</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          )}
          {userEmail && (
            <button
              type="button"
              className="sidebar-guest-link"
              onClick={handleLogout}
              title={`Sign out (${userEmail})`}
            >
              <span className="sidebar-guest-text" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                Log out
              </span>
              <LogOut size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="content-header">
          <div className="header-title-group">
            <span className="mobile-brand-mark">
              <Logo compact />
            </span>
            <div className="header-title-text">
              <h1 className="header-title">{section}</h1>
              <p className="header-subtitle">
                {section === "Pipeline" && "Track candidates from application to offer."}
                {section === "Interview" && "Run technical rounds with live code and structured notes."}
                {section === "Reports" && "Review evidence-based evaluations and record hiring decisions."}
                {section === "Offers" && "Draft, send, and track candidate offers."}
                {section === "Workspace" && "Manage workspace mode, clients, team roles, and integrations."}
              </p>
            </div>
          </div>

          <div className="header-actions">
            {section === "Pipeline" && (
              <div className="search-box">
                <Search size={15} aria-hidden="true" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setQuery("");
                  }}
                  placeholder="Search candidates or roles"
                  aria-label="Search candidates, roles and clients"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setQuery("")}
                    style={{
                      border: 0,
                      background: "transparent",
                      color: "var(--muted)",
                      padding: "4px 6px",
                      fontSize: 16,
                      lineHeight: 1,
                    }}
                  >
                    ×
                  </button>
                )}
                {query.trim() && (
                  <div className="search-results">
                    {searchResults.length === 0 && <div className="search-empty">No matches</div>}
                    {searchResults.map((result) => (
                      <button
                        key={result.id}
                        type="button"
                        className="search-result"
                        onClick={() => {
                          if (result.candidateId) setCandidateId(result.candidateId);
                          setSection(result.section);
                          setQuery("");
                        }}
                      >
                        <strong>{result.label}</strong>
                        <span>{result.detail}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            {renderHeaderAction()}
          </div>
        </header>

        <main className={section === "Interview" ? "content-body wide" : "content-body"}>
          {loadingData && (
            <div className="notice" role="status">
              Loading workspace...
            </div>
          )}

          {error && (
            <div className="notice row" role="alert">
              <span>{error}</span>
              <button type="button" className="btn ghost sm" onClick={() => setError("")}>
                Dismiss
              </button>
            </div>
          )}

          {message && (
            <div className="notice row" role="status">
              <span>{message}</span>
              <button type="button" className="btn ghost sm" onClick={() => setMessage("")}>
                Dismiss
              </button>
            </div>
          )}

          {section === "Pipeline" && (
            <div key="Pipeline" className="section-animate stack">
              <div className="metrics-strip" aria-label="Pipeline summary">
                <div className="metric-tile">
                  <div className="metric-tile-meta">
                    <span className="muted text-xs">Candidates</span>
                    <span className="metric-value">{state.candidates.length}</span>
                  </div>
                  <span className="metric-tile-icon" aria-hidden="true">
                    <LayoutDashboard size={16} />
                  </span>
                </div>
                <div className="metric-tile">
                  <div className="metric-tile-meta">
                    <span className="muted text-xs">Technical rounds</span>
                    <span className="metric-value">
                      {
                        state.candidates.filter(
                          (c) =>
                            c.stage === "Technical" ||
                            c.stage === "Report Ready" ||
                            c.stage === "Offer" ||
                            state.reports.some((r) => r.candidateId === c.id) ||
                            sessions.some((s) => s.candidateId === c.id && s.status === "completed")
                        ).length
                      }
                    </span>
                  </div>
                  <span className="metric-tile-icon" aria-hidden="true">
                    <Video size={16} />
                  </span>
                </div>
                <div className="metric-tile">
                  <div className="metric-tile-meta">
                    <span className="muted text-xs">Reports</span>
                    <span className="metric-value">{state.reports.length}</span>
                  </div>
                  <span className="metric-tile-icon" aria-hidden="true">
                    <ClipboardList size={16} />
                  </span>
                </div>
                <div className="metric-tile">
                  <div className="metric-tile-meta">
                    <span className="muted text-xs">Offers</span>
                    <span className="metric-value">{state.offers.length}</span>
                  </div>
                  <span className="metric-tile-icon" aria-hidden="true">
                    <FileCheck2 size={16} />
                  </span>
                </div>
              </div>

              {state.candidates.length === 0 && (
                <section className="checklist-card" aria-label="Getting started">
                  <div className="row wrap">
                    <h2>Get started with your pipeline</h2>
                    <span className="muted text-xs">4 quick steps to your first evidence report</span>
                  </div>
                  <div className="checklist-grid">
                    <div className={`checklist-step ${state.roles.length > 0 ? "done" : ""}`}>
                      <span className="checklist-num">
                        {state.roles.length > 0 ? <Check size={12} /> : "1"}
                      </span>
                      <span>Create a role</span>
                    </div>
                    <div className={`checklist-step ${state.candidates.length > 0 ? "done" : ""}`}>
                      <span className="checklist-num">
                        {state.candidates.length > 0 ? <Check size={12} /> : "2"}
                      </span>
                      <span>Add a candidate</span>
                    </div>
                    <div className={`checklist-step ${state.reports.length > 0 ? "done" : ""}`}>
                      <span className="checklist-num">
                        {state.reports.length > 0 ? <Check size={12} /> : "3"}
                      </span>
                      <span>Start technical interview</span>
                    </div>
                    <div className={`checklist-step ${state.offers.length > 0 ? "done" : ""}`}>
                      <span className="checklist-num">
                        {state.offers.length > 0 ? <Check size={12} /> : "4"}
                      </span>
                      <span>Review evidence report</span>
                    </div>
                  </div>
                </section>
              )}

              <div className="pipeline-toolbar">
                <div className="filter-bar" role="tablist" aria-label="Pipeline view">
                  <button
                    type="button"
                    className={`filter-pill ${pipelineTab === "candidates" ? "active" : ""}`}
                    onClick={() => setPipelineTab("candidates")}
                  >
                    Candidates<span className="pill-count">{state.candidates.length}</span>
                  </button>
                  <button
                    type="button"
                    className={`filter-pill ${pipelineTab === "roles" ? "active" : ""}`}
                    onClick={() => setPipelineTab("roles")}
                  >
                    Roles &amp; JD<span className="pill-count">{state.roles.length}</span>
                  </button>
                </div>

                {pipelineTab === "candidates" && (
                  <div className="filter-bar" role="tablist" aria-label="Filter by stage">
                    {(["All", ...stages] as const).map((stage) => {
                      const count =
                        stage === "All"
                          ? state.candidates.length
                          : state.candidates.filter((c) => c.stage === stage).length;
                      return (
                        <button
                          key={stage}
                          type="button"
                          className={`filter-pill ${stageFilter === stage ? "active" : ""}`}
                          onClick={() => setStageFilter(stage)}
                        >
                          {stage}
                          {count > 0 && <span className="pill-count">{count}</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {showAddCandidate && pipelineTab === "candidates" && (
                <section className="card stack" aria-label="Add candidate">
                  <div className="row">
                    <h2>New candidate</h2>
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => setShowAddCandidate(false)}
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid grid-2">
                    <div className="field">
                      <label htmlFor="cand-name">Name</label>
                      <input
                        id="cand-name"
                        className="input"
                        value={newCandidate.name}
                        onChange={(e) => setNewCandidate({ ...newCandidate, name: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="cand-email">Email</label>
                      <input
                        id="cand-email"
                        className="input"
                        type="email"
                        value={newCandidate.email}
                        onChange={(e) => setNewCandidate({ ...newCandidate, email: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="cand-role">Role</label>
                      <select
                        id="cand-role"
                        className="input"
                        value={newCandidate.roleId}
                        onChange={(e) => setNewCandidate({ ...newCandidate, roleId: e.target.value })}
                      >
                        {state.roles.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    {state.workspace.type === "agency" && (
                      <div className="field">
                        <label htmlFor="cand-client">Client (from role)</label>
                        <input
                          id="cand-client"
                          className="input"
                          readOnly
                          value={(() => {
                            const selectedRole = state.roles.find(
                              (r) => r.id === (newCandidate.roleId || state.roles[0]?.id)
                            );
                            const matchedClient = state.clients.find(
                              (c) => c.id === selectedRole?.clientId
                            );
                            return matchedClient?.name ?? "No client assigned";
                          })()}
                          style={{ background: "var(--surface-subtle)", color: "var(--muted)" }}
                        />
                      </div>
                    )}
                    <div className="field">
                      <label htmlFor="cand-claims">Resume claims (comma-separated)</label>
                      <input
                        id="cand-claims"
                        className="input"
                        placeholder="React, TypeScript, Testing"
                        value={newCandidate.claims}
                        onChange={(e) => setNewCandidate({ ...newCandidate, claims: e.target.value })}
                      />
                    </div>
                    {liveMode && (
                      <div className="field">
                        <label htmlFor="cand-resume">Resume (PDF, DOC, DOCX · max 5 MB)</label>
                        <input
                          id="cand-resume"
                          className="input"
                          type="file"
                          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          onChange={(e) => setResumeFile(e.target.files?.[0] ?? null)}
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn"
                      disabled={savingCandidate}
                      onClick={() => void addCandidate()}
                    >
                      {savingCandidate ? "Saving..." : "Save candidate"}
                    </button>
                  </div>
                </section>
              )}

              {pipelineTab === "candidates" ? (
                <section className="card" style={{ padding: 0, overflow: "hidden" }}>
                  {filteredCandidates.length === 0 ? (
                    <div className="empty-state">
                      <span className="empty-icon-wrap" aria-hidden="true">
                        <LayoutDashboard size={20} />
                      </span>
                      <div className="empty-title">
                        {state.candidates.length === 0
                          ? "No candidates yet"
                          : `No candidates in ${stageFilter}`}
                      </div>
                      <p className="empty-copy">
                        {state.candidates.length === 0
                          ? "Create a role and add your first candidate to start tracking technical rounds and evidence reports."
                          : "Switch back to all stages to see everyone in this workspace."}
                      </p>
                      <div className="empty-actions">
                        {state.candidates.length === 0 ? (
                          <>
                            <button
                              type="button"
                              className="btn sm"
                              onClick={() => {
                                setPipelineTab("candidates");
                                setShowAddCandidate(true);
                              }}
                            >
                              <Plus size={15} /> Add candidate
                            </button>
                            <button
                              type="button"
                              className="btn secondary sm"
                              onClick={() => setPipelineTab("roles")}
                            >
                              Create role
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn secondary sm"
                            onClick={() => setStageFilter("All")}
                          >
                            Show all stages
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                    <div className="data-table-wrap desktop-only-table">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Candidate</th>
                            <th>Role</th>
                            <th>Stage</th>
                            <th>Score</th>
                            <th style={{ textAlign: "right" }}>Next action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredCandidates.map((item) => {
                            const itemRole = state.roles.find((entry) => entry.id === item.roleId);
                            const itemReport = state.reports.find((rep) => rep.candidateId === item.id);
                            const nextStep = nextStepForStage(item.stage);
                            const isOpen = expandedCandidateId === item.id;

                            return (
                              <Fragment key={item.id}>
                                <tr>
                                  <td>
                                    <button
                                      type="button"
                                      className="btn ghost sm"
                                      style={{ padding: 0, fontWeight: 600 }}
                                      onClick={() =>
                                        setExpandedCandidateId(isOpen ? null : item.id)
                                      }
                                      aria-expanded={isOpen}
                                    >
                                      {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                      <Avatar
                                        name={item.name}
                                        size={28}
                                        verified={Boolean(itemReport && itemReport.overall >= 7)}
                                      />
                                      <span>{item.name}</span>
                                    </button>
                                  </td>
                                  <td className="muted">{itemRole?.title ?? "Role"}</td>
                                  <td>
                                    <span className={item.stage === "Technical" ? "badge gold" : "badge"}>
                                      {item.stage}
                                    </span>
                                  </td>
                                  <td className="mono">
                                    {itemReport ? `${itemReport.overall}/10` : "—"}
                                  </td>
                                  <td style={{ textAlign: "right" }}>
                                    <button
                                      type="button"
                                      className="btn secondary sm"
                                      onClick={() => {
                                        selectCandidate(item.id);
                                        if (nextStep.goTo) {
                                          setSection(nextStep.goTo);
                                        } else if (nextStep.nextStage) {
                                          updateCandidate(item.id, { stage: nextStep.nextStage });
                                        }
                                      }}
                                    >
                                      {nextStep.label}
                                    </button>
                                  </td>
                                </tr>
                                {isOpen && (
                                  <tr>
                                    <td colSpan={5} style={{ padding: 0 }}>
                                      <div className="disclosure-panel">
                                        <div className="row wrap">
                                          <span className="muted" style={{ fontSize: 12.5 }}>
                                            {item.email} · {item.consent ? "Consent recorded" : "Consent pending"}
                                          </span>
                                          <select
                                            className="input"
                                            style={{ width: 160, padding: "5px 8px", fontSize: 12.5 }}
                                            value={item.stage}
                                            onChange={(event) =>
                                              updateCandidate(item.id, {
                                                stage: event.target.value as Stage,
                                              })
                                            }
                                            aria-label={`Stage for ${item.name}`}
                                          >
                                            {stages.map((stage) => (
                                              <option key={stage}>{stage}</option>
                                            ))}
                                          </select>
                                        </div>
                                        <div className="row wrap" style={{ justifyContent: "space-between", gap: 8 }}>
                                          <div className="row wrap" style={{ justifyContent: "flex-start", gap: 6 }}>
                                            {item.resumeClaims.map((claim) => (
                                              <span className="badge" key={claim}>
                                                {claim}
                                              </span>
                                            ))}
                                          </div>
                                          {liveMode && (
                                            <div className="row wrap" style={{ gap: 8 }}>
                                              {item.resumePath && (
                                                <button
                                                  type="button"
                                                  className="btn secondary sm"
                                                  onClick={() => viewCandidateResume(item.id)}
                                                >
                                                  View resume
                                                </button>
                                              )}
                                              <label className="btn ghost sm">
                                                {item.resumePath ? "Replace resume" : "Upload resume"}
                                                <input
                                                  type="file"
                                                  hidden
                                                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                                  onChange={(e) => {
                                                    const f = e.target.files?.[0];
                                                    if (f) uploadCandidateResume(item.id, f);
                                                  }}
                                                />
                                              </label>
                                              <button
                                                type="button"
                                                className="btn ghost sm"
                                                onClick={() => void deleteCandidate(item.id)}
                                                aria-label={`Remove ${item.name}`}
                                              >
                                                <Trash2 size={14} /> Remove
                                              </button>
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="mobile-cand-list">
                      {filteredCandidates.map((item) => {
                        const itemRole = state.roles.find((entry) => entry.id === item.roleId);
                        const itemReport = state.reports.find((rep) => rep.candidateId === item.id);
                        const nextStep = nextStepForStage(item.stage);
                        const isOpen = expandedCandidateId === item.id;

                        return (
                          <div className="mobile-cand-item" key={`m-${item.id}`}>
                            <div className="mobile-cand-top">
                              <button
                                type="button"
                                className="btn ghost sm"
                                style={{ padding: 0, fontWeight: 600 }}
                                onClick={() => setExpandedCandidateId(isOpen ? null : item.id)}
                                aria-expanded={isOpen}
                              >
                                <Avatar
                                  name={item.name}
                                  size={36}
                                  verified={Boolean(itemReport && itemReport.overall >= 7)}
                                />
                                <span>{item.name}</span>
                              </button>
                              <span className="mono text-sm" style={{ fontWeight: 600 }}>
                                {itemReport ? `${itemReport.overall}/10` : "—"}
                              </span>
                            </div>

                            <div className="mobile-cand-bottom">
                              <div className="row" style={{ gap: 6, minWidth: 0 }}>
                                <span className="muted text-xs" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                  {itemRole?.title ?? "Role"}
                                </span>
                                <span className={item.stage === "Technical" ? "badge gold" : "badge"}>
                                  {item.stage}
                                </span>
                              </div>
                              <button
                                type="button"
                                className="btn secondary sm"
                                onClick={() => {
                                  selectCandidate(item.id);
                                  if (nextStep.goTo) {
                                    setSection(nextStep.goTo);
                                  } else if (nextStep.nextStage) {
                                    updateCandidate(item.id, { stage: nextStep.nextStage });
                                  }
                                }}
                              >
                                {nextStep.label}
                              </button>
                            </div>

                            {isOpen && (
                              <div className="disclosure-panel" style={{ borderRadius: 8, border: "1px solid var(--border)" }}>
                                <div className="row wrap">
                                  <span className="muted text-xs">
                                    {item.email} · {item.consent ? "Consent recorded" : "Consent pending"}
                                  </span>
                                  <select
                                    className="input"
                                    style={{ width: 140, padding: "4px 8px", fontSize: 12 }}
                                    value={item.stage}
                                    onChange={(event) =>
                                      updateCandidate(item.id, { stage: event.target.value as Stage })
                                    }
                                    aria-label={`Stage for ${item.name}`}
                                  >
                                    {stages.map((stage) => (
                                      <option key={stage}>{stage}</option>
                                    ))}
                                  </select>
                                </div>
                                <div className="row wrap" style={{ justifyContent: "space-between", gap: 8 }}>
                                  <div className="row wrap" style={{ justifyContent: "flex-start", gap: 6 }}>
                                    {item.resumeClaims.map((claim) => (
                                      <span className="badge" key={claim}>
                                        {claim}
                                      </span>
                                    ))}
                                  </div>
                                  {liveMode && item.resumePath && (
                                    <button
                                      type="button"
                                      className="btn secondary sm"
                                      onClick={() => viewCandidateResume(item.id)}
                                    >
                                      View resume
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </>
                  )}
                </section>
              ) : (
                <div className="grid grid-2">
                  <section className="card stack">
                    <h2>Open roles</h2>
                    <div>
                      {state.roles.map((item) => (
                        <div key={item.id} className="hairline-row" style={{ alignItems: "flex-start" }}>
                          <div className="stack" style={{ gap: 4 }}>
                            <div className="row wrap" style={{ justifyContent: "flex-start" }}>
                              <strong>{item.title}</strong>
                              <span className="badge">{item.level}</span>
                            </div>
                            <p className="muted" style={{ fontSize: 13 }}>
                              {item.jd}
                            </p>
                          </div>
                          <button
                            type="button"
                            className="btn ghost sm btn-danger-text"
                            onClick={() => void deleteRole(item.id)}
                            aria-label={`Delete role ${item.title}`}
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="card stack">
                    <h2>Create role</h2>
                    <div className="field">
                      <label htmlFor="role-title">Role title</label>
                      <input
                        id="role-title"
                        className="input"
                        value={newRole.title}
                        onChange={(e) => setNewRole({ ...newRole, title: e.target.value })}
                      />
                    </div>
                    {state.workspace.type === "agency" && (
                      <div className="field">
                        <label htmlFor="role-client">Client</label>
                        <select
                          id="role-client"
                          className="input"
                          value={newRole.clientId}
                          onChange={(e) => {
                            if (e.target.value === "__add_new__") {
                              setShowInlineClient(true);
                              return;
                            }
                            setNewRole({ ...newRole, clientId: e.target.value });
                          }}
                        >
                          {state.clients.length === 0 && (
                            <option value="">No clients yet</option>
                          )}
                          {state.clients.map((client) => (
                            <option key={client.id} value={client.id}>
                              {client.name}
                            </option>
                          ))}
                          <option value="__add_new__">+ Add new client</option>
                        </select>
                        {(showInlineClient || state.clients.length === 0) && (
                          <div className="row" style={{ gap: 6, marginTop: 6 }}>
                            <input
                              className="input"
                              placeholder="New client name"
                              aria-label="New client name"
                              value={newClient}
                              onChange={(e) => setNewClient(e.target.value)}
                            />
                            <button
                              type="button"
                              className="btn secondary sm"
                              onClick={async () => {
                                await addClient();
                                setShowInlineClient(false);
                              }}
                            >
                              Add
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="field">
                      <label htmlFor="role-jd">Job description</label>
                      <textarea
                        id="role-jd"
                        className="input"
                        value={newRole.jd}
                        onChange={(e) => setNewRole({ ...newRole, jd: e.target.value })}
                      />
                    </div>
                    <button type="button" className="btn secondary" onClick={addRole}>
                      Create role
                    </button>
                  </section>
                </div>
              )}
            </div>
          )}

          {section === "Interview" && (!candidate || !role) && (
            <div key="Interview-empty" className="section-animate card empty-state">
              <span className="empty-icon-wrap" aria-hidden="true">
                <Video size={20} />
              </span>
              <div className="empty-title">No interview ready yet</div>
              <p className="empty-copy">
                Add a role and candidate in Pipeline to launch a live technical interview room with code, tests, and rubric scoring.
              </p>
              <div className="empty-actions">
                <button type="button" className="btn sm" onClick={() => setSection("Pipeline")}>
                  Go to Pipeline
                </button>
              </div>
            </div>
          )}

          {section === "Interview" && candidate && role && (
            <div key="Interview" className="section-animate stack">
              <div className="row wrap" style={{ position: "relative", zIndex: 5 }}>
                <div className="row wrap" style={{ gap: 8 }}>
                  <select
                    className="input"
                    style={{ width: 230 }}
                    value={candidate.id}
                    onChange={(e) => selectCandidate(e.target.value)}
                    aria-label="Select candidate"
                  >
                    {state.candidates.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  <span className="badge gold mono">
                    {Number(rubricAverage) > 0 ? `Avg ${rubricAverage}/10` : "Unscored"}
                  </span>
                  <span className="badge mono" title="Session timer">
                    <Clock size={12} />{" "}
                    {`${String(Math.floor(elapsedSeconds / 60)).padStart(2, "0")}:${String(
                      elapsedSeconds % 60
                    ).padStart(2, "0")}`}
                  </span>
                  {liveMode && (
                    <select
                      className="input"
                      style={{ width: 150 }}
                      value={activeSession?.status === "live" ? "live" : activeSession?.status === "completed" ? "completed" : "scheduled"}
                      disabled={isSessionCompleted}
                      onChange={(e) =>
                        void persistInterviewSession({ status: e.target.value as SessionStatus })
                      }
                      aria-label="Session status"
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="live">In progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  )}
                  {liveMode && sessionSaveState === "saving" && (
                    <span className="badge">Saving...</span>
                  )}
                  {liveMode && sessionSaveState === "saved" && (
                    <span className="badge">Saved</span>
                  )}
                  {liveMode && isSessionCompleted && (
                    <span className="badge">Snapshot locked</span>
                  )}
                </div>
                <div className="row wrap" style={{ gap: 8 }}>
                  {liveMode && (
                    <button
                      type="button"
                      data-testid="video-room"
                      className="btn secondary sm"
                      disabled={joiningVideo}
                      onClick={() => void requestInterviewerVideoJoin()}
                    >
                      <Video size={14} />{" "}
                      {joiningVideo
                        ? "Connecting..."
                        : videoInfo
                          ? videoInfo.configured
                            ? "Room ready"
                            : "Video disabled"
                          : "Video room"}
                    </button>
                  )}
                  {liveMode && (
                    <span className={activeSession?.recordingConsentAt ? "badge solid" : "badge"}>
                      {activeSession?.recordingConsentAt ? "Recording ON" : "Recording OFF"}
                    </span>
                  )}
                  {liveMode && isSessionCompleted && (
                    <button
                      type="button"
                      data-testid="new-session"
                      className="btn secondary sm"
                      disabled={startingSession}
                      onClick={() => void startNewSessionForCandidate()}
                    >
                      {startingSession ? "Starting..." : "New session"}
                    </button>
                  )}
                  {liveMode ? (
                    <button
                      type="button"
                      data-testid="candidate-invite"
                      className="btn secondary sm"
                      disabled={creatingInvite}
                      onClick={() => void createGuestInterviewLink()}
                    >
                      {creatingInvite ? "Creating invite..." : "Candidate invite"}{" "}
                      <ArrowUpRight size={14} />
                    </button>
                  ) : (
                    <Link className="btn secondary sm" href="/interview/demo-interview">
                      Candidate invite <ArrowUpRight size={14} />
                    </Link>
                  )}
                </div>
              </div>

              {liveMode && sessionSaveState === "error" && (
                <div className="notice row wrap" role="alert">
                  <span className="text-xs">
                    Save failed: {sessionSaveError || "Unable to persist interview changes."}
                  </span>
                  <button
                    type="button"
                    className="btn secondary sm"
                    onClick={() => void persistInterviewSession(pendingSessionPatchRef.current)}
                  >
                    Retry save
                  </button>
                </div>
              )}

              {liveMode && videoInfo && videoInfo.configured && videoInfo.serverUrl && videoInfo.token ? (
                <LiveKitRoomPanel
                  serverUrl={videoInfo.serverUrl}
                  token={videoInfo.token}
                  roomName={videoInfo.roomName}
                  recordingActive={videoInfo.recordingActive}
                  onLeave={() => setVideoInfo(null)}
                />
              ) : liveMode && videoInfo ? (
                <div className="notice row wrap">
                  <span className="text-xs">
                    {videoInfo.configured
                      ? `LiveKit room ${videoInfo.roomName} ready · ${videoInfo.recordingActive ? "Recording ON (candidate consented)" : "Recording OFF (awaiting candidate consent)"}`
                      : `Video disabled: ${videoInfo.setupHint ?? "LiveKit credentials are not configured."}`}
                  </span>
                </div>
              ) : null}

              {liveMode && isSessionCompleted && (
                <div className="notice row wrap" role="status">
                  <span className="text-xs">
                    This interview session is completed and its evidence snapshot is locked. Click{" "}
                    <strong>New session</strong> above to run another round or edit code/notes.
                  </span>
                </div>
              )}

              {process.env.NODE_ENV !== "production" && actionBanner && (
                <div className="notice row wrap" role="status" data-testid="action-banner">
                  <span className="text-xs mono">{actionBanner}</span>
                  <button type="button" className="btn ghost sm" onClick={() => setActionBanner("")}>
                    Clear
                  </button>
                </div>
              )}

              {error && (
                <div className="auth-error" role="alert" style={{ justifyContent: "space-between", alignItems: "center" }}>
                  <span className="text-xs">{error}</span>
                  <button type="button" className="btn ghost sm" onClick={() => setError("")}>
                    Dismiss
                  </button>
                </div>
              )}

              {message && !error && (
                <div className="notice row wrap" role="status">
                  <span className="text-xs">{message}</span>
                  <button type="button" className="btn ghost sm" onClick={() => setMessage("")}>
                    Dismiss
                  </button>
                </div>
              )}

              {liveMode && guestLinkInfo && (
                <div className="notice row wrap">
                  <div className="stack" style={{ gap: 4, minWidth: 0 }}>
                    <span className="text-xs" style={{ wordBreak: "break-all" }}>
                      Invite link: <span className="mono">{guestLinkInfo.url}</span>
                    </span>
                    {guestLinkInfo.emailStatus && (
                      <span
                        className={guestLinkInfo.emailStatus.ok ? "badge solid" : "badge"}
                        style={{ alignSelf: "flex-start" }}
                      >
                        {guestLinkInfo.emailStatus.label}
                      </span>
                    )}
                  </div>
                  <div className="row" style={{ gap: 8 }}>
                    <button
                      type="button"
                      className="btn secondary sm"
                      onClick={() => {
                        void navigator.clipboard?.writeText(guestLinkInfo.url);
                        setCopiedInvite(true);
                        setTimeout(() => setCopiedInvite(false), 2000);
                      }}
                    >
                      {copiedInvite ? "Copied" : "Copy link"}
                    </button>
                    <button
                      type="button"
                      className="btn secondary sm"
                      onClick={revokeGuestInterviewLink}
                    >
                      Revoke
                    </button>
                  </div>
                </div>
              )}

              <div className="interview-mobile-tabs" role="tablist" aria-label="Interview panels">
                <button
                  type="button"
                  role="tab"
                  aria-selected={interviewTab === "context"}
                  className={`filter-pill ${interviewTab === "context" ? "active" : ""}`}
                  onClick={() => setInterviewTab("context")}
                >
                  Context
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={interviewTab === "code"}
                  className={`filter-pill ${interviewTab === "code" ? "active" : ""}`}
                  onClick={() => setInterviewTab("code")}
                >
                  Code &amp; tests
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={interviewTab === "notes"}
                  className={`filter-pill ${interviewTab === "notes" ? "active" : ""}`}
                  onClick={() => setInterviewTab("notes")}
                >
                  Notes &amp; rubric
                </button>
              </div>

              <div className="interview-grid">
                <section className={`card stack interview-panel ${interviewTab === "context" ? "mobile-active" : ""}`}>
                  <div className="person-header">
                    <Avatar
                      name={candidate.name}
                      size={44}
                      verified={Boolean(activeReport && activeReport.overall >= 7)}
                    />
                    <div>
                      <h2>{candidate.name}</h2>
                      <p className="muted" style={{ fontSize: 13 }}>
                        {role.title} · {role.level}
                      </p>
                    </div>
                  </div>
                  <div className="divider" />
                  <div>
                    <h3 style={{ marginBottom: 8 }}>Resume claims</h3>
                    {candidate.resumeClaims.length === 0 ? (
                      <p className="muted text-xs" style={{ marginBottom: 8 }}>
                        No claims extracted yet.
                      </p>
                    ) : (
                      <div className="row wrap" style={{ justifyContent: "flex-start", gap: 6, marginBottom: 8 }}>
                        {candidate.resumeClaims.map((claim) => (
                          <span className="badge" key={claim}>
                            {claim}
                          </span>
                        ))}
                      </div>
                    )}
                    {liveMode && (
                      <div className="stack" style={{ gap: 6, marginTop: 8 }}>
                        <textarea
                          className="input text-xs"
                          rows={3}
                          style={{ minHeight: 68 }}
                          placeholder="Paste resume text to extract claims with Gemini..."
                          value={resumeTextInput}
                          onChange={(e) => setResumeTextInput(e.target.value)}
                          aria-label="Resume text for claim extraction"
                        />
                        <div
                          className="row wrap"
                          style={{ justifyContent: "flex-start", gap: 8, position: "relative", zIndex: 5 }}
                        >
                          <button
                            type="button"
                            data-testid="extract-claims"
                            className="btn secondary sm"
                            disabled={extractingClaims}
                            onClick={() => void extractClaimsForCandidate()}
                          >
                            {extractingClaims ? "Extracting..." : "Extract claims"}
                          </button>
                          {claimsStatus && <span className="muted text-xs">{claimsStatus}</span>}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="divider" />
                  <div>
                    <h3 style={{ marginBottom: 6 }}>Job description</h3>
                    <p className="muted" style={{ fontSize: 13 }}>
                      {role.jd}
                    </p>
                  </div>
                </section>

                <section className={`card stack interview-panel ${interviewTab === "code" ? "mobile-active" : ""}`}>
                  <div className="row wrap">
                    <div>
                      <h2>Two Sum</h2>
                      <p className="muted" style={{ fontSize: 13 }}>
                        Return indices of two numbers that add up to the target.
                      </p>
                    </div>
                    <span className="badge">JavaScript</span>
                  </div>

                  <CodeEditor
                    value={code}
                    onChange={(nextCode) => {
                      if (liveMode && isSessionCompleted) return;
                      setCode(nextCode);
                      scheduleSessionAutosave({ codeSnapshot: nextCode });
                    }}
                    filename="two-sum.js"
                    language="JavaScript"
                    ariaLabel="Code editor"
                  />

                  <div
                    className="row wrap"
                    style={{ justifyContent: "flex-start", gap: 8, position: "relative", zIndex: 5 }}
                  >
                    <button
                      type="button"
                      data-testid="run-tests"
                      className="btn"
                      disabled={runningTests || (liveMode && isSessionCompleted)}
                      onClick={() => void runInterviewCodeTests()}
                    >
                      <Play size={15} /> {runningTests ? "Running tests..." : "Run tests"}
                    </button>
                    {executionNote && <span className="badge">{executionNote}</span>}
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

                <section className={`card stack interview-panel ${interviewTab === "notes" ? "mobile-active" : ""}`}>
                  <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
                    <h2>Notes &amp; rubric</h2>
                    {liveMode && sessionSaveState === "saving" && (
                      <span className="badge">Saving...</span>
                    )}
                    {liveMode && sessionSaveState === "saved" && (
                      <span className="badge solid">Saved</span>
                    )}
                  </div>
                  <textarea
                    className="input"
                    value={notes}
                    disabled={liveMode && isSessionCompleted}
                    onChange={(e) => {
                      const nextNotes = e.target.value;
                      setNotes(nextNotes);
                      scheduleSessionAutosave({ notes: nextNotes });
                    }}
                    aria-label="Interviewer notes"
                  />
                  <div className="rubric">
                    {rubricLabels.map(([key, label]) => (
                      <label className="rubric-row" key={key}>
                        <span>
                          {label}
                          <input
                            type="range"
                            min="0"
                            max="10"
                            disabled={liveMode && isSessionCompleted}
                            value={rubric[key]}
                            onChange={(e) => {
                              const nextRubric = { ...rubric, [key]: Number(e.target.value) };
                              setRubric(nextRubric);
                              scheduleSessionAutosave({ rubric: nextRubric });
                            }}
                          />
                        </span>
                        <span className="score">{rubric[key] > 0 ? `${rubric[key]}/10` : "—"}</span>
                      </label>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {section === "Reports" && (
            <div key="Reports" className="section-animate stack">
              {state.reports.length === 0 ? (
                <div className="card empty-state">
                  <span className="empty-icon-wrap" aria-hidden="true">
                    <ClipboardList size={20} />
                  </span>
                  <div className="empty-title">No reports yet</div>
                  <p className="empty-copy">
                    Complete a technical interview round to generate an evidence-based evaluation report with scores and recommendations.
                  </p>
                  <div className="empty-actions">
                    <button type="button" className="btn sm" onClick={() => setSection("Interview")}>
                      Open Interview Room
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {state.reports.length > 1 && (
                    <div className="filter-bar">
                      {state.reports.map((report) => {
                        const rc = state.candidates.find((c) => c.id === report.candidateId);
                        return (
                          <button
                            key={report.id}
                            type="button"
                            className={`filter-pill ${activeReport?.id === report.id ? "active" : ""}`}
                            onClick={() => setActiveReportId(report.id)}
                          >
                            {rc?.name} · {report.overall}/10
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {activeReport && (() => {
                    const reportCandidate = state.candidates.find(
                      (item) => item.id === activeReport.candidateId
                    );
                    const reportRole = state.roles.find((item) => item.id === activeReport.roleId);
                    const isDemoReport =
                      Boolean(activeReport.isDemo) ||
                      activeReport.modelVersion.toLowerCase().includes("demo");
                    const isOverridden =
                      activeReport.decision !== "Pending" &&
                      Boolean(
                        activeReport.recommendation &&
                          activeReport.recommendation !== activeReport.decision
                      );
                    return (
                      <article className="card report-doc">
                        <div className="row wrap" style={{ alignItems: "flex-start" }}>
                          <div style={{ maxWidth: 600 }}>
                            <div className="row wrap" style={{ gap: 8 }}>
                              <div className="eyebrow">Technical evaluation</div>
                              {isDemoReport && <span className="badge gold">Demo report</span>}
                            </div>
                            <div className="person-header" style={{ marginTop: 6 }}>
                              <Avatar
                                name={reportCandidate?.name ?? "Candidate"}
                                size={44}
                                verified={activeReport.overall >= 7}
                              />
                              <h2 style={{ fontSize: 20 }}>
                                {reportCandidate?.name} — {reportRole?.title}
                              </h2>
                            </div>
                            <p className="muted" style={{ marginTop: 8 }}>
                              {activeReport.summary}
                            </p>
                            <p className="muted text-xs mono" style={{ marginTop: 8 }}>
                              Model: {activeReport.modelVersion} · Rubric: {activeReport.rubricVersion}
                              {activeReport.promptVersion ? ` · Prompt: ${activeReport.promptVersion}` : ""}
                            </p>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div className="report-score">{activeReport.overall}/10</div>
                            <div style={{ marginTop: 6 }}>
                              <span className="badge gold">{activeReport.confidence} confidence</span>
                            </div>
                          </div>
                        </div>

                        {activeReport.dimensions && activeReport.dimensions.length > 0 && (
                          <>
                            <div className="divider" />
                            <div>
                              <h3 style={{ marginBottom: 8 }}>Dimension breakdown</h3>
                              {activeReport.dimensions.map((dim) => (
                                <div className="report-dim-row" key={dim.key}>
                                  <div className="report-dim-meta">
                                    <strong>{dim.label}</strong>
                                    <div className="row" style={{ gap: 6 }}>
                                      <span className="badge gold mono">{dim.score}/10</span>
                                      <span className="badge">{dim.confidence}</span>
                                    </div>
                                  </div>
                                  <span className="muted" style={{ fontSize: 13.5, lineHeight: 1.55 }}>
                                    {dim.evidence}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </>
                        )}

                        {activeReport.redFlags && activeReport.redFlags.length > 0 && (
                          <>
                            <div className="divider" />
                            <div>
                              <h3>Red flags</h3>
                              <ul>
                                {activeReport.redFlags.map((flag) => (
                                  <li key={flag}>{flag}</li>
                                ))}
                              </ul>
                            </div>
                          </>
                        )}

                        <div className="divider" />

                        <div className="grid grid-2">
                          <div>
                            <h3>Evidence</h3>
                            <ul>
                              {activeReport.evidence.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h3>Follow-up questions</h3>
                            <ul>
                              {activeReport.followUps.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h3>Strengths</h3>
                            <ul>
                              {activeReport.strengths.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h3>Gaps</h3>
                            <ul>
                              {activeReport.gaps.map((item) => (
                                <li key={item}>{item}</li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="divider" />

                        <div>
                          <h3 style={{ marginBottom: 8 }}>Resume-claim verification</h3>
                          {activeReport.claimVerification.map((item) => (
                            <div className="hairline-row" key={item.claim}>
                              <span>
                                <strong>{item.claim}</strong>
                                <br />
                                <span className="muted" style={{ fontSize: 13 }}>
                                  {item.evidence}
                                </span>
                              </span>
                              <span className={item.status === "Evidenced" ? "badge gold" : "badge"}>
                                {item.status}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="divider" />

                        <div className="row wrap">
                          <div className="row wrap" style={{ gap: 8 }}>
                            <span className="badge solid">Decision: {activeReport.decision}</span>
                            {activeReport.recommendation && (
                              <span className="badge">
                                Suggested: {activeReport.recommendation}
                              </span>
                            )}
                            {isOverridden && (
                              <span className="badge gold">Human override recorded</span>
                            )}
                          </div>
                          <div className="row wrap">
                            <button
                              type="button"
                              className="btn sm"
                              onClick={() =>
                                setConfirmDecision({ reportId: activeReport.id, decision: "Advance" })
                              }
                            >
                              Advance
                            </button>
                            <button
                              type="button"
                              className="btn secondary sm"
                              onClick={() =>
                                setConfirmDecision({ reportId: activeReport.id, decision: "Hold" })
                              }
                            >
                              Hold
                            </button>
                            <button
                              type="button"
                              className="btn secondary sm"
                              onClick={() =>
                                setConfirmDecision({ reportId: activeReport.id, decision: "Reject" })
                              }
                            >
                              Reject
                            </button>
                            {liveMode ? (
                              <button
                                type="button"
                                className="btn ghost sm"
                                onClick={() => createReportShareLink(activeReport.id)}
                              >
                                <Share2 size={14} /> Share
                              </button>
                            ) : (
                              <Link className="btn ghost sm" href={`/report/${activeReport.shareToken}`}>
                                <Share2 size={14} /> Share
                              </Link>
                            )}
                          </div>
                        </div>
                        {confirmDecision && confirmDecision.reportId === activeReport.id && (
                          <div className="notice row wrap" style={{ marginTop: 12 }}>
                            <span className="text-sm">
                              Confirm <strong>{confirmDecision.decision}</strong> for{" "}
                              <strong>{reportCandidate?.name}</strong>? This updates their pipeline stage.
                            </span>
                            <div className="row" style={{ gap: 8 }}>
                              <button
                                type="button"
                                className="btn sm"
                                onClick={() =>
                                  void decide(confirmDecision.reportId, confirmDecision.decision)
                                }
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                className="btn secondary sm"
                                onClick={() => setConfirmDecision(null)}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                        {liveMode && shareLinkInfo && (
                          <div className="notice row wrap" style={{ marginTop: 12 }}>
                            <span className="text-xs" style={{ wordBreak: "break-all" }}>
                              Share link: <span className="mono">{shareLinkInfo.url}</span>
                            </span>
                            <button
                              type="button"
                              className="btn secondary sm"
                              onClick={revokeReportShareLink}
                            >
                              Revoke
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })()}
                </>
              )}
            </div>
          )}

          {section === "Offers" && (
            <div key="Offers" className="section-animate stack">
              {showAddOffer && (
                <section className="card stack">
                  <div className="row">
                    <h2>New offer draft</h2>
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => setShowAddOffer(false)}
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid grid-2">
                    <div className="field">
                      <label htmlFor="offer-cand">Candidate</label>
                      <select
                        id="offer-cand"
                        className="input"
                        value={newOffer.candidateId}
                        onChange={(e) => setNewOffer({ ...newOffer, candidateId: e.target.value })}
                      >
                        {state.candidates.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="offer-comp">Compensation</label>
                      <input
                        id="offer-comp"
                        className="input"
                        placeholder="e.g. ₹12 LPA + benefits"
                        value={newOffer.compensation}
                        onChange={(e) => setNewOffer({ ...newOffer, compensation: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="offer-start">Target start date</label>
                      <input
                        id="offer-start"
                        className="input"
                        type="date"
                        value={newOffer.startDate}
                        onChange={(e) => setNewOffer({ ...newOffer, startDate: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="offer-expiry">Offer expiry date</label>
                      <input
                        id="offer-expiry"
                        className="input"
                        type="date"
                        value={newOffer.expiryDate}
                        onChange={(e) => setNewOffer({ ...newOffer, expiryDate: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <button type="button" className="btn" onClick={addOffer}>
                      Create draft
                    </button>
                  </div>
                </section>
              )}

              <section className="card offer-list-card">
                {state.offers.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-icon-wrap" aria-hidden="true">
                      <FileCheck2 size={20} />
                    </span>
                    <div className="empty-title">No offers yet</div>
                    <p className="empty-copy">
                      Create an offer draft with compensation, target start date, and expiry to share with a candidate.
                    </p>
                    <div className="empty-actions">
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => setShowAddOffer(true)}
                      >
                        Create first offer
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    {state.offers.map((offer) => {
                      const offerCandidate = state.candidates.find(
                        (item) => item.id === offer.candidateId
                      );
                      return (
                        <div className="hairline-row" key={offer.id}>
                          <div className="stack" style={{ gap: 4 }}>
                            <div className="row wrap" style={{ justifyContent: "flex-start", gap: 8 }}>
                              <Avatar name={offerCandidate?.name ?? offer.title} size={28} />
                              <strong>{offerCandidate?.name}</strong>
                              <span
                                className={
                                  offer.status === "Accepted"
                                    ? "badge solid"
                                    : offer.status === "Sent"
                                      ? "badge gold"
                                      : "badge"
                                }
                              >
                                {offer.status}
                              </span>
                            </div>
                            <span className="muted text-sm">
                              {offer.title} · <span className="mono">{offer.compensation}</span>
                              {offer.startDate ? ` · Start ${offer.startDate}` : ""}
                              {offer.expiryDate ? ` · Expires ${offer.expiryDate}` : ""}
                            </span>
                          </div>

                          <div className="row wrap" style={{ gap: 8 }}>
                            <button
                              type="button"
                              className="btn ghost sm"
                              onClick={() =>
                                setPreviewOffer((cur) => (cur?.id === offer.id ? null : offer))
                              }
                            >
                              <Eye size={14} /> Preview
                            </button>
                            {offer.status === "Draft" && (
                              <button
                                type="button"
                                className="btn sm"
                                onClick={() => updateOfferStatus(offer.id, "Sent")}
                              >
                                Send offer
                              </button>
                            )}
                            {offer.status === "Sent" && (
                              <button
                                type="button"
                                className="btn secondary sm"
                                onClick={() => updateOfferStatus(offer.id, "Accepted")}
                              >
                                Mark accepted
                              </button>
                            )}
                            <select
                              className="input"
                              style={{ width: 112, padding: "5px 8px", fontSize: 12 }}
                              value={offer.status}
                              aria-label={`Offer status for ${offerCandidate?.name ?? offer.title}`}
                              onChange={(e) => updateOfferStatus(offer.id, e.target.value as OfferStatus)}
                            >
                              {(
                                ["Draft", "Sent", "Accepted", "Declined", "Expired"] as OfferStatus[]
                              ).map((status) => (
                                <option key={status}>{status}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              className="btn ghost sm"
                              onClick={() => void deleteOffer(offer.id)}
                              aria-label={`Delete offer for ${offerCandidate?.name ?? offer.title}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {previewOffer && (() => {
                const pCand = state.candidates.find((c) => c.id === previewOffer.candidateId);
                const pRole = state.roles.find((r) => r.id === previewOffer.roleId);
                const pClient = pRole?.clientId
                  ? state.clients.find((cl) => cl.id === pRole.clientId)
                  : null;
                return (
                  <section className="card report-doc stack">
                    <div className="row wrap">
                      <div>
                        <div className="eyebrow">Offer letter preview</div>
                        <h2 style={{ marginTop: 4 }}>{previewOffer.title}</h2>
                      </div>
                      <button
                        type="button"
                        className="btn secondary sm"
                        onClick={() => setPreviewOffer(null)}
                      >
                        Close
                      </button>
                    </div>
                    <p className="text-sm">
                      Prepared for <strong>{pCand?.name ?? "Candidate"}</strong> for{" "}
                      <strong>{pRole?.title ?? "Role"}</strong>
                      {pClient ? ` (${pClient.name})` : ` (${state.workspace.name})`}.
                    </p>
                    <p className="text-sm">
                      Compensation: <strong className="mono">{previewOffer.compensation}</strong>
                      {previewOffer.startDate ? ` · Start date: ${previewOffer.startDate}` : ""}
                      {previewOffer.expiryDate ? ` · Expires: ${previewOffer.expiryDate}` : ""}
                    </p>
                    {previewOffer.statusHistory && previewOffer.statusHistory.length > 0 && (
                      <div className="row wrap" style={{ gap: 6 }}>
                        <span className="muted text-xs">History:</span>
                        {previewOffer.statusHistory.map((h, i) => (
                          <span className="badge" key={`${h.status}-${i}`}>
                            {h.status} · {new Date(h.at).toLocaleDateString()}
                          </span>
                        ))}
                      </div>
                    )}
                  </section>
                );
              })()}
            </div>
          )}

          {section === "Workspace" && (
            <div key="Workspace" className="section-animate workspace-grid">
              <div className="stack">
                <section className="card stack">
                  <h2>Workspace mode</h2>
                  <p className="muted" style={{ fontSize: 13 }}>
                    Agency mode enables the client layer. Company mode hires directly.
                  </p>
                  <div className="segmented" role="group" aria-label="Workspace mode">
                    <button
                      type="button"
                      className={state.workspace.type === "agency" ? "active" : ""}
                      onClick={() => setWorkspaceType("agency")}
                    >
                      Hiring agency
                    </button>
                    <button
                      type="button"
                      className={state.workspace.type === "company" ? "active" : ""}
                      onClick={() => setWorkspaceType("company")}
                    >
                      Startup / company
                    </button>
                  </div>
                </section>

                {state.workspace.type === "agency" && (
                  <section className="card stack">
                    <h2>Clients</h2>
                    {state.clients.length === 0 ? (
                      <div className="empty-state">No clients added yet.</div>
                    ) : (
                      <div>
                        {state.clients.map((client) => (
                          <div className="hairline-row" key={client.id}>
                            <span>
                              <strong>{client.name}</strong>
                              <br />
                              <span className="muted" style={{ fontSize: 12.5 }}>
                                {client.contactEmail || "Contact email pending"}
                              </span>
                            </span>
                            <button
                              type="button"
                              className="btn ghost sm btn-danger-text"
                              onClick={() => void deleteClient(client.id)}
                              aria-label={`Delete client ${client.name}`}
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="divider" />
                    <div className="row">
                      <input
                        id="new-client"
                        className="input"
                        placeholder="New client name"
                        aria-label="Add client"
                        value={newClient}
                        onChange={(e) => setNewClient(e.target.value)}
                      />
                      <button type="button" className="btn secondary" onClick={addClient}>
                        Add
                      </button>
                    </div>
                  </section>
                )}
              </div>

              <div className="stack">
                {liveMode && activeLiveWorkspace && (
                  <section className="card stack">
                    <div className="row">
                      <h2>Team &amp; roles</h2>
                      <span className="badge">{activeLiveWorkspace.role}</span>
                    </div>
                    <div>
                      {members.map((member) => (
                        <div className="hairline-row" key={member.userId}>
                          <span className="person-header">
                            <Avatar name={member.fullName || member.email} size={28} />
                            <span>
                              <strong>{member.fullName || member.email}</strong>
                              <br />
                              <span className="muted text-xs">{member.email}</span>
                            </span>
                          </span>
                          {(activeLiveWorkspace.role === "owner" ||
                            activeLiveWorkspace.role === "admin") ? (
                            <select
                              className="input"
                              style={{ width: 132, padding: "5px 8px", fontSize: 12 }}
                              value={member.role}
                              aria-label={`Role for ${member.email}`}
                              onChange={(e) => updateMemberRole(member.userId, e.target.value)}
                            >
                              <option value="owner">owner</option>
                              <option value="admin">admin</option>
                              <option value="recruiter">recruiter</option>
                              <option value="interviewer">interviewer</option>
                              <option value="client_viewer">client_viewer</option>
                            </select>
                          ) : (
                            <span className="badge">{member.role}</span>
                          )}
                        </div>
                      ))}
                    </div>

                    {(activeLiveWorkspace.role === "owner" ||
                      activeLiveWorkspace.role === "admin") && (
                      <>
                        <div className="divider" />
                        <div className="row wrap">
                          <input
                            className="input"
                            style={{ flex: 1, minWidth: 160 }}
                            type="email"
                            placeholder="teammate@company.com"
                            aria-label="Invite email"
                            value={inviteEmail}
                            onChange={(e) => setInviteEmail(e.target.value)}
                          />
                          <select
                            className="input"
                            style={{ width: 132 }}
                            aria-label="Invite role"
                            value={inviteRole}
                            onChange={(e) => setInviteRole(e.target.value)}
                          >
                            <option value="admin">admin</option>
                            <option value="recruiter">recruiter</option>
                            <option value="interviewer">interviewer</option>
                            <option value="client_viewer">client_viewer</option>
                          </select>
                          <button type="button" className="btn sm" onClick={sendTeamInvite}>
                            Invite
                          </button>
                        </div>

                        {generatedInviteUrl && (
                          <div className="notice text-xs" style={{ wordBreak: "break-all" }}>
                            Invite link: <span className="mono">{generatedInviteUrl}</span>
                          </div>
                        )}

                        {invites.length > 0 && (
                          <div>
                            {invites.slice(0, 5).map((inv) => (
                              <div className="hairline-row" key={inv.id}>
                                <span className="text-xs">
                                  <strong>{inv.email}</strong> · {inv.role}
                                </span>
                                <span className="badge">
                                  {inv.accepted_at ? "Accepted" : "Pending"}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </section>
                )}

                <section className="card stack">
                  <h2>Integrations</h2>
                  <div>
                    {[
                      { name: "Email delivery", detail: "Invites, report shares, and offer letters" },
                      { name: "Live video", detail: "Consent-gated interview rooms" },
                      { name: "AI evaluation", detail: "Evidence-based report summaries" },
                      { name: "Code sandbox", detail: "Isolated test execution" },
                    ].map((item) => (
                      <div className="hairline-row" key={item.name}>
                        <span>
                          <strong>{item.name}</strong>
                          <br />
                          <span className="muted text-xs">{item.detail}</span>
                        </span>
                        <span className="badge">Configured on server</span>
                      </div>
                    ))}
                  </div>
                </section>

                {liveMode && auditLogs.length > 0 && (
                  <section className="card stack">
                    <h2>Recent activity</h2>
                    <div>
                      {auditLogs.slice(0, 6).map((evt) => (
                        <div className="hairline-row" key={evt.id}>
                          <span className="text-xs mono">{evt.action}</span>
                          <span className="muted text-xs">
                            {new Date(evt.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <section className="card stack">
                  <h2>Usage</h2>
                  <p className="muted text-sm">
                    <span className="mono">{state.reports.length}</span>{" "}
                    {state.reports.length === 1 ? "report" : "reports"} ·{" "}
                    <span className="mono">{state.candidates.length}</span>{" "}
                    {state.candidates.length === 1 ? "candidate" : "candidates"}
                  </p>
                </section>
              </div>
            </div>
          )}
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Mobile navigation">
        {sections.map(({ name, icon: Icon }) => (
          <button
            key={name}
            type="button"
            className={`bottom-nav-item ${section === name ? "active" : ""}`}
            onClick={() => setSection(name)}
            aria-current={section === name ? "page" : undefined}
          >
            <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>{name}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
