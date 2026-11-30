import { useState } from 'react';
import { useAdminReports, useUpdateReport } from '../hooks/useAdmin';

const REPORT_REASONS = {
  HARASSMENT: 'Harassment',
  INAPPROPRIATE_CONTENT: 'Inappropriate Content',
  SPAM: 'Spam',
  FAKE_PROFILE: 'Fake Profile',
  SAFETY_CONCERN: 'Safety Concern',
  OTHER: 'Other',
};

const REPORT_STATUS = {
  PENDING: 'Pending',
  UNDER_REVIEW: 'Under Review',
  RESOLVED: 'Resolved',
  DISMISSED: 'Dismissed',
};

export default function AdminReports() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<'all' | 'PENDING' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED'>('all');
  const [selectedReport, setSelectedReport] = useState<{ id: string; messages: { id: string; senderId: string; content: string; createdAt: string; sender: { username: string } }[] } | null>(null);
  const limit = 20;

  const { data, isLoading } = useAdminReports({ page, limit, status: statusFilter });
  const updateReport = useUpdateReport();

  const reports = data?.reports || [];
  const totalPages = data?.totalPages || 1;
  const totalReports = data?.total || 0;

  const handleStatusChange = async (reportId: string, status: string) => {
    const resolution = status === 'RESOLVED' || status === 'DISMISSED'
      ? prompt(`Resolution note for ${REPORT_STATUS[status as keyof typeof REPORT_STATUS]}:`)
      : undefined;
    if (resolution === null && (status === 'RESOLVED' || status === 'DISMISSED')) return;
    await updateReport.mutateAsync({ reportId, status: status as 'PENDING' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED', resolution: resolution || undefined });
  };

  const handleViewContext = async (reportId: string) => {
    // In a real app, this would fetch messages related to the report
    // For now, we'll show a placeholder
    setSelectedReport({
      id: reportId,
      messages: [
        { id: '1', senderId: 'user1', content: 'Hey there!', createdAt: new Date().toISOString(), sender: { username: 'user1' } },
        { id: '2', senderId: 'user2', content: 'Hi!', createdAt: new Date().toISOString(), sender: { username: 'user2' } },
      ],
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400';
      case 'UNDER_REVIEW': return 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400';
      case 'RESOLVED': return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400';
      case 'DISMISSED': return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-400';
      default: return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-400';
    }
  };

  const getReasonColor = (reason: string) => {
    switch (reason) {
      case 'HARASSMENT':
      case 'SAFETY_CONCERN':
        return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400';
      case 'INAPPROPRIATE_CONTENT':
        return 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400';
      case 'FAKE_PROFILE':
        return 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400';
      default:
        return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-400';
    }
  };

  if (isLoading && page === 1) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse-soft text-valentine-600 text-lg">Loading reports...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-valentine-900 dark:text-valentine-100">Reports</h1>
          <p className="text-valentine-600 dark:text-valentine-400 mt-1">{totalReports} total reports</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value as typeof statusFilter); setPage(1); }}
          className="input w-56"
        >
          <option value="all">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="RESOLVED">Resolved</option>
          <option value="DISMISSED">Dismissed</option>
        </select>
      </div>

      {/* Reports Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-valentine-50 dark:bg-valentine-900/50 border-b border-valentine-200 dark:border-valentine-800">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Report ID</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Reporter</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Reported User</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Reason</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Created</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider w-48">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-valentine-200 dark:divide-valentine-800">
              {reports.map((report: { id: string; reporter: { username: string; email: string }; reported: { username: string; email: string }; reason: string; details?: string; status: string; createdAt: string }) => (
                <tr key={report.id} className="hover:bg-valentine-50 dark:hover:bg-valentine-900/50">
                  <td className="px-4 py-3 font-mono text-sm text-valentine-600 dark:text-valentine-400">
                    {report.id.slice(0, 12)}...
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-valentine-900 dark:text-valentine-100">@{report.reporter.username}</p>
                    <p className="text-xs text-valentine-500 dark:text-valentine-400">{report.reporter.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-valentine-900 dark:text-valentine-100">@{report.reported.username}</p>
                    <p className="text-xs text-valentine-500 dark:text-valentine-400">{report.reported.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getReasonColor(report.reason)}`}>
                      {REPORT_REASONS[report.reason as keyof typeof REPORT_REASONS] || report.reason}
                    </span>
                    {report.details && (
                      <p className="text-xs text-valentine-500 dark:text-valentine-400 mt-1 line-clamp-1">{report.details}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(report.status)}`}>
                      {REPORT_STATUS[report.status as keyof typeof REPORT_STATUS] || report.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-valentine-600 dark:text-valentine-400">{formatDate(report.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleViewContext(report.id)}
                        className="btn btn-outline btn-sm"
                      >
                        View Context
                      </button>
                      <select
                        value={report.status}
                        onChange={(e) => handleStatusChange(report.id, e.target.value)}
                        disabled={updateReport.isPending}
                        className="input input-sm w-36"
                      >
                        <option value="PENDING">Pending</option>
                        <option value="UNDER_REVIEW">Under Review</option>
                        <option value="RESOLVED">Resolved</option>
                        <option value="DISMISSED">Dismissed</option>
                      </select>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-valentine-200 dark:border-valentine-800 flex items-center justify-between">
            <p className="text-sm text-valentine-600 dark:text-valentine-400">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn btn-outline btn-sm"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn btn-outline btn-sm"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {reports.length === 0 && !isLoading && (
        <div className="card p-12 text-center">
          <svg className="w-16 h-16 mx-auto mb-4 text-valentine-300 dark:text-valentine-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <p className="text-valentine-600 dark:text-valentine-400">No reports found</p>
        </div>
      )}

      {/* Report Context Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="card w-full max-w-2xl max-h-[80vh] overflow-hidden animate-slide-up">
            <div className="p-4 border-b border-valentine-200 dark:border-valentine-800 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-valentine-900 dark:text-valentine-100">Chat Context</h3>
              <button onClick={() => setSelectedReport(null)} className="btn btn-ghost btn-sm">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-4 overflow-y-auto max-h-[60vh] space-y-4">
              {selectedReport.messages.map((msg) => (
                <div key={msg.id} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center text-valentine-600 dark:text-valentine-400 font-bold text-sm">
                    {msg.sender.username.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-valentine-900 dark:text-valentine-100 text-sm">@{msg.sender.username}</p>
                    <p className="text-valentine-600 dark:text-valentine-400">{msg.content}</p>
                    <p className="text-xs text-valentine-400 mt-1">{new Date(msg.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-valentine-200 dark:border-valentine-800 flex justify-end">
              <button onClick={() => setSelectedReport(null)} className="btn btn-primary">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}