import { createCloudShareSalesEnvironmentModule } from "@/integrations/cloudshare/environment-observation";
import { createCloudShareEnvironmentController } from "@/integrations/cloudshare/environment-controller";
import { createPrismaSalesCancellationStore } from "@/persistence/prisma-sales-session-cancellation";
import { handleCancelSalesDemoSession, salesCancellationResult } from "@/api/sales-demo-session-cancellation";
import { handleRefreshSalesParticipantEligibility } from "@/api/sales-session-participants";
import { createPrismaItemRepository } from "@/persistence/prisma-item-repository";
import { createCloudShareSalesEnvironmentSource } from "@/integrations/cloudshare/sales-environment";
import { handleExtendSalesParticipants, salesParticipantExtensionResult, type SalesParticipantExtensionRequest } from "@/api/sales-participant-extension";
import { createPrismaSalesParticipantExtensionCommandStore } from "@/persistence/prisma-sales-participant-extension-command";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { loadConfig, secretValues, type Config } from "@/config";
import { createLogger, type Logger } from "@/observability/logger";
import {
  createHeartbeatRepository,
  type HeartbeatRepository,
} from "@/persistence/heartbeat-repository";
import {
  createPortalAuthenticator,
  hashPassword,
  type PortalAuthenticator,
  type PortalSessionStore,
} from "@/auth";
import { createInMemoryEventBus, type IntegrationEventBus } from "@/domain/event-bus";
import { createCloudShareDiagnosticObserver, createCloudShareWorkflowObserver, composeCloudShareObservers, composeCanonicalObserver, type CloudShareClient, type CloudShareMode } from "@/integrations/cloudshare";
import { createCloudShareIntegrationForConnection } from "@/integrations/cloudshare";
import {
  createCloudShareEnvironmentSimulator,
  type CloudShareEnvironmentSimulator,
} from "@/integrations/cloudshare/environment-simulator";
import { withLocalCohortRateLimitQaFixture } from "@/integrations/cloudshare/local-rate-limit-qa-fixture";
import { createInMemoryWebhookIdempotencyStore } from "@/persistence/webhook-idempotency-store";
import {
  createHeartbeatAutoSuspend,
  type HeartbeatAutoSuspend,
} from "@/domain/heartbeat-auto-suspend";
import { runHeartbeatAutoSuspend } from "@/api/suspend-resume";
import { reconcileEndingSalesTrialOfferings } from "@/api/sales-trial-ending-reconciliation";
import { createExamClock, type ExamClock } from "@/domain/exam-clock";
import { createPrismaAuditRepository } from "@/persistence/audit-repository";
import { createInMemoryResourceRepository } from "@/persistence/resource-repository";
import { createInMemoryEventLogRepository } from "@/persistence/event-log-repository";
import { createPrismaDiagnosticLogRepository } from "@/persistence/diagnostic-log-repository";
import {
  createDiagnosticRecorder,
  type DiagnosticLogRepository,
  type DiagnosticRecorder,
} from "@/domain/diagnostic-log";
import { createInMemoryExamAuthoringCacheRepository } from "@/persistence/exam-authoring-cache-repository";
import { createPrismaExamCatalogRepository } from "@/persistence/prisma-exam-catalog-repository";
import { createPrismaCohortExamSessionRepository } from "@/persistence/prisma-cohort-exam-session-repository";
import { createPrismaCohortMonitoringObservationRepository } from "@/persistence/prisma-cohort-monitoring-observation-repository";
import { createPrismaExamAttemptRepository } from "@/persistence/prisma-exam-attempt-repository";
import { createPrismaLabLaunchRepository } from "@/persistence/prisma-lab-launch-repository";
import { createPrismaSalesTrialEnrollmentRepository } from "@/persistence/prisma-sales-trial-enrollment-repository";
import { createPrismaInvitationStore } from "@/persistence/prisma-sales-participant-invitation-ledger";
import type { SalesParticipantWorkspace } from "@/domain/sales-participant-workspace";
import { createSalesParticipantWorkspace } from "@/application/sales-session-participants";
import { createPrismaSalesParticipantWorkspaceReader } from "@/persistence/prisma-sales-participant-workspace-reader";
import { createPrismaSalesDemoSessionRepository } from "@/persistence/prisma-sales-demo-session-repository";
import { createPrismaSalesRecordRepository } from "@/persistence/prisma-sales-record-repository";
import { createPrismaSalesSessionParticipantRepository } from "@/persistence/prisma-sales-session-participant-repository";
import { createPrismaSalesParticipantAddCommandStore } from "@/persistence/prisma-sales-participant-add-command";
import { createCloudShareSalesDelivery } from "@/integrations/cloudshare/sales-delivery";
import type { SalesTrialEnrollmentRepository } from "@/domain/sales-trial-enrollment";
import { createPrismaAdminMonitoringAttemptRepository } from "@/persistence/prisma-admin-monitoring-attempt-repository";
import { createPrismaAdminCandidateRepository } from "@/persistence/prisma-admin-candidate-repository";
import { createPrismaEnvironmentRepository } from "@/persistence/prisma-environment-repository";
import { createPrismaExamClockRepository } from "@/persistence/prisma-exam-clock-repository";
import {
  createPortalSessionStore,
  createPortalUserRepository,
  type PortalUserRepository,
} from "@/persistence/portal-auth-repository";
import { createCloudShareConnectionRepository } from "@/persistence/cloudshare-connection-repository";
import { applyPortalSeed } from "@/config/portal-seeding";
import type { ScoreRetrievalProvider } from "@/domain/score-result";
import type { ExamAttemptRepository } from "@/domain/exam-attempt";
import type { LabLaunchRepository } from "@/domain/lab-launch";
import type { EnvironmentController, EnvironmentRepository, EnvironmentStateSource } from "@/domain/environment";
import type { WebhookIdempotencyStore } from "@/domain/webhook";
import type { AuditRepository } from "@/domain/audit-trail";
import type { ResourceRepository } from "@/domain/resource-sync";
import type { EventLogRepository } from "@/domain/event-log";
import type {
  CloudShareClientFactory,
  CloudShareClientObservationOptions,
  CloudShareConnectionRecord,
  CloudShareConnectionRepository,
} from "@/domain/cloudshare-connection";
import type { AdminMonitoringAttemptRepository } from "@/domain/admin-monitoring";
import type { AdminCandidateRepository } from "@/domain/admin-candidates";
import type { AdminExamAttemptDiagnosticContextRepository } from "@/domain/admin-exam-attempt-diagnostics";
import type { ExamRepository } from "@/domain/exam-catalog";
import type { CohortExamSessionRepository } from "@/domain/cohort-exam-session";
import type { CohortMonitoringObservationRepository } from "@/domain/cohort-monitoring-observation";
import type { ExamAuthoringCacheRepository } from "@/persistence/exam-authoring-cache-repository";
import { createSecretBox } from "@/security/secret-box";
import { createPrismaAdminExamAttemptDiagnosticContextRepository } from "@/persistence/prisma-admin-exam-attempt-diagnostic-context-repository";
import type { AdminCandidateServices } from "@/api/admin-candidates";
import type { AdminCohortExamSessionServices } from "@/api/admin-cohort-exam-sessions";
import type { AdminExamAuthoringServices } from "@/api/admin-exams";
import type { CandidateRegistrationServices } from "@/api/candidate-portal";
import type { CandidateSuspendResumeServices } from "@/api/candidate-suspend-resume-route";
import type {
  PortalLoginServices,
  PortalLogoutServices,
  PortalSessionServices,
} from "@/api/portal-auth";
import type { PortalSessionDeps } from "@/auth/portal-session";
import type { SalesTrialPortalLoginDeps } from "@/api/sales-trial-portal";

