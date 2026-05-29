import { db } from '@/lib/db/client';
import { notFound } from 'next/navigation';
import ApplicationDetail from './application-detail';

export default function ApplicationDetailPage({ params }: { params: { id: string } }) {
  const app = db.applications.getById(parseInt(params.id));
  if (!app) notFound();
  
  const emails = db.emails.getByApplication(parseInt(params.id));
  const statusHistory = db.getDb().prepare(
    'SELECT * FROM status_history WHERE application_id = ? ORDER BY changed_at DESC'
  ).all(parseInt(params.id));

  return <ApplicationDetail application={app} emails={emails} statusHistory={statusHistory as any[]} />;
}
