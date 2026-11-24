import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { adminApi, downloadFile } from '../adminApi.js';
import { errorMessage } from '../../lib/api.js';
import { Badge, Confirm, Pager, statusTone } from '../ui.jsx';
import { fmtDate, fmtMoney } from '../util.js';
import { useAuth } from '../auth.jsx';

const donorName = (d) => (d.donor?.isAnonymous ? <><em>Anonymous</em> <span className="a-help">({d.donor.name || 'no name'})</span></> : d.donor?.name || '—');

export function Donations({ notify }) {
  const { can } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'payments';
  const f = Object.fromEntries(['status', 'frequency', 'q', 'from', 'to', 'page'].map((k) => [k, params.get(k) || '']));
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const upd = (k, v) => { const p = new URLSearchParams(params); if (v) p.set(k, v); else p.delete(k); if (k !== 'page') p.delete('page'); setParams(p); };
  const query = { status: f.status || undefined, frequency: f.frequency || undefined, q: f.q || undefined, from: f.from || undefined, to: f.to ? `${f.to}T23:59:59` : undefined };
  const load = useCallback(() => {
    const url = tab === 'recurring' ? '/admin/donations/recurring' : '/admin/donations';
    return adminApi.get(url, { params: { ...query, page: f.page || 1, limit: 25 } }).then((r) => { setData(r.data); setError(''); }).catch((e) => setError(errorMessage(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, params.toString()]);
  useEffect(() => { load(); }, [load]);
  const cancel = async (id) => { try { await adminApi.post(`/admin/donations/recurring/${id}/cancel`); notify({ text: 'Monthly gift canceled at Stripe.' }); load(); } catch (e) { setError(errorMessage(e)); } };
  const usd = data?.paidTotals?.find((t) => t.currency === 'usd');
  return (
    <section className="a-page">
      <header className="a-head">
        <div><h1>Donations</h1><p className="a-sub">Records are created by Stripe Checkout and only marked paid by verified Stripe webhooks.</p></div>
        {tab === 'payments' && <button type="button" className="a-btn" onClick={() => downloadFile('/admin/donations/export.csv', query, 'donations.csv').catch((e) => setError(errorMessage(e)))}>Export CSV</button>}
      </header>
      <div className="a-tabs">
        <button type="button" className={tab === 'payments' ? 'is-on' : ''} onClick={() => setParams({})}>Payments</button>
        <button type="button" className={tab === 'recurring' ? 'is-on' : ''} onClick={() => setParams({ tab: 'recurring' })}>Monthly gifts</button>
      </div>
      <div className="a-toolbar">
        <input type="search" placeholder="Search name, email or Stripe ID…" defaultValue={f.q} onKeyDown={(e) => e.key === 'Enter' && upd('q', e.currentTarget.value)} onBlur={(e) => upd('q', e.target.value)} aria-label="Search" />
        <select value={f.status} onChange={(e) => upd('status', e.target.value)} aria-label="Status">
          <option value="">Status: all</option>
          {(tab === 'recurring' ? ['active', 'past_due', 'canceled', 'incomplete', 'unpaid'] : ['paid', 'pending', 'failed', 'canceled', 'expired', 'refunded']).map((s) => <option key={s}>{s}</option>)}
        </select>
        {tab === 'payments' && <>
          <select value={f.frequency} onChange={(e) => upd('frequency', e.target.value)} aria-label="Type"><option value="">Type: all</option><option value="one-time">One-time</option><option value="monthly">Monthly</option></select>
          <label className="a-inline">From <input type="date" value={f.from} onChange={(e) => upd('from', e.target.value)} /></label>
          <label className="a-inline">To <input type="date" value={f.to} onChange={(e) => upd('to', e.target.value)} /></label>
        </>}
      </div>
      {error && <div className="a-alert">{error}</div>}
      {tab === 'payments' && usd && <p className="a-total">Paid in this view: <strong>{fmtMoney(usd.totalCents)}</strong> from {usd.count} gift{usd.count === 1 ? '' : 's'}</p>}
      <div className="a-table-wrap">
        {tab === 'payments' ? (
          <table className="a-table">
            <thead><tr><th>Date</th><th>Donor</th><th>Amount</th><th>Type</th><th>Fund</th><th>Status</th></tr></thead>
            <tbody>
              {data?.items?.map((d) => (
                <tr key={d._id}>
                  <td><Link to={d._id}>{fmtDate(d.paidAt || d.createdAt)}</Link></td>
                  <td>{donorName(d)}<div className="a-help">{d.donor?.email}</div></td>
                  <td>{fmtMoney(d.amountCents, d.currency)}</td><td>{d.frequency}</td><td>{d.fund}</td>
                  <td><Badge tone={statusTone(d.status)}>{d.status}</Badge>{d.needsReview && <Badge tone="bad">needs review</Badge>}{d.recoveredFromStripe && <Badge tone="info">recovered</Badge>}{d.status === 'paid' && d.refundedCents > 0 && <Badge tone="warn">partly refunded</Badge>}{d.stripe?.livemode === false && <Badge tone="neutral">test</Badge>}</td>
                </tr>
              ))}
              {data && !data.items?.length && <tr><td colSpan={6} className="a-empty">No donations match.</td></tr>}
            </tbody>
          </table>
        ) : (
          <table className="a-table">
            <thead><tr><th>Donor</th><th>Amount</th><th>Payments</th><th>Last payment</th><th>Status</th><th /></tr></thead>
            <tbody>
              {data?.items?.map((r) => (
                <tr key={r._id}>
                  <td>{donorName(r)}<div className="a-help">{r.donor?.email}</div></td>
                  <td>{fmtMoney(r.amountCents, r.currency)}/mo</td><td>{r.paymentsCount} · {fmtMoney(r.totalPaidCents, r.currency)}</td><td>{fmtDate(r.lastPaymentAt)}</td>
                  <td><Badge tone={statusTone(r.status)}>{r.status}</Badge></td>
                  <td>{r.status !== 'canceled' && can('donations:manage') && <Confirm label="Cancel gift" confirmLabel="Confirm cancel at Stripe" onConfirm={() => cancel(r._id)} className="a-btn a-btn-sm a-btn-danger" />}</td>
                </tr>
              ))}
              {data && !data.items?.length && <tr><td colSpan={6} className="a-empty">No monthly gifts yet.</td></tr>}
            </tbody>
          </table>
        )}
      </div>
      <Pager page={data?.page} pages={data?.pages} onPage={(p) => upd('page', String(p))} />
    </section>
  );
}

export function DonationDetail() {
  const { id } = useParams();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { adminApi.get(`/admin/donations/${id}`).then((r) => setD(r.data)).catch((e) => setError(errorMessage(e))); }, [id]);
  if (!d) return <section className="a-page">{error ? <div className="a-alert">{error}</div> : <p>Loading…</p>}</section>;
  const dash = d.stripe?.livemode ? 'https://dashboard.stripe.com' : 'https://dashboard.stripe.com/test';
  return (
    <section className="a-page">
      <header className="a-head"><div><Link to=".." className="a-back">← Donations</Link><h1>{fmtMoney(d.amountCents, d.currency)} · {d.frequency}</h1><div className="a-meta"><Badge tone={statusTone(d.status)}>{d.status}</Badge>{d.stripe?.livemode === false && <Badge>test mode</Badge>}</div></div></header>
      <div className="a-panel">
        <dl className="a-dl">
          <dt>Donor</dt><dd>{d.donor.name || '—'} {d.donor.isAnonymous && <Badge tone="info">Asked to remain anonymous</Badge>}</dd>
          <dt>Email</dt><dd>{d.donor.email}</dd>
          {d.donor.message && <><dt>Message</dt><dd>{d.donor.message}</dd></>}
          <dt>Fund</dt><dd>{d.fund}</dd>
          <dt>Created</dt><dd>{fmtDate(d.createdAt)}</dd>
          <dt>Paid</dt><dd>{fmtDate(d.paidAt)}</dd>
          {d.refundedCents > 0 && <><dt>Refunded</dt><dd>{fmtMoney(d.refundedCents, d.currency)}{d.refundedAt ? ` on ${fmtDate(d.refundedAt)}` : ''}</dd></>}
          <dt>Receipt email</dt><dd>{d.receiptEmailSentAt ? `Sent ${fmtDate(d.receiptEmailSentAt)}` : 'Not sent'}</dd>
          {d.failureReason && <><dt>Failure</dt><dd>{d.failureReason}</dd></>}
          {d.needsReview && <><dt>Needs review</dt><dd>{d.reviewReason} — check this payment in the Stripe Dashboard before acting.</dd></>}
          {d.stripe?.paymentIntentId && <><dt>Payment</dt><dd><a href={`${dash}/payments/${d.stripe.paymentIntentId}`} target="_blank" rel="noreferrer">{d.stripe.paymentIntentId} ↗</a></dd></>}
          {d.stripe?.invoiceId && <><dt>Invoice</dt><dd><a href={`${dash}/invoices/${d.stripe.invoiceId}`} target="_blank" rel="noreferrer">{d.stripe.invoiceId} ↗</a></dd></>}
          {d.stripe?.subscriptionId && <><dt>Subscription</dt><dd><a href={`${dash}/subscriptions/${d.stripe.subscriptionId}`} target="_blank" rel="noreferrer">{d.stripe.subscriptionId} ↗</a></dd></>}
          {d.stripe?.customerId && <><dt>Customer</dt><dd><a href={`${dash}/customers/${d.stripe.customerId}`} target="_blank" rel="noreferrer">{d.stripe.customerId} ↗</a></dd></>}
        </dl>
      </div>
    </section>
  );
}
