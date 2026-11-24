import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../adminApi.js';
import { errorMessage } from '../../lib/api.js';
import { fmtMoney } from '../util.js';
import { useAuth } from '../auth.jsx';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [sys, setSys] = useState(null);
  useEffect(() => { adminApi.get('/admin/dashboard').then((r) => setD(r.data)).catch((e) => setError(errorMessage(e))); }, []);
  useEffect(() => { if (d?.donations) adminApi.get('/admin/system').then((r) => setSys(r.data)).catch(() => {}); }, [d]);
  if (error) return <section className="a-page"><div className="a-alert">{error}</div></section>;
  if (!d) return <section className="a-page"><p>Loading…</p></section>;
  const usd = (arr) => arr?.find((x) => x.currency === 'usd') || { totalCents: 0, count: 0 };
  const months = d.donations?.byMonth || [];
  const max = Math.max(1, ...months.map((m) => m.totalCents));
  return (
    <section className="a-page">
      <header className="a-head"><div><h1>Welcome, {user.name.split(' ')[0]}</h1><p className="a-sub">Signed in as {user.role}.</p></div></header>
      <div className="a-cards">
        {d.inbox && <>
          <Link to="prayer-requests?status=new" className="a-card"><span className="a-card-v">{d.inbox.newPrayers}</span><span className="a-card-k">New prayer requests</span></Link>
          <Link to="contacts?status=new" className="a-card"><span className="a-card-v">{d.inbox.newContacts}</span><span className="a-card-k">New messages</span></Link>
        </>}
        {d.donations && <>
          <Link to="donations" className="a-card"><span className="a-card-v">{fmtMoney(usd(d.donations.last30Days).totalCents)}</span><span className="a-card-k">Given · last 30 days ({usd(d.donations.last30Days).count} gifts)</span></Link>
          <Link to="donations?tab=recurring" className="a-card"><span className="a-card-v">{d.donations.activeMonthly.count}</span><span className="a-card-k">Active monthly gifts · {fmtMoney(usd(d.donations.activeMonthly.monthlyCents).totalCents)}/mo</span></Link>
        </>}
        <Link to="events" className="a-card"><span className="a-card-v">{d.content.upcomingEvents}</span><span className="a-card-k">Upcoming published events</span></Link>
      </div>

      {sys && (sys.donations.needsReview > 0 || sys.donations.unsentReceipts > 0 || sys.stripe !== 'live') && (
        <div className="a-panel">
          <h2>Payment health</h2>
          <ul className="a-checklist">
            {sys.environment && <li>Environment: <strong>{sys.environment}</strong></li>}
            <li>Stripe mode: <strong>{sys.stripe}</strong>{sys.stripe !== 'live' && ' — no real payments are being taken'}</li>
            {sys.donations.needsReview > 0 && <li><Link to="donations?status=pending">{sys.donations.needsReview} gift(s) need review</Link> — Stripe’s amount didn’t match the record.</li>}
            {sys.donations.unsentReceipts > 0 && <li>{sys.donations.unsentReceipts} receipt email(s) not sent yet — retried automatically every 5 minutes (email: {sys.email}).</li>}
          </ul>
        </div>
      )}

      {d.donations && (
        <div className="a-panel">
          <h2>Donations by month (paid, USD)</h2>
          {months.length ? (
            <div className="a-bars" role="img" aria-label="Donations by month">
              {months.filter((m) => m.currency === 'usd').map((m) => (
                <div className="a-bar" key={`${m.year}-${m.month}`} title={`${MONTHS[m.month - 1]} ${m.year}: ${fmtMoney(m.totalCents)} (${m.count})`}>
                  <span className="a-bar-fill" style={{ height: `${Math.max(4, (m.totalCents / max) * 100)}%` }} />
                  <span className="a-bar-v">{fmtMoney(m.totalCents).replace('.00', '')}</span>
                  <span className="a-bar-k">{MONTHS[m.month - 1]}</span>
                </div>
              ))}
            </div>
          ) : <p className="a-empty">No paid donations recorded yet.</p>}
        </div>
      )}

      <div className="a-panel">
        <h2>Website content</h2>
        <p className="a-sub">Pages, ministries, leadership, photos and videos are part of the website code (client/src/content/) and are updated by the web developer — see the README section “Updating website content”.</p>
      </div>
    </section>
  );
}
