import { db } from '@/lib/db/client';
import type { Job } from '@/lib/db/client';
import JobsClient from './jobs-client';

export default function JobsPage() {
  const jobs = db.jobs.getAll();
  return <JobsClient initialJobs={jobs} />;
}