/**
 * Composition root. The framework-agnostic modules are pure and dependency-free;
 * this is the one place that loads real config (failing fast at boot), constructs
 * the Prisma client and logger, and exposes them to the Next.js route handlers.
 *
 * A single set of instances is reused across requests to avoid exhausting the
 * SQLite connection pool during development hot-reloads.
 */

export type FeatureModuleInputs =
  & PortalSessionDeps
  & PortalLoginServices
  & PortalLogoutServices
  & CandidateRegistrationServices
  & AdminCandidateServices
  & AdminExamAuthoringServices
  & AdminCohortExamSessionServices
  & CandidateSuspendResumeServices
  & { readonly portalSessions: PortalSessionStore };

export interface FeatureModules {
  readonly portal: {
    readonly session: PortalSessionDeps & PortalSessionServices;
    readonly login: PortalLoginServices;
    readonly logout: PortalLogoutServices;
  };
  readonly salesTrial: {
    readonly login: SalesTrialPortalLoginDeps;
  };
  readonly registration: CandidateRegistrationServices;
  readonly adminCandidates: AdminCandidateServices;
  readonly adminExamAuthoring: AdminExamAuthoringServices;
  readonly adminCohortExamSessions: AdminCohortExamSessionServices;
  readonly candidateSuspendResume: CandidateSuspendResumeServices;
}

