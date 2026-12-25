"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DEMO_STORAGE_KEY } from "@/lib/constants";
import { createDemoState } from "@/lib/demo-data";
import type { MailAction } from "@/lib/mail-ops";
import type {
  ActivityEntry,
  AppStatus,
  AutomationId,
  AutomationRule,
  DemoState,
  DigestBrief,
  MailMessage,
  PipelineStep,
  SavedDraft,
} from "@/lib/types";

interface Toast {
  id: string;
  text: string;
}

interface MailContextValue {
  ready: boolean;
  status: AppStatus | null;
  messages: MailMessage[];
  automations: AutomationRule[];
  activity: ActivityEntry[];
  digest: DigestBrief | null;
  drafts: SavedDraft[];
  automatedActionsToday: number;
  selectedId: string | null;
  toasts: Toast[];
  pipelineSteps: PipelineStep[];
  pipelineRunning: boolean;
  setSelectedId: (id: string | null) => void;
  refresh: () => Promise<void>;
  runAction: (ids: string[], action: MailAction) => Promise<void>;
  deleteSpam: (ids?: string[]) => Promise<void>;
  runAutomations: (ruleId?: AutomationId | "all") => Promise<void>;
  toggleAutomation: (id: AutomationId) => void;
  updateAutomationConfig: (id: AutomationId, key: string, value: string | number | boolean) => void;
  setDigest: (digest: DigestBrief | null) => void;
  saveDraft: (draft: SavedDraft) => void;
  resetDemo: () => Promise<void>;
  notify: (text: string) => void;
}

const MailContext = createContext<MailContextValue | null>(null);

function persist(state: DemoState) {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
}

function readPersisted(): DemoState | null {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DemoState) : null;
  } catch {
    return null;
  }
}

