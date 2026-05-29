import { db } from '@/lib/db/client';
import ApplicationsClient from './applications-client';

export default function ApplicationsPage() {
  const applications = db.applications.getAll();
  return <ApplicationsClient initialApplications={applications} />;
}