/** The production factory seam; dependencies stay injectable for policy tests. */
export function createCloudShareClientFactory(input: {
  readonly diagnostics: DiagnosticRecorder;
  readonly mode: CloudShareMode;
  readonly trace?: Parameters<typeof createCloudShareIntegrationForConnection>[0]["trace"];
  readonly createIntegration?: typeof createCloudShareIntegrationForConnection;
  readonly decorateClient?: (client: CloudShareClient) => CloudShareClient;
  readonly newCorrelationId?: () => string;
}): CloudShareClientFactory {
  const createIntegration = input.createIntegration ?? createCloudShareIntegrationForConnection;
  const decorateClient = input.decorateClient ?? withLocalCohortRateLimitQaFixture;
  const newCorrelationId = input.newCorrelationId ?? randomUUID;
  return {
    forConnection(connection: CloudShareConnectionRecord, options: CloudShareClientObservationOptions | undefined): CloudShareClient {
      if (!options) throw new Error("CloudShare client construction requires an explicit observation scope.");
      const defaultObserver = createCloudShareDiagnosticObserver({
        diagnostics: input.diagnostics,
        customerId: connection.customerId,
        correlationId: newCorrelationId(),
      });
      const workflowObserver = options.scope === "workflow"
        ? createCloudShareWorkflowObserver({ diagnostics: input.diagnostics, customerId: connection.customerId, ...options.workflow })
        : undefined;
      // When a workflow has authoritative identity, its fallback must retain
      // that same correlation, actor, and subject. Customer-only identity is
      // reserved for genuinely unscoped calls.
      const canonicalFallback = workflowObserver
        ? createCloudShareWorkflowObserver({
            diagnostics: { ...input.diagnostics, recordCanonical: input.diagnostics.record },
            customerId: connection.customerId,
            ...((options as Extract<CloudShareClientObservationOptions, { readonly scope: "workflow" }>).workflow),
          })
          : options.scope === "custom_observer"
          ? createCloudShareWorkflowObserver({ diagnostics: { ...input.diagnostics, recordCanonical: input.diagnostics.record }, customerId: connection.customerId, actor: options.actor, subject: options.subject, correlationId: options.correlationId, source: options.source ?? "cloudshare-integration", externalIds: options.externalIds, candidateEmail: options.candidateEmail })
          : defaultObserver;
      return decorateClient(createIntegration({
        mode: input.mode,
        trace: input.trace,
        observer: {
          // A workflow observer is the canonical transport capture when an
          // authoritative workflow exists. Keep the mandatory Customer
          // fallback for unscoped calls, but never persist the same exchange
          // once as a workflow row and again as an unrelated default row.
          onRequest: workflowObserver ? composeCloudShareObservers(composeCanonicalObserver(workflowObserver.onRequest, canonicalFallback.onRequest), options.onRequest) : composeCanonicalObserver(options.onRequest, canonicalFallback.onRequest),
          onAcquisition: workflowObserver ? composeCloudShareObservers(composeCanonicalObserver(workflowObserver.onAcquisition, canonicalFallback.onAcquisition), options.onAcquisition) : composeCanonicalObserver(options.onAcquisition, canonicalFallback.onAcquisition),
        },
        ...(options.scope === "workflow" && options.workflow.sequenceAllocator ? { attemptStartAllocator: options.workflow.sequenceAllocator } : options.scope === "custom_observer" && options.sequenceAllocator ? { attemptStartAllocator: options.sequenceAllocator } : {}),
        connection: {
          customerId: connection.customerId,
          apiId: connection.apiId,
          apiKey: connection.apiKey,
          webhookSecret: connection.webhookSecret,
        },
      }));
    },
  };
}

