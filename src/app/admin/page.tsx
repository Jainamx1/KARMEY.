'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldAlert, Users, Briefcase, RefreshCw, BarChart3 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Toast } from '@/components/ui/Toast';

interface AdminOverview {
  metrics: {
    totalWorkers: number;
    activeWorkers: number;
    totalJobs: number;
    demandWithoutSupplyJobs: number;
    totalUnlocks: number;
    openReports: number;
    totalAiCostInr: number;
    funnelCounts: Record<string, number>;
  };
  workers: Array<{
    id: string;
    userId: string;
    fullName: string;
    maskedPhone: string;
    tradeId: string;
    localityName: string;
    experienceYears: number | null;
    status: string;
    needsReviewSkills: string[];
  }>;
  hirers: Array<{
    id: string;
    displayName: string;
    maskedPhone: string;
    balanceCredits: number;
  }>;
  jobs: Array<{
    id: string;
    title: string;
    localityName: string;
    status: string;
    matchCount: number;
    demandWithoutSupply: boolean;
  }>;
  pendingReversals: Array<{
    unlockId: string;
    hirerId: string;
    workerId: string;
    reason: string;
    reportedAt: string;
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [tab, setTab] = useState<'workers' | 'jobs' | 'reversals' | 'analytics'>('workers');
  const [toast, setToast] = useState<string | null>(null);

  const load = async () => {
    const res = await fetch('/api/admin/overview');
    if (res.status === 403 || res.status === 401) {
      setForbidden(true);
      return;
    }
    const json = await res.json();
    if (json.ok) {
      setForbidden(false);
      setData(json);
    }
  };

  useEffect(() => {
    let active = true;
    fetch('/api/admin/overview')
      .then(async (res) => {
        if (!active) return;
        if (res.status === 403 || res.status === 401) {
          setForbidden(true);
          return;
        }
        const json = await res.json();
        if (active && json.ok) {
          setForbidden(false);
          setData(json);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const runAction = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/admin/actions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setToast('Admin action logged.');
      await load();
      window.setTimeout(() => setToast(null), 2500);
    }
  };

  if (forbidden) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-4">
        <div className="max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-[var(--status-error)] mx-auto" />
          <h1 className="text-xl font-extrabold">Admin Role Required</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            This operational console is strictly gated by server-side RBAC. Sign in with an authorized admin mobile number (+919999900000 in local pilot).
          </p>
          <Link href="/login?role=admin&next=/admin">
            <Button fullWidth>Sign in as Admin</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return <div className="p-8 text-center">Loading Admin Console...</div>;
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] flex flex-col md:flex-row">
      {/* Separate Admin Sidebar (zero 3D, dense & fast) */}
      <aside className="w-full md:w-60 bg-[var(--bg-navy)] text-white p-4 space-y-4 shrink-0">
        <div className="font-extrabold text-lg tracking-tight">KARMEY ADMIN</div>
        <nav className="grid grid-cols-2 md:grid-cols-1 gap-1 text-sm">
          {[
            { id: 'workers' as const, label: 'Workers & Review', icon: Users },
            { id: 'jobs' as const, label: 'Jobs & Cold Start', icon: Briefcase },
            { id: 'reversals' as const, label: 'Reversals & Credits', icon: RefreshCw },
            { id: 'analytics' as const, label: 'Funnel & AI Cost', icon: BarChart3 },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={[
                  'flex items-center gap-2 rounded-xl px-3 py-2.5 text-left font-semibold cursor-pointer',
                  tab === item.id ? 'bg-amber-500 text-slate-950' : 'hover:bg-white/10',
                ].join(' ')}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <Link href="/" className="block text-xs text-slate-400 underline pt-4">
          ← Back to public site
        </Link>
      </aside>

      <main className="flex-1 p-5 space-y-6 overflow-x-auto">
        {/* Metrics Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Active Workers', value: `${data.metrics.activeWorkers}/${data.metrics.totalWorkers}` },
            { label: 'Demand w/o Supply Jobs', value: data.metrics.demandWithoutSupplyJobs },
            { label: 'Contact Unlocks', value: data.metrics.totalUnlocks },
            { label: 'AI Cost (INR)', value: `₹${data.metrics.totalAiCostInr}` },
          ].map((m) => (
            <div
              key={m.label}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
            >
              <div className="text-xs text-[var(--text-secondary)]">{m.label}</div>
              <div className="text-2xl font-extrabold mt-1">{m.value}</div>
            </div>
          ))}
        </div>

        {tab === 'workers' && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-subtle)]">
                <tr>
                  <th className="p-3">Worker</th>
                  <th className="p-3">Masked Phone</th>
                  <th className="p-3">Area</th>
                  <th className="p-3">Needs Review</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {data.workers.map((w) => (
                  <tr key={w.id}>
                    <td className="p-3 font-bold">{w.fullName}</td>
                    <td className="p-3 font-mono">{w.maskedPhone}</td>
                    <td className="p-3">{w.localityName}</td>
                    <td className="p-3 text-xs">
                      {w.needsReviewSkills.length ? w.needsReviewSkills.join(', ') : '—'}
                    </td>
                    <td className="p-3 font-semibold">{w.status}</td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() =>
                          runAction({
                            action: 'toggle_user_status',
                            userId: w.userId,
                            status: w.status === 'suspended' ? 'active' : 'suspended',
                            reason: 'Admin status toggle',
                          })
                        }
                        className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-bold cursor-pointer"
                      >
                        {w.status === 'suspended' ? 'Activate' : 'Suspend'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'jobs' && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[var(--bg-subtle)]">
                <tr>
                  <th className="p-3">Job</th>
                  <th className="p-3">Locality</th>
                  <th className="p-3">Matches</th>
                  <th className="p-3">Cold-Start Flag</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {data.jobs.map((j) => (
                  <tr key={j.id}>
                    <td className="p-3 font-bold">{j.title}</td>
                    <td className="p-3">{j.localityName}</td>
                    <td className="p-3">{j.matchCount}</td>
                    <td className="p-3">
                      {j.demandWithoutSupply ? 'Needs manual sourcing' : 'Supplied'}
                    </td>
                    <td className="p-3">{j.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'reversals' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <h2 className="font-extrabold">Pending Contact Reversals</h2>
              {data.pendingReversals.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">No pending reversal disputes.</p>
              ) : (
                data.pendingReversals.map((r) => (
                  <div
                    key={r.unlockId}
                    className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-sm"
                  >
                    <div>
                      <div className="font-bold">Unlock {r.unlockId}</div>
                      <div className="text-xs text-[var(--text-secondary)]">Reason: {r.reason}</div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="success"
                        onClick={() =>
                          runAction({
                            action: 'resolve_reversal',
                            unlockId: r.unlockId,
                            approve: true,
                            reason: 'Verified issue',
                          })
                        }
                      >
                        Approve Refund
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() =>
                          runAction({
                            action: 'resolve_reversal',
                            unlockId: r.unlockId,
                            approve: false,
                            reason: 'Rejected after verification',
                          })
                        }
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
              <h2 className="font-extrabold">Hirer Credit Adjustments</h2>
              {data.hirers.map((h) => (
                <div key={h.id} className="flex items-center justify-between text-sm">
                  <div>
                    <span className="font-bold">{h.displayName}</span> ({h.maskedPhone}) —{' '}
                    <strong>{h.balanceCredits} credits</strong>
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() =>
                      runAction({
                        action: 'adjust_credits',
                        hirerId: h.id,
                        creditsDelta: 1,
                        reason: 'Pilot goodwill credit',
                      })
                    }
                  >
                    +1 Credit
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'analytics' && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
            <h2 className="font-extrabold">Funnel Events</h2>
            <pre className="text-xs bg-[var(--bg-subtle)] p-4 rounded-xl overflow-x-auto">
              {JSON.stringify(data.metrics.funnelCounts, null, 2)}
            </pre>
          </div>
        )}
      </main>

      <Toast message={toast} />
    </div>
  );
}
