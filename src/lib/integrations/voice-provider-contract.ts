/**
 * Provider-independent contracts for a future server-only implementation.
 * This module has no transport, credentials, clients, provider adapters or routes.
 * The browser demo deliberately does not use these contracts to execute calls.
 */
export type VoiceDirection = "inbound" | "outbound";
export type ProviderCallStatus = "queued" | "ringing" | "in_progress" | "completed" | "no_answer" | "failed" | "cancelled";

export interface VoiceConsentRecord {
  id: string;
  accountId: string;
  recipientRef: string;
  direction: VoiceDirection;
  purpose: string;
  grantedAt: string;
  expiresAt: string;
  revokedAt: string | null;
}

export interface VoiceDispatchPlan {
  accountId: string;
  recipientRef: string; // Opaque secure CRM reference, not a phone number in client code
  purpose: string;
  direction: VoiceDirection;
  idempotencyKey: string;
}

/** All fields must be retrieved from authoritative server-side records, never a browser. */
export interface LiveVoiceReadiness {
  liveActivationApproved: boolean;
  providerVerified: boolean;
  lawfulRouteVerified: boolean;
  operatorApproved: boolean;
  spendAuthorized: boolean;
  killSwitchOff: boolean;
  preferencesPermit: boolean;
  consent: VoiceConsentRecord | null;
}

export function dispatchReadiness(plan: VoiceDispatchPlan, readiness: LiveVoiceReadiness, now: number): { eligible: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!readiness.liveActivationApproved) reasons.push("Live activation not approved");
  if (!readiness.providerVerified) reasons.push("Provider route not verified");
  if (!readiness.lawfulRouteVerified) reasons.push("Compliance review not completed");
  if (!readiness.operatorApproved) reasons.push("Human dispatch approval missing");
  if (!readiness.spendAuthorized) reasons.push("Budget not approved or exhausted");
  if (!readiness.killSwitchOff) reasons.push("Live kill switch active");
  if (!readiness.preferencesPermit) reasons.push("Recipient preference does not permit this action");
  if (!plan.accountId || !plan.recipientRef || !plan.purpose.trim() || !plan.idempotencyKey.trim()) reasons.push("Incomplete dispatch plan");

  const consent = readiness.consent;
  const grant = consent ? Date.parse(consent.grantedAt) : NaN;
  const expiry = consent ? Date.parse(consent.expiresAt) : NaN;
  if (!consent || !consent.id || consent.accountId !== plan.accountId || consent.recipientRef !== plan.recipientRef ||
      consent.direction !== plan.direction || consent.purpose !== plan.purpose ||
      consent.revokedAt !== null || !Number.isFinite(grant) || !Number.isFinite(expiry) ||
      !Number.isFinite(now) || grant > now || expiry <= now) reasons.push("Matching active purpose-specific consent missing");
  return { eligible: reasons.length === 0, reasons };
}

/** Normalized provider event. Adapters must verify signatures on raw request bytes before mapping. */
export interface VoiceEvent {
  provider: string;
  providerAccountId: string;
  providerEventId: string;
  providerCallId: string;
  direction: VoiceDirection;
  status: ProviderCallStatus;
  occurredAt: string;
}

export interface VerifiedProviderCall {
  providerCallId: string;
  status: ProviderCallStatus;
}

/**
 * Future trusted server adapter port. Each implementation must resolve secure recipientRef
 * within the authorized account, apply authoritative readiness immediately before dispatch,
 * verify provider webhooks, validate event fields, and avoid duplicate state transitions.
 * No implementation is supplied; this project cannot execute actual provider calls.
 */
export interface VoiceTransportAdapter {
  startOutbound(plan: VoiceDispatchPlan & { direction: "outbound" }): Promise<VerifiedProviderCall>;
  verifyAndNormalizeInbound(rawBody: Uint8Array, headers: Readonly<Record<string, string>>): Promise<VoiceEvent>;
  terminate(providerCallId: string, accountId: string, idempotencyKey: string): Promise<void>;
}