export function createFeatureModules(services: FeatureModuleInputs): FeatureModules {
  return {
    portal: {
      session: {
        portalAuth: services.portalAuth,
        ensurePortalSeeded: services.ensurePortalSeeded,
      },
      login: {
        portalAuth: services.portalAuth,
        diagnosticRecorder: services.diagnosticRecorder,
        portalUsers: services.portalUsers,
        audit: services.audit,
      },
      logout: {
        portalAuth: services.portalAuth,
        diagnosticRecorder: services.diagnosticRecorder,
        environmentController: services.environmentController,
        environmentSource: services.environmentSource,
        examClock: services.examClock,
        exams: services.exams,
        examAttempts: services.examAttempts,
        labLaunches: services.labLaunches,
        logger: services.logger,
        eventLog: services.eventLog,
        cloudshareConnections: services.cloudshareConnections,
        cloudshareClientFactory: services.cloudshareClientFactory,
        heartbeatAutoSuspend: services.heartbeatAutoSuspend,
        audit: services.audit,
      },
    },
    salesTrial: {
      login: {
        users: services.portalUsers,
        sessions: services.portalSessions,
        diagnostics: services.diagnosticRecorder,
        audit: services.audit,
      },
    },
    registration: {
      portalUsers: services.portalUsers,
      logger: services.logger,
      diagnosticRecorder: services.diagnosticRecorder,
    },
    adminCandidates: {
      adminCandidates: services.adminCandidates,
      diagnostics: services.diagnostics,
      logger: services.logger,
    },
    adminExamAuthoring: {
      cloudshareConnections: services.cloudshareConnections,
      cloudshareClientFactory: services.cloudshareClientFactory,
      examAuthoringCache: services.examAuthoringCache,
      diagnosticRecorder: services.diagnosticRecorder,
      logger: services.logger,
    },
    adminCohortExamSessions: {
      exams: services.exams,
      cohortExamSessions: services.cohortExamSessions,
      diagnosticRecorder: services.diagnosticRecorder,
      audit: services.audit,
      cloudshareConnections: services.cloudshareConnections,
      cloudshareClientFactory: services.cloudshareClientFactory,
      logger: services.logger,
    },
    candidateSuspendResume: {
      environmentSource: services.environmentSource,
      environmentController: services.environmentController,
      examAttempts: services.examAttempts,
      labLaunches: services.labLaunches,
      examClock: services.examClock,
      exams: services.exams,
      logger: services.logger,
      heartbeatAutoSuspend: services.heartbeatAutoSuspend,
      audit: services.audit,
      eventLog: services.eventLog,
      cloudshareConnections: services.cloudshareConnections,
      cloudshareClientFactory: services.cloudshareClientFactory,
      diagnosticRecorder: services.diagnosticRecorder,
    },
  };
}

export function isReusableFeatureModules(value: unknown): value is FeatureModules {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const modules = value as Partial<FeatureModules>;
  return (
    hasModuleProperties(modules.portal?.session, ["portalAuth", "ensurePortalSeeded"]) &&
    hasModuleProperties(modules.portal?.login, ["portalAuth", "portalUsers", "diagnosticRecorder", "audit"]) &&
    hasModuleProperties(modules.portal?.logout, [
      "portalAuth",
      "diagnosticRecorder",
      "environmentController",
      "environmentSource",
      "examClock",
      "exams",
      "examAttempts",
      "labLaunches",
      "logger",
      "eventLog",
      "cloudshareConnections",
      "cloudshareClientFactory",
      "heartbeatAutoSuspend",
      "audit",
    ]) &&
    hasModuleProperties(modules.salesTrial?.login, ["users", "sessions", "diagnostics", "audit"]) &&
    hasModuleProperties(modules.registration, ["portalUsers", "logger", "diagnosticRecorder"]) &&
    hasModuleProperties(modules.adminCandidates, ["adminCandidates", "diagnostics", "logger"]) &&
    hasModuleProperties(modules.adminExamAuthoring, [
      "cloudshareConnections",
      "cloudshareClientFactory",
      "examAuthoringCache",
      "diagnosticRecorder",
      "logger",
    ]) &&
    hasModuleProperties(modules.adminCohortExamSessions, [
      "exams",
      "cohortExamSessions",
      "diagnosticRecorder",
      "audit",
      "cloudshareConnections",
      "cloudshareClientFactory",
      "logger",
    ]) &&
    hasModuleProperties(modules.candidateSuspendResume, [
      "environmentSource",
      "environmentController",
      "examAttempts",
      "labLaunches",
      "examClock",
      "exams",
      "logger",
      "heartbeatAutoSuspend",
      "audit",
      "eventLog",
      "cloudshareConnections",
      "cloudshareClientFactory",
      "diagnosticRecorder",
    ])
  );
}

function hasModuleProperties(value: unknown, properties: readonly string[]): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    properties.every((property) => property in value)
  );
}

