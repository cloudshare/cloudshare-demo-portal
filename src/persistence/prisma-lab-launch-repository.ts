import type { PrismaClient } from "@prisma/client";
import type { LabLaunch, LabLaunchRepository } from "@/domain/lab-launch";

import type { SecretBox } from "@/security/secret-box";

const CREDENTIAL_PREFIX = "encrypted:v1:";

export function createPrismaLabLaunchRepository(prisma: PrismaClient, secrets: SecretBox): LabLaunchRepository {
  async function hydrate(row: Parameters<typeof toDomain>[0]): Promise<LabLaunch> {
    try {
      if (row.loginUrl.startsWith(CREDENTIAL_PREFIX)) {
        return toDomain({ ...row, loginUrl: secrets.decrypt(row.loginUrl.slice(CREDENTIAL_PREFIX.length)) });
      }
      // Existing deployments stored HTTPS links directly. Promote on read without
      // overwriting a concurrent save. Unknown formats never become redirects.
      const url = new URL(row.loginUrl);
      if (url.protocol !== "https:") throw new Error("Invalid legacy credential");
      await prisma.labLaunch.updateMany({
        where: { id: row.id, loginUrl: row.loginUrl },
        data: { loginUrl: CREDENTIAL_PREFIX + secrets.encrypt(row.loginUrl) },
      });
      return toDomain(row);
    } catch {
      // Prisma and crypto errors can carry credential-bearing arguments.
      throw new Error("Stored lab launch credential could not be read.");
    }
  }
  return {
    async save(launch: LabLaunch): Promise<void> {
      const loginUrl = CREDENTIAL_PREFIX + secrets.encrypt(launch.loginUrl);
      await prisma.labLaunch.upsert({
        where: { id: launch.id },
        update: {
          examAttemptId: launch.examAttemptId,
          candidateId: launch.candidateId,
          participantEmail: launch.participantEmail ?? null,
          participantId: launch.participantId ?? null,
          trainingId: launch.trainingId ?? null,
          experienceId: launch.experienceId,
          environmentExternalId: launch.environmentExternalId ?? null,
          environmentId: launch.environmentId ?? null,
          loginUrl,
          status: launch.status,
          createdAt: launch.createdAt,
        },
        create: {
          id: launch.id,
          examAttemptId: launch.examAttemptId,
          candidateId: launch.candidateId,
          participantEmail: launch.participantEmail ?? null,
          participantId: launch.participantId ?? null,
          trainingId: launch.trainingId ?? null,
          experienceId: launch.experienceId,
          environmentExternalId: launch.environmentExternalId ?? null,
          environmentId: launch.environmentId ?? null,
          loginUrl,
          status: launch.status,
          createdAt: launch.createdAt,
        },
      });
    },

    async findById(id: string): Promise<LabLaunch | null> {
      const row = await prisma.labLaunch.findUnique({ where: { id } });
      return row ? hydrate(row) : null;
    },

    async findByExamAttemptId(examAttemptId: string): Promise<LabLaunch | null> {
      const row = await prisma.labLaunch.findUnique({ where: { examAttemptId } });
      return row ? hydrate(row) : null;
    },

    async findByCustomerIdAndEnvironmentExternalId(
      customerId: string,
      environmentExternalId: string,
    ): Promise<LabLaunch | null> {
      const row = await prisma.labLaunch.findFirst({
        where: {
          environmentExternalId,
          examAttempt: {
            customerId,
          },
        },
        orderBy: { createdAt: "desc" },
      });
      return row ? hydrate(row) : null;
    },

    async findPendingEnvironmentCorrelation({
      customerId,
      participantEmail,
    }: {
      customerId: string;
      participantEmail: string;
      environmentName: string | null;
    }): Promise<LabLaunch | null> {
      const row = await prisma.labLaunch.findFirst({
        where: {
          participantEmail,
          environmentExternalId: null,
          environmentId: null,
          examAttempt: {
            customerId,
            status: {
              in: ["ready", "in_progress", "suspended"],
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
      return row ? hydrate(row) : null;
    },
  };
}

function toDomain(row: {
  id: string;
  examAttemptId: string;
  candidateId: string;
  participantEmail: string | null;
  participantId: string | null;
  trainingId: string | null;
  experienceId: string;
  environmentExternalId: string | null;
  environmentId: string | null;
  loginUrl: string;
  status: string;
  createdAt: Date;
}): LabLaunch {
  return {
    id: row.id,
    examAttemptId: row.examAttemptId,
    candidateId: row.candidateId,
    participantEmail: row.participantEmail ?? undefined,
    participantId: row.participantId ?? undefined,
    trainingId: row.trainingId ?? undefined,
    experienceId: row.experienceId,
    environmentExternalId: row.environmentExternalId ?? undefined,
    environmentId: row.environmentId ?? undefined,
    loginUrl: row.loginUrl,
    status: row.status as LabLaunch["status"],
    createdAt: row.createdAt,
  };
}
