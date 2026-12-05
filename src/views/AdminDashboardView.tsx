import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Inbox,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';
import {
  formatAcademicLevel,
  formatCodStatus,
  formatCondition,
  formatFulfillmentStatus,
  formatPrice,
  formatSellingMethod,
  formatShortDate,
  formatSubmissionStatus,
} from '../lib/format.ts';
import { inputClassName } from '../components/ui/Primitives.tsx';
import { AdminDashboardData } from '../types.ts';

type AdminSection =
  | 'overview'
  | 'procurement'
  | 'inventory'
  | 'orders'
  | 'crm'
  | 'finance'
  | 'settings';

export function AdminDashboardView() {
  const { dbUser, getFreshToken } = useAuth();
  const [section, setSection] = useState<AdminSection>('overview');
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [searchFilter, setSearchFilter] = useState('');

  // Inventory Category Creation
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Procurement / Consignment Quote Drafts
  const [quoteDrafts, setQuoteDrafts] = useState<
    Record<number, { npr: string; notes: string; status: string }>
  >({});

  // Settings form state
  const [commissionPct, setCommissionPct] = useState('10');
  const [codFeeNpr, setCodFeeNpr] = useState('80');
  const [freeThresholdNpr, setFreeThresholdNpr] = useState('2000');
  const [supportPhone, setSupportPhone] = useState('+977-1-5550192');
  const [supportEmail, setSupportEmail] = useState('support@smartkitab.com.np');

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getFreshToken();
      const res = await apiFetch<AdminDashboardData>('/api/admin/dashboard', {
        token,
      });
      setData(res);
      setCommissionPct(
        String((Number(res.settings.commission_bps || 1000) / 100).toFixed(1))
      );
      setCodFeeNpr(
        String(Math.round(Number(res.settings.cod_fee_cents || 8000) / 100))
      );
      setFreeThresholdNpr(
        String(
          Math.round(
            Number(res.settings.free_shipping_threshold_cents || 200000) / 100
          )
        )
      );
      setSupportPhone(res.settings.support_phone || '+977-1-5550192');
      setSupportEmail(
        res.settings.support_email || 'support@smartkitab.com.np'
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load Admin Dashboard.'
      );
    } finally {
      setLoading(false);
    }
  }, [getFreshToken]);

  useEffect(() => {
    if (dbUser?.role === 'admin') {
      loadAdmin();
    }
  }, [dbUser?.role, loadAdmin]);

  const handleSellerStatus = async (
    sellerProfileId: number,
    verificationStatus: 'approved' | 'pending' | 'suspended'
  ) => {
    setError(null);
    setNotice(null);
    try {
      const token = await getFreshToken();
      await apiFetch(`/api/admin/sellers/${sellerProfileId}/verification`, {
        method: 'PATCH',
        token,
        body: { verificationStatus },
      });
      setNotice(`Seller status updated to "${verificationStatus}".`);
      await loadAdmin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleModerateListing = async (
    listingId: number,
    status: 'active' | 'suspended'
  ) => {
    setError(null);
    setNotice(null);
    try {
      const token = await getFreshToken();
      await apiFetch(`/api/admin/listings/${listingId}/moderation`, {
        method: 'PATCH',
        token,
        body: { status },
      });
      setNotice(`Listing #${listingId} marked ${status}.`);
      await loadAdmin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Moderation failed.');
    }
  };

  const handleOrderAdvance = async (subOrderId: number, nextStatus: string) => {
    setError(null);
    setNotice(null);
    try {
      const token = await getFreshToken();
      await apiFetch(`/api/admin/sub-orders/${subOrderId}/status`, {
        method: 'PATCH',
        token,
        body: { nextStatus },
      });
      setNotice(`Order status updated to "${formatFulfillmentStatus(nextStatus)}".`);
      await loadAdmin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order update failed.');
    }
  };

  const handleReconcileCod = async (subOrderId: number) => {
    setError(null);
    setNotice(null);
    try {
      const token = await getFreshToken();
      await apiFetch(`/api/admin/sub-orders/${subOrderId}/reconcile`, {
        method: 'POST',
        token,
      });
      setNotice('COD commission reconciled and ledger settled.');
      await loadAdmin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reconciliation failed.');
    }
  };

  const handleSubmissionReview = async (submissionId: number) => {
    setError(null);
    setNotice(null);
    const sub = data?.submissions.find((s) => s.id === submissionId);
    const draft = quoteDrafts[submissionId];
    const nextStatus = draft?.status || sub?.status || 'offer_sent';
    const quotedTotalNpr =
      draft?.npr !== undefined
        ? draft.npr
        : sub?.quotedTotalCents !== null && sub?.quotedTotalCents !== undefined
          ? String(sub.quotedTotalCents / 100)
          : undefined;

    try {
      const token = await getFreshToken();
      await apiFetch(`/api/admin/submissions/${submissionId}`, {
        method: 'PATCH',
        token,
        body: {
          status: nextStatus,
          quotedTotalNpr,
          adminNotes: draft?.notes ?? sub?.adminNotes ?? '',
        },
      });
      setNotice(`Submission ${sub?.submissionCode || ''} updated.`);
      await loadAdmin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update review.');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const token = await getFreshToken();
      await apiFetch('/api/admin/categories', {
        method: 'POST',
        token,
        body: { name: catName, description: catDesc },
      });
      setCatName('');
      setCatDesc('');
      setNotice('Category created.');
      await loadAdmin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Category error.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const token = await getFreshToken();
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        token,
        body: {
          commission_bps: String(Math.round(Number(commissionPct) * 100)),
          cod_fee_cents: String(Math.round(Number(codFeeNpr) * 100)),
          free_shipping_threshold_cents: String(
            Math.round(Number(freeThresholdNpr) * 100)
          ),
          support_phone: supportPhone,
          support_email: supportEmail,
        },
      });
      setNotice('Platform settings saved to PostgreSQL.');
      await loadAdmin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings.');
    }
  };

  if (!dbUser || dbUser.role !== 'admin') {
    return (
      <div className="max-w-[700px] mx-auto px-6 py-16 text-center space-y-3">
        <ShieldAlert className="w-8 h-8 text-[#7C2D28] mx-auto" />
        <h1 className="font-display text-2xl text-[#191815]">
          Administrator Access Required
        </h1>
        <p className="text-sm text-[#524E48]">
          Sign in with the designated administrator account to access Smart
          Kitab business operations.
        </p>
      </div>
    );
  }

  const navItems: {
    key: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      key: 'procurement',
      label: 'Procurement & Consignment',
      icon: Inbox,
      badge: data?.kpis.pendingSubmissionsCount,
    },
    { key: 'inventory', label: 'Inventory & Listings', icon: BookOpen },
    { key: 'orders', label: 'Orders, Payments & Delivery', icon: ClipboardList },
    {
      key: 'crm',
      label: 'Buyers, Sellers & CRM',
      icon: Users,
      badge: data?.kpis.pendingSellersCount,
    },
    { key: 'finance', label: 'Financial Reports & Analytics', icon: BarChart3 },
    { key: 'settings', label: 'Settings', icon: Settings },
  ];

  const q = searchFilter.trim().toLowerCase();

  return (
    <div className="max-w-[1440px] mx-auto flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] bg-[#F7F6F3] border-b border-[#DFD8CC]">
      {/* Utilitarian Sidebar */}
      <aside className="lg:w-64 shrink-0 bg-[#EFECE6] border-b lg:border-b-0 lg:border-r border-[#DFD8CC] p-4 space-y-1">
        <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#7A746B]">
          Smart Kitab Operations
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setSection(item.key)}
              className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-sm transition-colors cursor-pointer ${
                active
                  ? 'bg-white text-[#191815] border border-[#DFD8CC]'
                  : 'text-[#524E48] hover:text-[#191815] hover:bg-[#FBF9F5]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 truncate">
                <Icon className="w-4 h-4 text-[#1C4532] shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="font-mono tabular-nums text-[11px] font-semibold text-[#7C2D28] shrink-0">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </aside>

      {/* Main Operational Workspace */}
      <div className="flex-1 min-w-0 p-5 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DFD8CC] pb-4">
          <div>
            <p className="text-xs text-[#7A746B]">
              Operations /{' '}
              <span className="text-[#191815] font-medium">
                {navItems.find((n) => n.key === section)?.label}
              </span>
            </p>
            <h1 className="text-xl sm:text-2xl font-semibold text-[#191815] mt-0.5 font-sans">
              {navItems.find((n) => n.key === section)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Search records..."
              className="px-3 py-1.5 text-xs bg-white border border-[#DFD8CC] rounded-sm w-48"
            />
            <button
              type="button"
              onClick={loadAdmin}
              className="px-3.5 py-1.5 text-xs font-medium bg-white border border-[#DFD8CC] rounded-sm hover:bg-[#F2EDE4] cursor-pointer"
            >
              Refresh
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 bg-[#FEF2F2] border border-[#7C2D28]/30 text-xs text-[#7C2D28] rounded-sm">
            {error}
          </div>
        )}
        {notice && (
          <div className="p-3.5 bg-white border border-[#1C4532]/40 text-xs text-[#1C4532] rounded-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {loading && !data ? (
          <div className="h-64 bg-white border border-[#DFD8CC] rounded-sm animate-pulse" />
        ) : section === 'overview' && data ? (
          <div className="space-y-6">
            {/* Real Stored Business Metrics Only */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-white border border-[#DFD8CC] rounded-sm">
                <p className="text-xs text-[#7A746B]">Gross Sales (NPR)</p>
                <p className="font-mono text-xl font-semibold tabular-nums text-[#191815] mt-1">
                  {formatPrice(data.kpis.totalGmvCents)}
                </p>
              </div>
              <div className="p-4 bg-white border border-[#DFD8CC] rounded-sm">
                <p className="text-xs text-[#7A746B]">
                  Delivered Commission (NPR)
                </p>
                <p className="font-mono text-xl font-semibold tabular-nums text-[#1C4532] mt-1">
                  {formatPrice(data.kpis.totalCommissionCents)}
                </p>
              </div>
              <div className="p-4 bg-white border border-[#DFD8CC] rounded-sm">
                <p className="text-xs text-[#7A746B]">
                  Active Stock Units / Titles
                </p>
                <p className="font-mono text-xl font-semibold tabular-nums text-[#191815] mt-1">
                  {data.kpis.activeStockUnits} / {data.kpis.catalogBooksCount}
                </p>
              </div>
              <div className="p-4 bg-white border border-[#DFD8CC] rounded-sm">
                <p className="text-xs text-[#7A746B]">
                  Pending Sell Submissions
                </p>
                <p className="font-mono text-xl font-semibold tabular-nums text-[#7C2D28] mt-1">
                  {data.kpis.pendingSubmissionsCount}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Real Inventory Condition Breakdown Table */}
              <div className="bg-white border border-[#DFD8CC] rounded-sm overflow-hidden">
                <div className="px-4 py-3 bg-[#F2EDE4] border-b border-[#DFD8CC] text-xs font-semibold text-[#191815]">
                  Live Inventory by Condition Grade
                </div>
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#DFD8CC] text-[#7A746B]">
                      <th className="py-2.5 px-4">Condition</th>
                      <th className="py-2.5 px-4 text-right">Listings</th>
                      <th className="py-2.5 px-4 text-right">Units</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DFD8CC]">
                    {data.analytics.conditionBreakdown.map((row) => (
                      <tr key={row.condition}>
                        <td className="py-2.5 px-4 font-medium text-[#191815]">
                          {formatCondition(row.condition)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {row.listingCount}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {row.stockUnits}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Recent Audit Log */}
              <div className="bg-white border border-[#DFD8CC] rounded-sm overflow-hidden">
                <div className="px-4 py-3 bg-[#F2EDE4] border-b border-[#DFD8CC] text-xs font-semibold text-[#191815]">
                  Recent Operational Activity
                </div>
                {data.auditLogs.length === 0 ? (
                  <p className="p-6 text-xs text-[#7A746B]">
                    No administrative actions logged yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#DFD8CC] text-xs">
                    {data.auditLogs.slice(0, 6).map((log) => (
                      <div key={log.id} className="px-4 py-2.5">
                        <p className="text-[#191815] font-medium">
                          {log.details}
                        </p>
                        <p className="text-[#7A746B] font-mono">
                          {log.actorEmail} · {formatShortDate(log.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : section === 'procurement' && data ? (
          <div className="space-y-4">
            {data.submissions.length === 0 ? (
              <div className="p-10 bg-white border border-[#DFD8CC] rounded-sm text-center text-xs text-[#7A746B]">
                No sell submissions received yet. Submissions from the Sell
                Books form appear here for valuation review.
              </div>
            ) : (
              data.submissions
                .filter(
                  (s) =>
                    !q ||
                    `${s.submissionCode} ${s.fullName} ${s.location} ${s.phone}`
                      .toLowerCase()
                      .includes(q)
                )
                .map((sub) => {
                  const draft = quoteDrafts[sub.id] ?? {
                    npr:
                      sub.quotedTotalCents !== null
                        ? String(sub.quotedTotalCents / 100)
                        : '',
                    notes: sub.adminNotes || '',
                    status: sub.status,
                  };
                  return (
                    <div
                      key={sub.id}
                      className="bg-white border border-[#DFD8CC] rounded-sm p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFD8CC] pb-3 text-xs">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="font-mono font-semibold text-[#191815]">
                            {sub.submissionCode}
                          </span>
                          <span className="font-semibold text-[#1C4532]">
                            {formatSellingMethod(sub.preferredMethod)}
                          </span>
                          <span className="text-[#524E48]">
                            {sub.fullName} · {sub.phone} · {sub.location}
                          </span>
                        </div>
                        <span className="font-semibold text-[#191815]">
                          {formatSubmissionStatus(sub.status)}
                        </span>
                      </div>

                      <div className="space-y-2 text-xs">
                        {sub.items.map((item) => (
                          <div
                            key={item.id}
                            className="p-3 bg-[#FBF9F5] border border-[#DFD8CC] rounded-sm flex flex-wrap items-center justify-between gap-3"
                          >
                            <div>
                              <p className="font-medium text-[#191815]">
                                {item.bookTitle} — {item.author}
                              </p>
                              <p className="text-[#524E48]">
                                {formatCondition(item.condition)}
                                {item.edition ? ` · ${item.edition}` : ''}
                                {item.publicationYear
                                  ? ` · ${item.publicationYear}`
                                  : ''}
                                {item.originalPriceCents
                                  ? ` · Orig. ${formatPrice(item.originalPriceCents)}`
                                  : ''}
                              </p>
                            </div>
                            {item.photoUrls.length > 0 && (
                              <div className="flex items-center gap-2">
                                {item.photoUrls.map((url, idx) => (
                                  <img
                                    key={idx}
                                    src={url}
                                    alt={item.bookTitle}
                                    className="w-10 h-12 object-cover border border-[#DFD8CC] rounded-sm"
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {sub.additionalNotes && (
                        <p className="text-xs text-[#524E48]">
                          Seller Note: {sub.additionalNotes}
                        </p>
                      )}

                      <div className="pt-2 border-t border-[#DFD8CC] grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs">
                        <label className="md:col-span-3 space-y-1">
                          <span className="font-medium text-[#524E48]">
                            Review Status
                          </span>
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setQuoteDrafts({
                                ...quoteDrafts,
                                [sub.id]: { ...draft, status: e.target.value },
                              })
                            }
                            className={inputClassName}
                          >
                            <option value="pending_review">
                              Pending Review
                            </option>
                            <option value="offer_sent">
                              Valuation Offer Sent
                            </option>
                            <option value="accepted">Accepted by Seller</option>
                            <option value="acquired">Acquired / Listed</option>
                            <option value="declined">Declined</option>
                          </select>
                        </label>

                        <label className="md:col-span-3 space-y-1">
                          <span className="font-medium text-[#524E48]">
                            Confirmed Quote (NPR)
                          </span>
                          <input
                            type="number"
                            min="0"
                            value={draft.npr}
                            onChange={(e) =>
                              setQuoteDrafts({
                                ...quoteDrafts,
                                [sub.id]: { ...draft, npr: e.target.value },
                              })
                            }
                            placeholder="450"
                            className={`${inputClassName} font-mono`}
                          />
                        </label>

                        <label className="md:col-span-4 space-y-1">
                          <span className="font-medium text-[#524E48]">
                            Reviewer / Pickup Notes
                          </span>
                          <input
                            type="text"
                            value={draft.notes}
                            onChange={(e) =>
                              setQuoteDrafts({
                                ...quoteDrafts,
                                [sub.id]: { ...draft, notes: e.target.value },
                              })
                            }
                            placeholder="Confirmed NPR 450 upon inspection..."
                            className={inputClassName}
                          />
                        </label>

                        <div className="md:col-span-2">
                          <button
                            type="button"
                            onClick={() => handleSubmissionReview(sub.id)}
                            className="w-full py-2 px-3 text-xs font-medium text-white bg-[#1C4532] hover:bg-[#143325] rounded-sm cursor-pointer"
                          >
                            Save Review
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        ) : section === 'inventory' && data ? (
          <div className="space-y-6">
            <form
              onSubmit={handleCreateCategory}
              className="border border-[#DFD8CC] bg-white rounded-sm p-5 flex flex-wrap items-end gap-3"
            >
              <label className="space-y-1 text-xs font-medium text-[#191815]">
                <span>New Subject Category</span>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Medical & Entrance"
                  className="block px-3 py-1.5 text-sm border border-[#DFD8CC] rounded-sm w-56"
                />
              </label>
              <label className="flex-1 min-w-[220px] space-y-1 text-xs font-medium text-[#191815]">
                <span>Description</span>
                <input
                  type="text"
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="MBBS, CEE, and nursing entrance preparation."
                  className="w-full px-3 py-1.5 text-sm border border-[#DFD8CC] rounded-sm"
                />
              </label>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-[#1C4532] rounded-sm cursor-pointer"
              >
                Add Category
              </button>
            </form>

            <div className="border border-[#DFD8CC] bg-white rounded-sm overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DFD8CC] bg-[#F2EDE4] font-semibold text-[#524E48]">
                    <th className="py-3 px-4">Book &amp; ISBN</th>
                    <th className="py-3 px-4">Level</th>
                    <th className="py-3 px-4">Seller</th>
                    <th className="py-3 px-4">Condition</th>
                    <th className="py-3 px-4 text-right">Price (NPR)</th>
                    <th className="py-3 px-4 text-right">Stock</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFD8CC]">
                  {data.listings
                    .filter(
                      (l) =>
                        !q ||
                        `${l.bookTitle} ${l.bookIsbn} ${l.storeName}`
                          .toLowerCase()
                          .includes(q)
                    )
                    .map((l) => (
                      <tr key={l.id} className="hover:bg-[#FBF9F5]">
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#191815]">
                            {l.bookTitle}
                          </p>
                          <p className="font-mono text-[#7A746B]">
                            {l.bookIsbn}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-[#524E48]">
                          {formatAcademicLevel(l.academicLevel)}
                        </td>
                        <td className="py-3 px-4 text-[#524E48]">
                          {l.storeName}
                        </td>
                        <td className="py-3 px-4 text-[#524E48]">
                          {formatCondition(l.condition)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatPrice(l.priceCents)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {l.stockQty}
                        </td>
                        <td className="py-3 px-4 font-semibold capitalize">
                          <span
                            className={
                              l.status === 'active'
                                ? 'text-[#1C4532]'
                                : 'text-[#7C2D28]'
                            }
                          >
                            {l.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {l.status === 'active' ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleModerateListing(l.id, 'suspended')
                              }
                              className="px-2.5 py-1 font-medium text-[#7C2D28] border border-[#7C2D28]/30 rounded-sm cursor-pointer"
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleModerateListing(l.id, 'active')
                              }
                              className="px-2.5 py-1 font-medium text-white bg-[#1C4532] rounded-sm cursor-pointer"
                            >
                              Restore
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : section === 'orders' && data ? (
          <div className="border border-[#DFD8CC] bg-white rounded-sm overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#DFD8CC] bg-[#F2EDE4] font-semibold text-[#524E48]">
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Buyer &amp; Delivery</th>
                  <th className="py-3 px-4">Store</th>
                  <th className="py-3 px-4">Delivery Status</th>
                  <th className="py-3 px-4">COD Payment</th>
                  <th className="py-3 px-4 text-right">Total (NPR)</th>
                  <th className="py-3 px-4 text-right">Operations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFD8CC]">
                {data.subOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#7A746B]">
                      No orders placed yet.
                    </td>
                  </tr>
                ) : (
                  data.subOrders
                    .filter(
                      (s) =>
                        !q ||
                        `${s.subOrderNumber} ${s.storeName} ${s.shippingName} ${s.shippingCity}`
                          .toLowerCase()
                          .includes(q)
                    )
                    .map((s) => (
                      <tr key={s.id} className="hover:bg-[#FBF9F5]">
                        <td className="py-3 px-4">
                          <p className="font-mono font-semibold text-[#191815]">
                            {s.subOrderNumber}
                          </p>
                          <p className="text-[#7A746B]">
                            {formatShortDate(s.createdAt)}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#191815]">
                            {s.shippingName} ({s.shippingPhone})
                          </p>
                          <p className="text-[#7A746B]">
                            {s.shippingAddress}, {s.shippingCity}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-[#524E48]">
                          {s.storeName}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#191815]">
                          {formatFulfillmentStatus(s.fulfillmentStatus)}
                        </td>
                        <td className="py-3 px-4 text-[#524E48]">
                          {formatCodStatus(s.codStatus)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatPrice(s.subtotalCents + s.shippingCents)}
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          {s.fulfillmentStatus === 'pending' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleOrderAdvance(s.id, 'confirmed')
                              }
                              className="px-2 py-1 text-white bg-[#1C4532] rounded-sm cursor-pointer"
                            >
                              Confirm
                            </button>
                          )}
                          {s.fulfillmentStatus === 'confirmed' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleOrderAdvance(s.id, 'shipped')
                              }
                              className="px-2 py-1 text-white bg-[#1C4532] rounded-sm cursor-pointer"
                            >
                              Dispatch
                            </button>
                          )}
                          {s.fulfillmentStatus === 'shipped' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleOrderAdvance(s.id, 'delivered')
                              }
                              className="px-2 py-1 text-white bg-[#1C4532] rounded-sm cursor-pointer"
                            >
                              Mark Delivered
                            </button>
                          )}
                          {s.fulfillmentStatus === 'delivered' &&
                            s.codStatus === 'collected_by_seller' && (
                              <button
                                type="button"
                                onClick={() => handleReconcileCod(s.id)}
                                className="px-2 py-1 text-white bg-[#1C4532] rounded-sm cursor-pointer"
                              >
                                Reconcile COD
                              </button>
                            )}
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        ) : section === 'crm' && data ? (
          <div className="space-y-6">
            {/* Partner Bookstores / Sellers */}
            <div className="bg-white border border-[#DFD8CC] rounded-sm overflow-x-auto">
              <div className="px-4 py-3 bg-[#F2EDE4] border-b border-[#DFD8CC] text-xs font-semibold text-[#191815]">
                Partner Bookstores &amp; Sellers ({data.sellers.length})
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DFD8CC] text-[#7A746B]">
                    <th className="py-2.5 px-4">Storefront</th>
                    <th className="py-2.5 px-4">Owner</th>
                    <th className="py-2.5 px-4">City &amp; Contact</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFD8CC]">
                  {data.sellers.map((s) => (
                    <tr key={s.id}>
                      <td className="py-3 px-4 font-medium text-[#191815]">
                        {s.storeName}
                      </td>
                      <td className="py-3 px-4 text-[#524E48]">
                        {s.ownerEmail}
                      </td>
                      <td className="py-3 px-4 text-[#524E48]">
                        {s.city} · <span className="font-mono">{s.phone}</span>
                      </td>
                      <td className="py-3 px-4 font-semibold capitalize">
                        <span
                          className={
                            s.verificationStatus === 'approved'
                              ? 'text-[#1C4532]'
                              : s.verificationStatus === 'suspended'
                                ? 'text-[#7C2D28]'
                                : 'text-[#9A5B13]'
                          }
                        >
                          {s.verificationStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        {s.verificationStatus !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => handleSellerStatus(s.id, 'approved')}
                            className="px-2.5 py-1 text-white bg-[#1C4532] rounded-sm cursor-pointer"
                          >
                            Approve
                          </button>
                        )}
                        {s.verificationStatus !== 'suspended' && (
                          <button
                            type="button"
                            onClick={() =>
                              handleSellerStatus(s.id, 'suspended')
                            }
                            className="px-2.5 py-1 text-[#7C2D28] border border-[#7C2D28]/30 rounded-sm cursor-pointer"
                          >
                            Suspend
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Registered Buyers & CRM Directory */}
            <div className="bg-white border border-[#DFD8CC] rounded-sm overflow-x-auto">
              <div className="px-4 py-3 bg-[#F2EDE4] border-b border-[#DFD8CC] text-xs font-semibold text-[#191815]">
                Customer Accounts &amp; CRM ({data.buyers.length})
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DFD8CC] text-[#7A746B]">
                    <th className="py-2.5 px-4">Name</th>
                    <th className="py-2.5 px-4">Email</th>
                    <th className="py-2.5 px-4">Role</th>
                    <th className="py-2.5 px-4 text-right">Orders</th>
                    <th className="py-2.5 px-4 text-right">Lifetime Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFD8CC]">
                  {data.buyers
                    .filter(
                      (b) =>
                        !q ||
                        `${b.fullName} ${b.email}`.toLowerCase().includes(q)
                    )
                    .map((b) => (
                      <tr key={b.id}>
                        <td className="py-2.5 px-4 font-medium text-[#191815]">
                          {b.fullName || '—'}
                        </td>
                        <td className="py-2.5 px-4 text-[#524E48]">
                          {b.email}
                        </td>
                        <td className="py-2.5 px-4 capitalize text-[#524E48]">
                          {b.role}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {b.orderCount}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {formatPrice(b.totalSpentCents)}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : section === 'finance' && data ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-white border border-[#DFD8CC] rounded-sm">
                <p className="text-xs text-[#7A746B]">Delivered Gross Sales</p>
                <p className="font-mono text-xl font-semibold tabular-nums text-[#191815] mt-1">
                  {formatPrice(data.kpis.totalGmvCents)}
                </p>
              </div>
              <div className="p-4 bg-white border border-[#DFD8CC] rounded-sm">
                <p className="text-xs text-[#7A746B]">
                  Platform Commission Earned
                </p>
                <p className="font-mono text-xl font-semibold tabular-nums text-[#1C4532] mt-1">
                  {formatPrice(data.kpis.totalCommissionCents)}
                </p>
              </div>
              <div className="p-4 bg-white border border-[#DFD8CC] rounded-sm">
                <p className="text-xs text-[#7A746B]">
                  Unreconciled COD Commission
                </p>
                <p className="font-mono text-xl font-semibold tabular-nums text-[#7C2D28] mt-1">
                  {formatPrice(data.kpis.openCodCommissionCents)}
                </p>
              </div>
            </div>

            {/* Real Submission Breakdown */}
            <div className="bg-white border border-[#DFD8CC] rounded-sm overflow-hidden">
              <div className="px-4 py-3 bg-[#F2EDE4] border-b border-[#DFD8CC] text-xs font-semibold text-[#191815]">
                Acquisition Volume by Method
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <tbody className="divide-y divide-[#DFD8CC]">
                  {data.analytics.methodBreakdown.map((m) => (
                    <tr key={m.method}>
                      <td className="py-2.5 px-4 font-medium text-[#191815]">
                        {formatSellingMethod(m.method)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {m.count} {m.count === 1 ? 'submission' : 'submissions'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Ledger Entries */}
            <div className="bg-white border border-[#DFD8CC] rounded-sm overflow-x-auto">
              <div className="px-4 py-3 bg-[#F2EDE4] border-b border-[#DFD8CC] text-xs font-semibold text-[#191815] flex items-center gap-2">
                <DollarSign className="w-3.5 h-3.5 text-[#1C4532]" />
                <span>Immutable Financial Ledger</span>
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DFD8CC] text-[#7A746B]">
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Store</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Description</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Amount (NPR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DFD8CC]">
                  {data.ledger.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#7A746B]">
                        No financial ledger entries recorded yet.
                      </td>
                    </tr>
                  ) : (
                    data.ledger.map((entry) => (
                      <tr key={entry.id}>
                        <td className="py-2.5 px-4 font-mono tabular-nums text-[#524E48]">
                          {formatShortDate(entry.createdAt)}
                        </td>
                        <td className="py-2.5 px-4 font-medium text-[#191815]">
                          {entry.storeName}
                        </td>
                        <td className="py-2.5 px-4 text-[#524E48]">
                          {entry.entryType.replace('_', ' ')}
                        </td>
                        <td className="py-2.5 px-4 text-[#524E48]">
                          {entry.description}
                        </td>
                        <td className="py-2.5 px-4">
                          {formatCodStatus(entry.settlementStatus)}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${
                            entry.amountCents < 0
                              ? 'text-[#7C2D28]'
                              : 'text-[#1C4532]'
                          }`}
                        >
                          {formatPrice(entry.amountCents)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-2xl bg-white border border-[#DFD8CC] rounded-sm p-6 space-y-5 text-xs"
          >
            <h2 className="text-base font-semibold text-[#191815] border-b border-[#DFD8CC] pb-3">
              Marketplace &amp; Delivery Configuration
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1.5 font-medium text-[#191815]">
                <span>Commission Rate (%)</span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="50"
                  value={commissionPct}
                  onChange={(e) => setCommissionPct(e.target.value)}
                  className={`${inputClassName} font-mono`}
                />
              </label>

              <label className="block space-y-1.5 font-medium text-[#191815]">
                <span>COD Delivery Fee (NPR)</span>
                <input
                  type="number"
                  min="0"
                  value={codFeeNpr}
                  onChange={(e) => setCodFeeNpr(e.target.value)}
                  className={`${inputClassName} font-mono`}
                />
              </label>

              <label className="block space-y-1.5 font-medium text-[#191815]">
                <span>Free Shipping Above (NPR)</span>
                <input
                  type="number"
                  min="0"
                  value={freeThresholdNpr}
                  onChange={(e) => setFreeThresholdNpr(e.target.value)}
                  className={`${inputClassName} font-mono`}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5 font-medium text-[#191815]">
                <span>Support Phone (Nepal)</span>
                <input
                  type="text"
                  value={supportPhone}
                  onChange={(e) => setSupportPhone(e.target.value)}
                  className={`${inputClassName} font-mono`}
                />
              </label>
              <label className="block space-y-1.5 font-medium text-[#191815]">
                <span>Support Email</span>
                <input
                  type="email"
                  value={supportEmail}
                  onChange={(e) => setSupportEmail(e.target.value)}
                  className={inputClassName}
                />
              </label>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-medium text-white bg-[#1C4532] hover:bg-[#143325] rounded-sm cursor-pointer"
            >
              Save Settings
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
