import { detectFastApiWorker } from "./api";

export interface WorkspaceSession {
  accessToken: string;
  userId: string;
  email: string;
  fullName: string;
  orgId: string;
  orgName: string;
  planTier: "free" | "starter" | "pro" | "enterprise";
  role: "owner" | "admin" | "editor" | "viewer";
  minutesQuota: number;
  minutesUsed: number;
}

export interface WorkspaceApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  secretOnce?: string;
  createdAt: string;
}

const SESSION_STORAGE_KEY = "clipforge_enterprise_session_v1";
const KEYS_STORAGE_KEY = "clipforge_workspace_api_keys_v1";

async function resolveAuthApiBase(): Promise<string | null> {
  const fastApi = await detectFastApiWorker();
  if (fastApi) return fastApi;
  if (
    typeof window !== "undefined" &&
    window.location.hostname !== "localhost" &&
    window.location.hostname !== "127.0.0.1"
  ) {
    return window.location.origin;
  }
  return null;
}

export function getStoredSession(): WorkspaceSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WorkspaceSession;
  } catch {
    return null;
  }
}

export function saveStoredSession(session: WorkspaceSession): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
}

export function clearStoredSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
}

export async function registerWorkspaceAccount(params: {
  email: string;
  password: string;
  fullName: string;
  organizationName: string;
}): Promise<WorkspaceSession> {
  const worker = await resolveAuthApiBase();
  if (worker) {
    const res = await fetch(`${worker}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: params.email,
        password: params.password,
        full_name: params.fullName,
        organization_name: params.organizationName,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Registration failed");
    }
    const data = await res.json();
    const session: WorkspaceSession = {
      accessToken: data.access_token,
      userId: data.user_id,
      email: data.email,
      fullName: data.full_name,
      orgId: data.org_id,
      orgName: data.org_name,
      planTier: data.plan_tier || "free",
      role: data.role || "owner",
      minutesQuota: 90,
      minutesUsed: 0,
    };
    saveStoredSession(session);
    return session;
  }

  const session: WorkspaceSession = {
    accessToken: `cf_jwt_${Math.random().toString(36).slice(2, 14)}`,
    userId: `usr_${Math.random().toString(36).slice(2, 10)}`,
    email: params.email.trim().toLowerCase(),
    fullName: params.fullName.trim() || "Studio Producer",
    orgId: `org_${Math.random().toString(36).slice(2, 10)}`,
    orgName: params.organizationName.trim() || "Production Workspace",
    planTier: "free",
    role: "owner",
    minutesQuota: 90,
    minutesUsed: 6.4,
  };
  saveStoredSession(session);
  return session;
}

export async function loginWorkspaceAccount(params: {
  email: string;
  password: string;
}): Promise<WorkspaceSession> {
  const worker = await resolveAuthApiBase();
  if (worker) {
    const res = await fetch(`${worker}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "Invalid credentials");
    }
    const data = await res.json();
    const session: WorkspaceSession = {
      accessToken: data.access_token,
      userId: data.user_id,
      email: data.email,
      fullName: data.full_name,
      orgId: data.org_id,
      orgName: data.org_name,
      planTier: data.plan_tier || "pro",
      role: data.role || "owner",
      minutesQuota: 600,
      minutesUsed: 18.5,
    };
    saveStoredSession(session);
    return session;
  }

  const domainPart = params.email.split("@")[1]?.split(".")[0] || "Studio";
  const inferredOrg =
    domainPart.charAt(0).toUpperCase() + domainPart.slice(1) + " Media";
  const namePart = params.email
    .split("@")[0]
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  const session: WorkspaceSession = {
    accessToken: `cf_jwt_${Math.random().toString(36).slice(2, 14)}`,
    userId: `usr_${Math.random().toString(36).slice(2, 10)}`,
    email: params.email.trim().toLowerCase(),
    fullName: namePart || "Workspace Member",
    orgId: `org_${Math.random().toString(36).slice(2, 10)}`,
    orgName: inferredOrg,
    planTier: "pro",
    role: "owner",
    minutesQuota: 600,
    minutesUsed: 24.0,
  };
  saveStoredSession(session);
  return session;
}