export interface Services {
  config: Config;
  logger: Logger;
  prisma: PrismaClient;
  heartbeats: HeartbeatRepository;
  portalAuth: PortalAuthenticator;
  portalUsers: PortalUserRepository;
  portalSessions: PortalSessionStore;
  examClock: ExamClock;
  examAttempts: ExamAttemptRepository;
  events: IntegrationEventBus;
  labLaunches: LabLaunchRepository;
  // Webhook receiver & polling source-of-truth (Slice 6).
  environments: EnvironmentRepository;
  /** Authoritative `GET environment` poll: the simulator in demo mode, CloudShare in live mode. */
  environmentSource: EnvironmentStateSource;
  /** Suspend/resume commands: the simulator in demo mode, the live controller in production. */
  environmentController: EnvironmentController;
  /** Present only in demo/fixture mode — the in-memory CloudShare stand-in that emits webhooks. */
  environmentSimulator: CloudShareEnvironmentSimulator | null;
  webhookIdempotency: WebhookIdempotencyStore;
  /** Tracks client heartbeats and auto-suspends inactive lab sessions. */
  heartbeatAutoSuspend: HeartbeatAutoSuspend;
  /** Retrieves per-participant Guided Journey progress from CloudShare. */
  scoreRetriever: ScoreRetrievalProvider;
  /** Audit trail — one record per significant portal action. */
  audit: AuditRepository;
  /** CloudShare resource ID↔name mappings, populated by the admin sync endpoint. */
  resources: ResourceRepository;
  /** All integration events received/emitted during this server instance's lifetime. */
  eventLog: EventLogRepository;
  /** Typed, append-only diagnostic log — the Support read model (ADR-004). */
  diagnostics: DiagnosticLogRepository;
  salesTrialEnrollments: SalesTrialEnrollmentRepository;
  salesParticipantWorkspace: SalesParticipantWorkspace;
  salesSessionCancellation: { submit(request: SalesParticipantExtensionRequest): ReturnType<typeof handleCancelSalesDemoSession>; latest(customerId: string, sessionId: string): Promise<ReturnType<typeof salesCancellationResult> | null> };
  salesParticipantExtension: { refresh(request: Omit<SalesParticipantExtensionRequest, "body">): ReturnType<typeof handleRefreshSalesParticipantEligibility>; submit(request: SalesParticipantExtensionRequest): ReturnType<typeof handleExtendSalesParticipants>; latest(customerId: string, sessionId: string): Promise<ReturnType<typeof salesParticipantExtensionResult> | null> };
  /** Redaction-applying write seam every instrumented flow records through. */
  diagnosticRecorder: DiagnosticRecorder;
  adminMonitoringAttempts: AdminMonitoringAttemptRepository;
  adminCandidates: AdminCandidateRepository;
  adminExamAttemptDiagnosticContexts: AdminExamAttemptDiagnosticContextRepository;
  exams: ExamRepository;
  cohortExamSessions: CohortExamSessionRepository;
  cohortMonitoringObservations: CohortMonitoringObservationRepository;
  examAuthoringCache: ExamAuthoringCacheRepository;
  cloudshareConnections: CloudShareConnectionRepository;
  cloudshareClientFactory: CloudShareClientFactory;
  ensurePortalSeeded(): Promise<void>;
  featureModules: FeatureModules;
  dispose(): void;
}

const globalForServices = globalThis as unknown as {
  __portalServices?: Services;
};

