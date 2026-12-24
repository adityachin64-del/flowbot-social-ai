import { Prisma, JobStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type ClaimedPublishJob = { id: string; postId: string; attempts: number };

/**
 * Claims due jobs atomically. SKIP LOCKED prevents two workers from taking
 * the same job while allowing multiple workers to process different jobs.
 */
export async function claimDueJobs(limit = 10): Promise<ClaimedPublishJob[]> {
  const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
  return prisma.$transaction(async (tx) => {
    await tx.publishJob.updateMany({
      where: { status: JobStatus.PROCESSING, lockedAt: { lt: new Date(Date.now() - 10 * 60 * 1000) } },
      data: { status: JobStatus.PENDING, lockedAt: null, runAt: new Date() },
    });
    const jobs = await tx.$queryRaw<ClaimedPublishJob[]>(Prisma.sql`
      SELECT "id", "postId", "attempts"
      FROM "PublishJob"
      WHERE "status" = ${JobStatus.PENDING}
        AND "runAt" <= NOW()
      ORDER BY "runAt" ASC
      LIMIT ${safeLimit}
      FOR UPDATE SKIP LOCKED
    `);

    if (jobs.length === 0) return [];
    await tx.publishJob.updateMany({
      where: { id: { in: jobs.map((job) => job.id) }, status: JobStatus.PENDING },
      data: { status: JobStatus.PROCESSING, lockedAt: new Date(), attempts: { increment: 1 } },
    });
    return jobs.map((job) => ({ ...job, attempts: job.attempts + 1 }));
  });
}

export function retryDelayMs(attempt: number): number {
  const exponent = Math.max(0, Math.min(8, attempt - 1));
  return Math.min(6 * 60 * 60 * 1000, 30_000 * 2 ** exponent);
}