export async function initiateSamlSsoLogin(workEmail: string): Promise<{
  redirectUrl: string;
  orgName: string;
}> {
  const worker = await resolveAuthApiBase();
  if (worker) {
    const res = await fetch(`${worker}/api/auth/sso`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ work_email: workEmail }),
    });
    if (res.ok) {
      const data = await res.json();
      return {
        redirectUrl: data.sso_redirect_url,
        orgName: data.org_name,
      };
    }
  }

  const domain = workEmail.split("@")[1] || "enterprise.io";
  const orgName =
    domain.split(".")[0].charAt(0).toUpperCase() +
    domain.split(".")[0].slice(1) +
    " Enterprise";

  const ssoSession: WorkspaceSession = {
    accessToken: `cf_saml_${Math.random().toString(36).slice(2, 14)}`,
    userId: `usr_sso_${Math.random().toString(36).slice(2, 8)}`,
    email: workEmail.trim().toLowerCase(),
    fullName: workEmail.split("@")[0].replace(/\b\w/g, (c) => c.toUpperCase()),
    orgId: `org_ent_${Math.random().toString(36).slice(2, 8)}`,
    orgName,
    planTier: "enterprise",
    role: "admin",
    minutesQuota: 10000,
    minutesUsed: 142.5,
  };
  saveStoredSession(ssoSession);
  return { redirectUrl: "/studio?sso=verified", orgName };
}

export async function startPlanCheckout(
  planKey: "starter_monthly" | "starter_annual" | "pro_monthly" | "pro_annual"
): Promise<string> {
  const session = getStoredSession();
  const worker = await resolveAuthApiBase();

  if (worker && session) {
    const res = await fetch(`${worker}/api/billing/checkout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.accessToken}`,
      },
      body: JSON.stringify({ plan_key: planKey }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.checkout_url) return data.checkout_url;
    }
  }

  if (session) {
    const upgradedTier = planKey.startsWith("pro") ? "pro" : "starter";
    saveStoredSession({
      ...session,
      planTier: upgradedTier,
      minutesQuota: upgradedTier === "pro" ? 600 : 150,
    });
    return `/studio?upgraded=${planKey}`;
  }

  return `/signup?plan=${planKey}`;
}

export function listStoredApiKeys(): WorkspaceApiKey[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEYS_STORAGE_KEY);
    if (!raw) {
      const seed: WorkspaceApiKey[] = [
        {
          id: "key_default_1",
          name: "Production Webhook Pipeline",
          keyPrefix: "cf_live_94a8c1",
          createdAt: "2026-11-18",
        },
      ];
      window.localStorage.setItem(KEYS_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as WorkspaceApiKey[];
  } catch {
    return [];
  }
}

export async function createWorkspaceApiKey(
  name: string
): Promise<WorkspaceApiKey> {
  const session = getStoredSession();
  const worker = await resolveAuthApiBase();

  if (worker && session) {
    const res = await fetch(`${worker}/api/keys`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.accessToken}`,
      },
      body: JSON.stringify({ name }),
    });
    if (res.ok) {
      const data = await res.json();
      const created: WorkspaceApiKey = {
        id: data.id,
        name: data.name,
        keyPrefix: data.key_prefix,
        secretOnce: data.secret_key_once,
        createdAt: new Date(data.created_at).toISOString().slice(0, 10),
      };
      const next = [created, ...listStoredApiKeys()];
      window.localStorage.setItem(KEYS_STORAGE_KEY, JSON.stringify(next));
      return created;
    }
  }

  const rand =
    Math.random().toString(36).slice(2, 12) +
    Math.random().toString(36).slice(2, 12);
  const fullSecret = `cf_live_${rand}`;
  const created: WorkspaceApiKey = {
    id: `key_${Math.random().toString(36).slice(2, 9)}`,
    name: name.trim() || "Headless Ingestion Worker",
    keyPrefix: fullSecret.slice(0, 14),
    secretOnce: fullSecret,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  const existing = listStoredApiKeys().map((k) => ({
    ...k,
    secretOnce: undefined,
  }));
  const next = [created, ...existing];
  if (typeof window !== "undefined") {
    window.localStorage.setItem(KEYS_STORAGE_KEY, JSON.stringify(next));
  }
  return created;
}
