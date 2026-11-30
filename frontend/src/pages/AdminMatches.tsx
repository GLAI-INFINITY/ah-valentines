import { useState } from 'react';
import { useAdminMatches, useEndMatch } from '../hooks/useAdmin';

export default function AdminMatches() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<'all' | 'PENDING' | 'ACTIVE' | 'ENDED'>('all');
  const limit = 20;

  const { data, isLoading } = useAdminMatches({ page, limit, status: statusFilter });
  const endMatch = useEndMatch();

  const matches = data?.matches || [];
  const totalPages = data?.totalPages || 1;
  const totalMatches = data?.total || 0;

  const handleEndMatch = async (matchId: string) => {
    const reason = prompt('Reason for ending match (optional):');
    if (reason === null) return;
    await endMatch.mutateAsync({ matchId, reason: reason || 'Admin action' });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400';
      case 'PENDING': return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400';
      case 'ENDED': return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400';
      default: return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-400';
    }
  };

  if (isLoading && page === 1) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse-soft text-valentine-600 text-lg">Loading matches...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-valentine-900 dark:text-valentine-100">Manage Matches</h1>
          <p className="text-valentine-600 dark:text-valentine-400 mt-1">{totalMatches} total matches</p>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value as 'all' | 'PENDING' | 'ACTIVE' | 'ENDED'); setPage(1); }}
          className="input w-48"
        >
          <option value="all">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="ACTIVE">Active</option>
          <option value="ENDED">Ended</option>
        </select>
      </div>

      {/* Matches Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-valentine-50 dark:bg-valentine-900/50 border-b border-valentine-200 dark:border-valentine-800">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Match ID</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">User 1</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">User 2</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Matched</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider">Ended</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-valentine-600 dark:text-valentine-400 uppercase tracking-wider w-32">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-valentine-200 dark:divide-valentine-800">
              {matches.map((match: { id: string; user1: { username: string; email: string }; user2: { username: string; email: string }; status: string; matchedAt: string; endedAt?: string }) => (
                <tr key={match.id} className="hover:bg-valentine-50 dark:hover:bg-valentine-900/50">
                  <td className="px-4 py-3 font-mono text-sm text-valentine-600 dark:text-valentine-400">
                    {match.id.slice(0, 12)}...
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center text-valentine-600 dark:text-valentine-400 font-bold text-sm">
                        {match.user1.username.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-valentine-900 dark:text-valentine-100">@{match.user1.username}</p>
                        <p className="text-xs text-valentine-500 dark:text-valentine-400">{match.user1.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-valentine-100 dark:bg-valentine-800 flex items-center justify-center text-valentine-600 dark:text-valentine-400 font-bold text-sm">
                        {match.user2.username.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-valentine-900 dark:text-valentine-100">@{match.user2.username}</p>
                        <p className="text-xs text-valentine-500 dark:text-valentine-400">{match.user2.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(match.status)}`}>
                      {match.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-valentine-600 dark:text-valentine-400">{formatDate(match.matchedAt)}</td>
                  <td className="px-4 py-3 text-valentine-600 dark:text-valentine-400">
                    {match.endedAt ? formatDate(match.endedAt) : '-'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {match.status === 'ACTIVE' && (
                      <button
                        onClick={() => handleEndMatch(match.id)}
                        disabled={endMatch.isPending}
                        className="btn btn-ghost btn-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        {endMatch.isPending ? '...' : 'End Match'}
                      </button>
                    )}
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

      {matches.length === 0 && !isLoading && (
        <div className="card p-12 text-center">
          <svg className="w-16 h-16 mx-auto mb-4 text-valentine-300 dark:text-valentine-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
          </svg>
          <p className="text-valentine-600 dark:text-valentine-400">No matches found</p>
        </div>
      )}
    </div>
  );
}