import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSeo } from '../lib/seo.js';
import { api, errorMessage } from '../lib/api.js';
import { formatMoney } from '../lib/format.js';
import { P } from '../lib/paths.js';
import { PageHero } from '../components/PageHero.jsx';

/**
 * The redirect from Stripe is NOT proof of payment. This page asks the API,
 * which only reports "paid" after a verified webhook or a server-to-Stripe check,
 * and polls briefly while the payment is still being confirmed.
 */
export default function DonateSuccess() {
  const [params] = useSearchParams();
  const sessionId = params.get('session_id');
  const [state, setState] = useState({ status: sessionId ? 'checking' : 'missing' });
  useSeo({ title: 'Thank you | Christ Vision Ministries', description: 'Thank you for your gift to Christ Vision Ministries Global.', path: P.donateSuccess, noindex: true });

  useEffect(() => {
    if (!sessionId) return undefined;
    let tries = 0;
    let timer;
    let stop = false;
    const poll = async () => {
      try {
        const { data } = await api.get(`/donations/session/${encodeURIComponent(sessionId)}`);
        if (stop) return;
        setState({ status: data.status, data });
        if (data.status === 'pending' && tries++ < 10) timer = setTimeout(poll, 2500);
      } catch (err) {
        if (!stop) setState({ status: 'error', message: errorMessage(err) });
      }
    };
    poll();
    return () => { stop = true; clearTimeout(timer); };
  }, [sessionId]);

  const d = state.data;
  const amount = d ? formatMoney(d.amountCents, d.currency) : '';
  const content = {
    checking: { title: 'Confirming\n*your gift…*', body: 'Please wait a moment while we confirm your payment with Stripe.' },
    pending: { title: 'Almost\n*there.*', body: 'Your payment is still being confirmed. Some payment methods take a little longer — you will receive an email receipt as soon as it completes. You can safely close this page.' },
    paid: { title: `Thank you${d?.donorFirstName ? `,\n*${d.donorFirstName}.*` : '\n*for your gift.*'}`, body: `Your ${d?.frequency === 'monthly' ? 'monthly ' : ''}gift of ${amount} has been received. A receipt is on its way to your email. Thank you for partnering with us.` },
    failed: { title: 'Payment\n*not completed.*', body: 'Your payment could not be completed and you have not been charged. Please try again or use a different payment method.' },
    expired: { title: 'Checkout\n*expired.*', body: 'This checkout session expired before payment was completed. No payment was taken.' },
    refunded: { title: 'Gift\n*refunded.*', body: 'This gift has been refunded.' },
    missing: { title: 'Nothing\n*to show here.*', body: 'We could not find a donation reference. If you completed a gift, check your email for a receipt.' },
    error: { title: 'We couldn’t\n*check this gift.*', body: state.message },
  }[state.status] || { title: 'Thank you', body: '' };
  return (
    <PageHero label="Donation status" eyebrow="Give" title={content.title} intro={content.body}>
      <span role="status" aria-live="polite">Status: {state.status === 'checking' ? 'confirming' : state.status}</span>
      <span style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {['failed', 'expired', 'missing', 'error'].includes(state.status) && <Link className="btn btn-gold" to={P.donate}>Try again <span aria-hidden="true">→</span></Link>}
        <Link className="btn btn-ghost-ink" to={P.home}>Back to home</Link>
      </span>
    </PageHero>
  );
}