export function getServices(): Services {
  if (globalForServices.__portalServices) {
    if (isReusableServices(globalForServices.__portalServices)) {
      return globalForServices.__portalServices;
    }

    // Next dev hot-reload can preserve the global singleton while module shapes
    // change. If a required service method is missing, discard the stale instance
    // instead of mixing new route code with old dependency objects.
    disposeStaleServices(globalForServices.__portalServices);
    globalForServices.__portalServices = undefined;
  }

  const config = loadConfig(process.env);
  const prisma = new PrismaClient();
  const diagnostics = createPrismaDiagnosticLogRepository(prisma);
  const salesTrialEnrollments = createPrismaSalesTrialEnrollmentRepository(prisma);
  const invitationStore = createPrismaInvitationStore(prisma);
  const logger = createLogger({
    secrets: secretValues(config),
    sink: (line: string) => {
      process.stdout.write(line + "\n");
    },
  });
  const diagnosticRecorder = createDiagnosticRecorder({
    repository: diagnostics,
    // Retained for compatibility with non-HTTP diagnostic text. Protected
    // CloudShare request/query and response bodies are deliberately preserved;
    // the recorder masks only actual request-header slots.
    secrets: secretValues(config),
    // Sensitive mode cannot bypass request-header masking.
    sensitiveMode: false,
    onError: (error) =>
      logger.error("diagnostic log append failed", {
        error: error instanceof Error ? error.message : String(error),
      }),
  });
  const traceCloudShare = (event: {
    readonly level: "info" | "warn";
    readonly message: string;
    readonly fields: Record<string, unknown>;
  }): void => {
    if (event.level === "warn") {
      logger.warn(event.message, event.fields);
      return;
    }
    logger.info(event.message, event.fields);
  };
  const heartbeats = createHeartbeatRepository(prisma);

  const portalUsers = createPortalUserRepository(prisma);
  const portalSessions = createPortalSessionStore(prisma);
  const portalAuth = createPortalAuthenticator({
    users: portalUsers,
    sessions: portalSessions,
  });
  const examAttempts = createPrismaExamAttemptRepository(prisma);
  const events = createInMemoryEventBus({
    onError: (error, event) =>
      logger.error("integration event handler failed", {
        eventType: event.type,
        error: error instanceof Error ? error.message : String(error),
      }),
  });

  // CloudShare lab launch. The transport (live fetch vs fixture replay) is chosen
  // by PORTAL_MODE; the provisioner and launch flow are identical either way.
  const cloudshareSecretBox = createSecretBox(
    Buffer.from(config.secrets.portalMasterKey, "base64"),
  );
  const labLaunches = createPrismaLabLaunchRepository(prisma, cloudshareSecretBox);

  // Webhook receiver & polling source-of-truth. In demo mode the simulator is BOTH
  // the webhook emitter, the authoritative poll target, AND the suspend/resume
  // command target — its emitted events, poll answers, and control commands all
  // share one in-memory truth. In live mode the poll and commands hit CloudShare.
  const environmentSimulator =
    config.runtime.mode === "fixture"
      ? createCloudShareEnvironmentSimulator({
          secret:
            config.seed.heliosCloudShareConnection?.webhookSecret ??
            config.secrets.webhookSecret,
        })
      : null;
  const environmentSource: EnvironmentStateSource = environmentSimulator ?? {
    getEnvironmentState: async () => { throw new Error("Customer-scoped CloudShare connection required"); },
  };
  const environmentController: EnvironmentController = environmentSimulator ?? {
    suspendEnvironment: async () => { throw new Error("Customer-scoped CloudShare connection required"); },
    resumeEnvironment: async () => { throw new Error("Customer-scoped CloudShare connection required"); },
    archiveEnvironment: async () => { throw new Error("Customer-scoped CloudShare connection required"); },
  };
  const environments = createPrismaEnvironmentRepository(prisma);
  const webhookIdempotency = createInMemoryWebhookIdempotencyStore();
  const examClock = createExamClock({
    clocks: createPrismaExamClockRepository(prisma),
  });
  const eventLog = createInMemoryEventLogRepository();

  const scoreRetriever = { getParticipantProgress: async () => { throw new Error("Customer-scoped CloudShare connection required"); } } as ScoreRetrievalProvider;

  const audit = createPrismaAuditRepository(prisma);
  const resources = createInMemoryResourceRepository();
  const exams = createPrismaExamCatalogRepository(prisma);
  const cohortExamSessions = createPrismaCohortExamSessionRepository(prisma);
  const cohortMonitoringObservations = createPrismaCohortMonitoringObservationRepository(prisma);
  const adminMonitoringAttempts = createPrismaAdminMonitoringAttemptRepository(prisma);
  const adminCandidates = createPrismaAdminCandidateRepository(prisma);
  const adminExamAttemptDiagnosticContexts =
    createPrismaAdminExamAttemptDiagnosticContextRepository(prisma);
  const examAuthoringCache = createInMemoryExamAuthoringCacheRepository();
  const cloudshareConnections = createCloudShareConnectionRepository(
    prisma,
    cloudshareSecretBox,
  );
  const cloudshareClientFactory = createCloudShareClientFactory({
    diagnostics: diagnosticRecorder,
    mode: config.runtime.mode,
    trace: traceCloudShare,
  });
  const cancellationCommands = createPrismaSalesCancellationStore(prisma);
  const salesSessionCancellation: Services["salesSessionCancellation"] = {
    submit: request => handleCancelSalesDemoSession({
      commands: cancellationCommands, sessions: createPrismaSalesDemoSessionRepository(prisma),
      participants: createPrismaSalesSessionParticipantRepository(prisma), records: createPrismaSalesRecordRepository(prisma), items: createPrismaItemRepository(prisma), connections: cloudshareConnections,
      provider: connection => {
        const client = cloudshareClientFactory.forConnection(connection, { scope: "workflow", workflow: { actor: request.actor, subject: { type: "sales_demo_session", id: request.sessionId }, source: "sales-session-cancellation", correlationId: (request.body as { commandId: string }).commandId } });
        return { delivery: createCloudShareSalesDelivery(client) as Required<ReturnType<typeof createCloudShareSalesDelivery>>, environments: createCloudShareSalesEnvironmentSource(client) as Required<ReturnType<typeof createCloudShareSalesEnvironmentSource>>, controller: createCloudShareEnvironmentController(client) };
      }, diagnostics: diagnosticRecorder, audit,
    }, request),
    latest: async (customerId, sessionId) => { const command = await cancellationCommands.latest(customerId, sessionId); return command ? salesCancellationResult(command) : null; },
  };
  const extensionCommands = createPrismaSalesParticipantExtensionCommandStore(prisma);
  const salesParticipantExtension: Services["salesParticipantExtension"] = {
    refresh: request => handleRefreshSalesParticipantEligibility({
      sessions: createPrismaSalesDemoSessionRepository(prisma), items: createPrismaItemRepository(prisma), records: createPrismaSalesRecordRepository(prisma), participants: createPrismaSalesSessionParticipantRepository(prisma), connections: cloudshareConnections,
      deliveryFactory: { forConnection: connection => createCloudShareSalesDelivery(cloudshareClientFactory.forConnection(connection, { scope: "customer_default", reason: "unanchored_support_read" })) },
      salesEnvironmentFactory: { forConnection: connection => createCloudShareSalesEnvironmentSource(cloudshareClientFactory.forConnection(connection, { scope: "customer_default", reason: "unanchored_support_read" })) },
      diagnostics: diagnosticRecorder, audit,
    }, request),
    submit: request => handleExtendSalesParticipants({
      commands: extensionCommands,
      sessions: createPrismaSalesDemoSessionRepository(prisma),
      participants: createPrismaSalesSessionParticipantRepository(prisma), records: createPrismaSalesRecordRepository(prisma), items: createPrismaItemRepository(prisma), connections: cloudshareConnections,
      provider: connection => { const client = cloudshareClientFactory.forConnection(connection, { scope: "workflow", workflow: { actor: request.actor, subject: { type: "sales_demo_session", id: request.sessionId }, source: "sales-participant-extension", correlationId: (request.body as { commandId: string }).commandId } }); return { delivery: createCloudShareSalesDelivery(client) as Required<ReturnType<typeof createCloudShareSalesDelivery>>, environments: createCloudShareSalesEnvironmentModule(client) as Required<ReturnType<typeof createCloudShareSalesEnvironmentModule>> }; },
      diagnostics: diagnosticRecorder, audit,
    }, request),
    latest: async (customerId, sessionId) => { const command = await extensionCommands.latest(customerId, sessionId); return command ? salesParticipantExtensionResult(command) : null; },
  };
  const salesParticipantWorkspace = createSalesParticipantWorkspace({
    reader: createPrismaSalesParticipantWorkspaceReader(prisma), invitationStore,
    sessions: createPrismaSalesDemoSessionRepository(prisma), records: createPrismaSalesRecordRepository(prisma), participants: createPrismaSalesSessionParticipantRepository(prisma), addCommandStore: createPrismaSalesParticipantAddCommandStore(prisma),
    connections: cloudshareConnections,
    deliveryFactory: { forConnection: (connection) => createCloudShareSalesDelivery(cloudshareClientFactory.forConnection(connection, { scope: "customer_default", reason: "unanchored_support_read" })) },
    diagnostics: diagnosticRecorder, diagnosticReader: diagnostics, audit,
  });

  // Heartbeat auto-suspend. The suspend function is pre-bound to the current
  // service instances so HeartbeatAutoSuspend stays free of framework concerns.
  const heartbeatAutoSuspend = createHeartbeatAutoSuspend({
    timeoutMs: config.runtime.heartbeatTimeoutMs,
    logger,
    suspendFn: (examAttemptId) =>
      runHeartbeatAutoSuspend(
        {
          controller: environmentController,
          source: environmentSource,
          timer: examClock,
          attempts: examAttempts,
          launches: labLaunches,
          logger,
          eventLog,
          connections: cloudshareConnections,
          cloudshare: cloudshareClientFactory,
          diagnostics: diagnosticRecorder,
          now: () => new Date(),
          sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
        },
        examAttemptId,
      ),
  });
  let salesTrialEndingInterval: ReturnType<typeof setInterval> | undefined;
  if (config.runtime.backgroundJobs === "enabled") {
    heartbeatAutoSuspend.start();
    let salesTrialEndingRunning = false;
    salesTrialEndingInterval = setInterval(() => {
      if (salesTrialEndingRunning) return;
      salesTrialEndingRunning = true;
      void reconcileEndingSalesTrialOfferings(services)
        .catch((error) => logger.warn("sales trial ending reconciliation failed", {
          error: error instanceof Error ? error.message : String(error),
        }))
        .finally(() => { salesTrialEndingRunning = false; });
    }, 5 * 60_000);
    salesTrialEndingInterval.unref();
  }

  let portalSeedPromise: Promise<void> | null = null;

  async function ensurePortalSeeded(): Promise<void> {
    const heliosAdmin = config.seed.heliosAdmin;
    const certalisSalesAdmin = config.seed.certalisSalesAdmin;
    if (!heliosAdmin && !certalisSalesAdmin) {
      return;
    }

    if (!portalSeedPromise) {
      portalSeedPromise = (async () => {
        await applyPortalSeed(
          {
            portalUsers,
            cloudshareConnections,
            hashPassword,
          },
          {
            heliosAdmin,
            heliosCloudShareConnection: config.seed.heliosCloudShareConnection,
            certalisSalesAdmin,
            certalisSalesCloudShareConnection: config.seed.certalisSalesCloudShareConnection,
          },
        );
      })().catch((error) => {
        portalSeedPromise = null;
        throw error;
      });
    }

    await portalSeedPromise;
  }

  // Capture every published integration event into the event log so the admin
  // /events endpoint gives a full history without additional instrumentation.
  // Subscribe to each known type — the bus does not support wildcard listeners.
  events.subscribe("exam_attempt.created", async (event) => {
    await eventLog.append({
      eventId: event.id,
      customerId: event.customerId,
      correlationId: event.id,
      type: event.type,
      occurredAt: event.occurredAt,
      payload: {
        operation: "exam_attempt.create",
        outcome: "success",
        actor: { type: "system" },
        externalIds: {
          examAttemptId: event.examAttemptId,
          candidateId: event.candidateId,
          examId: event.examId,
        },
      },
    });
  });

  const serviceInputs: Omit<Services, "featureModules" | "dispose"> = {
    config,
    logger,
    prisma,
    heartbeats,
    portalAuth,
    portalUsers,
    portalSessions,
    examClock,
    examAttempts,
    events,
    labLaunches,
    environments,
    environmentSource,
    environmentController,
    environmentSimulator,
    webhookIdempotency,
    heartbeatAutoSuspend,
    scoreRetriever,
    audit,
    resources,
    eventLog,
    diagnostics,
    salesTrialEnrollments,
    salesParticipantWorkspace,
    salesParticipantExtension,
    salesSessionCancellation,
    diagnosticRecorder,
    adminMonitoringAttempts,
    adminCandidates,
    adminExamAttemptDiagnosticContexts,
    exams,
    cohortExamSessions,
    cohortMonitoringObservations,
    examAuthoringCache,
    cloudshareConnections,
    cloudshareClientFactory,
    ensurePortalSeeded,
  };
  const services: Services = {
    ...serviceInputs,
    featureModules: createFeatureModules(serviceInputs),
    dispose: () => {
      void prisma.$disconnect();
      heartbeatAutoSuspend.stop();
      clearInterval(salesTrialEndingInterval);
    },
  };
  globalForServices.__portalServices = services;
  return services;
}

