import { rm } from "node:fs/promises";

import { PrintServiceError, asPrintServiceError } from "../shared/errors";
import type { PrintSubmissionResult } from "../shared/types";

export interface ManagedJob extends PrintSubmissionResult {
  filePath: string;
  fileName: string;
  createdAt: number;
}

export class JobStore {
  private readonly jobs = new Map<number, ManagedJob>();

  private nextId = 1;

  create(seed: Omit<ManagedJob, "jobId">): ManagedJob {
    const job: ManagedJob = {
      ...seed,
      jobId: this.nextId++
    };
    this.jobs.set(job.jobId, job);
    return job;
  }

  get(jobId: number): ManagedJob {
    const job = this.jobs.get(jobId);
    if (!job) {
      throw new PrintServiceError("invalid-argument", `Unknown jobId: ${jobId}`, jobId);
    }
    return job;
  }

  update(jobId: number, patch: Partial<ManagedJob>): ManagedJob {
    const current = this.get(jobId);
    const updated = { ...current, ...patch };
    this.jobs.set(jobId, updated);
    return updated;
  }

  async cleanup(jobId: number): Promise<boolean> {
    const job = this.jobs.get(jobId);
    if (!job) {
      return false;
    }

    this.jobs.delete(jobId);
    try {
      await rm(job.filePath, { force: true });
    } catch (error) {
      throw asPrintServiceError(error);
    }

    return true;
  }
}