export function MailProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [messages, setMessages] = useState<MailMessage[]>([]);
  const [automations, setAutomations] = useState<AutomationRule[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [digest, setDigestState] = useState<DigestBrief | null>(null);
  const [drafts, setDrafts] = useState<SavedDraft[]>([]);
  const [automatedActionsToday, setAutomatedActionsToday] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pipelineSteps, setPipelineSteps] = useState<PipelineStep[]>([]);
  const [pipelineRunning, setPipelineRunning] = useState(false);

  const notify = useCallback((text: string) => {
    const id = `${Date.now()}`;
    setToasts((current) => [...current, { id, text }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3200);
  }, []);

  const snapshot = useCallback(
    (): DemoState => ({
      messages,
      automations,
      activity,
      digest,
      drafts,
      automatedActionsToday,
    }),
    [messages, automations, activity, digest, drafts, automatedActionsToday],
  );

  const applyDemoState = useCallback((state: DemoState) => {
    setMessages(state.messages);
    setAutomations(state.automations);
    setActivity(state.activity);
    setDigestState(state.digest);
    setDrafts(state.drafts);
    setAutomatedActionsToday(state.automatedActionsToday);
    persist(state);
  }, []);

  const refresh = useCallback(async () => {
    const statusRes = await fetch("/api/status");
    const nextStatus = (await statusRes.json()) as AppStatus;
    setStatus(nextStatus);

    if (nextStatus.mode === "live" || nextStatus.mode === "synced") {
      const mailRes = await fetch("/api/gmail/messages?folder=all");
      const mailJson = (await mailRes.json()) as { messages: MailMessage[]; digest?: DigestBrief | null };
      setMessages(mailJson.messages);
      if (mailJson.digest) setDigestState(mailJson.digest);
      const autoRes = await fetch("/api/automations");
      const autoJson = (await autoRes.json()) as { automations: AutomationRule[] };
      setAutomations((current) => (current.length ? current : autoJson.automations));
      setReady(true);
      return;
    }

    const persisted = readPersisted();
    if (persisted?.messages?.length) {
      applyDemoState(persisted);
    } else {
      const mailRes = await fetch("/api/gmail/messages?folder=all");
      const mailJson = (await mailRes.json()) as {
        messages: MailMessage[];
        automations: AutomationRule[];
        activity: ActivityEntry[];
      };
      applyDemoState({
        messages: mailJson.messages,
        automations: mailJson.automations,
        activity: mailJson.activity,
        digest: null,
        drafts: [],
        automatedActionsToday: 0,
      });
    }
    setReady(true);
  }, [applyDemoState]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await refresh();
      if (cancelled) return;
    })();
    const timer = window.setInterval(() => {
      void refresh();
    }, 15000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [refresh]);

  const runAction = useCallback(
    async (ids: string[], action: MailAction) => {
      const res = await fetch("/api/gmail/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, action, messages }),
      });
      const json = (await res.json()) as { messages?: MailMessage[]; error?: string };
      if (!res.ok) {
        notify(json.error ?? "Action failed");
        return;
      }
      if (status?.mode === "live" || status?.mode === "synced") {
        if (json.messages) setMessages(json.messages);
        else await refresh();
      } else if (json.messages) {
        const next = { ...snapshot(), messages: json.messages };
        applyDemoState(next);
      }
      notify("Mailbox updated");
    },
    [messages, status?.mode, refresh, snapshot, applyDemoState, notify],
  );

  const deleteSpam = useCallback(
    async (ids?: string[]) => {
      const res = await fetch("/api/gmail/spam", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, messages }),
      });
      const json = (await res.json()) as { messages?: MailMessage[]; deleted?: number };
      if (status?.mode === "live" || status?.mode === "synced") {
        if (json.messages) setMessages(json.messages);
        else await refresh();
      } else if (json.messages) {
        applyDemoState({ ...snapshot(), messages: json.messages });
      }
      notify(`Deleted ${json.deleted ?? ids?.length ?? 0} spam messages`);
    },
    [messages, status?.mode, refresh, snapshot, applyDemoState, notify],
  );

  const runAutomations = useCallback(
    async (ruleId: AutomationId | "all" = "all") => {
      setPipelineRunning(true);
      const labels =
        ruleId === "all"
          ? [
              { id: "triage", label: "Triage & categorise" },
              { id: "priority", label: "Priority scan" },
              { id: "digest", label: "Summary digest" },
              { id: "spam", label: "Spam sweep" },
              { id: "drafts", label: "Draft VIP & support replies" },
            ]
          : [{ id: ruleId, label: "Running selected workflow" }];
      setPipelineSteps(labels.map((step) => ({ ...step, status: "pending", detail: "Waiting" })));

      for (let index = 0; index < labels.length; index += 1) {
        setPipelineSteps((current) =>
          current.map((step, stepIndex) =>
            stepIndex === index ? { ...step, status: "running", detail: "In progress" } : step,
          ),
        );
        await new Promise((resolve) => setTimeout(resolve, 350));
      }

      const res = await fetch("/api/automations/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...snapshot(), ruleId }),
      });
      const json = (await res.json()) as {
        steps: PipelineStep[];
        messages: MailMessage[];
        digest: DigestBrief | null;
        activity: ActivityEntry[];
        automatedActions: number;
        drafts: SavedDraft[];
      };
      setPipelineSteps(json.steps);
      const nextAutomations = automations.map((rule) =>
        ruleId === "all" || rule.id === ruleId ? { ...rule, lastRunAt: new Date().toISOString() } : rule,
      );
      const next: DemoState = {
        messages: json.messages,
        automations: nextAutomations,
        activity: [...json.activity, ...activity],
        digest: json.digest ?? digest,
        drafts: [...(json.drafts ?? []), ...drafts],
        automatedActionsToday: automatedActionsToday + json.automatedActions,
      };
      if (status?.mode === "demo") persist(next);
      setMessages(next.messages);
      setAutomations(next.automations);
      setActivity(next.activity);
      setDigestState(next.digest);
      setDrafts(next.drafts);
      setAutomatedActionsToday(next.automatedActionsToday);
      setPipelineRunning(false);
      notify("Automation run complete");
    },
    [snapshot, automations, activity, digest, drafts, automatedActionsToday, status?.mode, notify],
  );

  const toggleAutomation = useCallback(
    (id: AutomationId) => {
      const nextRules = automations.map((rule) => (rule.id === id ? { ...rule, enabled: !rule.enabled } : rule));
      setAutomations(nextRules);
      if (status?.mode !== "live") persist({ ...snapshot(), automations: nextRules });
    },
    [automations, snapshot, status?.mode],
  );

  const updateAutomationConfig = useCallback(
    (id: AutomationId, key: string, value: string | number | boolean) => {
      const nextRules = automations.map((rule) =>
        rule.id === id ? { ...rule, config: { ...rule.config, [key]: value } } : rule,
      );
      setAutomations(nextRules);
      if (status?.mode !== "live") persist({ ...snapshot(), automations: nextRules });
    },
    [automations, snapshot, status?.mode],
  );

  const setDigest = useCallback(
    (nextDigest: DigestBrief | null) => {
      setDigestState(nextDigest);
      if (status?.mode !== "live") persist({ ...snapshot(), digest: nextDigest });
    },
    [snapshot, status?.mode],
  );

  const saveDraft = useCallback(
    (draft: SavedDraft) => {
      const nextDrafts = [draft, ...drafts];
      setDrafts(nextDrafts);
      if (status?.mode !== "live") persist({ ...snapshot(), drafts: nextDrafts });
    },
    [drafts, snapshot, status?.mode],
  );

  const resetDemo = useCallback(async () => {
    localStorage.removeItem(DEMO_STORAGE_KEY);
    applyDemoState(createDemoState());
    notify("Demo mailbox reset");
  }, [applyDemoState, notify]);

  const value = useMemo<MailContextValue>(
    () => ({
      ready,
      status,
      messages,
      automations,
      activity,
      digest,
      drafts,
      automatedActionsToday,
      selectedId,
      toasts,
      pipelineSteps,
      pipelineRunning,
      setSelectedId,
      refresh,
      runAction,
      deleteSpam,
      runAutomations,
      toggleAutomation,
      updateAutomationConfig,
      setDigest,
      saveDraft,
      resetDemo,
      notify,
    }),
    [
      ready,
      status,
      messages,
      automations,
      activity,
      digest,
      drafts,
      automatedActionsToday,
      selectedId,
      toasts,
      pipelineSteps,
      pipelineRunning,
      refresh,
      runAction,
      deleteSpam,
      runAutomations,
      toggleAutomation,
      updateAutomationConfig,
      setDigest,
      saveDraft,
      resetDemo,
      notify,
    ],
  );

  return <MailContext.Provider value={value}>{children}</MailContext.Provider>;
}

export function useMail() {
  const context = useContext(MailContext);
  if (!context) throw new Error("useMail must be used within MailProvider");
  return context;
}