export function getPortalSessionServices(): PortalSessionDeps & PortalSessionServices {
  return getServices().featureModules.portal.session;
}

export function getPortalLoginServices(): PortalLoginServices {
  return getServices().featureModules.portal.login;
}

export function getPortalLogoutServices(): PortalLogoutServices {
  return getServices().featureModules.portal.logout;
}

export function getSalesTrialLoginServices(): SalesTrialPortalLoginDeps {
  return getServices().featureModules.salesTrial.login;
}

export function getCandidateRegistrationServices(): CandidateRegistrationServices {
  return getServices().featureModules.registration;
}

export function getAdminCandidateServices(): AdminCandidateServices {
  return getServices().featureModules.adminCandidates;
}

export function getAdminExamAuthoringServices(): AdminExamAuthoringServices {
  return getServices().featureModules.adminExamAuthoring;
}

export function getAdminCohortExamSessionServices(): AdminCohortExamSessionServices {
  return getServices().featureModules.adminCohortExamSessions;
}

export function getCandidateSuspendResumeServices(): CandidateSuspendResumeServices {
  return getServices().featureModules.candidateSuspendResume;
}

export function isReusableServices(services: Services): boolean {
  return typeof services.dispose === "function" && typeof services.salesTrialEnrollments?.findById === "function" && isReusableFeatureModules(services.featureModules);
}

export function disposeStaleServices(services: unknown): void {
  if (typeof services !== "object" || services === null) {
    return;
  }

  const stale = services as {
    dispose?: unknown;
    prisma?: { $disconnect?: unknown };
    heartbeatAutoSuspend?: { stop?: unknown };
  };

  if (typeof stale.dispose === "function") {
    stale.dispose();
    return;
  }

  if (typeof stale.prisma?.$disconnect === "function") {
    void stale.prisma.$disconnect();
  }
  if (typeof stale.heartbeatAutoSuspend?.stop === "function") {
    stale.heartbeatAutoSuspend.stop();
  }
}
