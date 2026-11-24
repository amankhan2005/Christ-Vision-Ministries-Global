import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('../src/lib/api.js', async (orig) => {
  const real = await orig();
  return { ...real, api: { post: vi.fn(), get: vi.fn() } };
});
const { api } = await import('../src/lib/api.js');
const { PrayerContactPanel } = await import('../src/components/PrayerContactPanel.jsx');

beforeEach(() => { api.post.mockReset(); });

describe('Prayer & Contact panel', () => {
  test('"Submit anonymously" sends an anonymous request without name or phone', async () => {
    api.post.mockResolvedValue({ data: { ok: true, message: 'Received and kept private.' } });
    const u = userEvent.setup();
    render(<PrayerContactPanel />);
    await u.type(screen.getByPlaceholderText('Your name'), 'Grace');
    await u.click(screen.getByLabelText('Submit anonymously'));
    expect(screen.getByPlaceholderText('Not needed — anonymous')).toBeDisabled();
    expect(screen.queryByPlaceholderText('+1')).toBeNull();
    await u.type(screen.getByPlaceholderText('How can we pray with you?'), 'Please pray for my family.');
    await u.click(screen.getByRole('button', { name: /send prayer request/i }));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    const [url, body] = api.post.mock.calls[0];
    expect(url).toBe('/prayer-requests');
    expect(body).toMatchObject({ isAnonymous: true, name: '', phone: '', message: 'Please pray for my family.', website: '' });
    expect(typeof body.formStartedAt).toBe('number');
    expect(await screen.findByText('Received and kept private.')).toBeInTheDocument();
  });

  test('general enquiry posts to /contact with a default subject; API field errors are shown', async () => {
    api.post.mockRejectedValue({ response: { status: 400, data: { error: { message: 'Validation failed', details: [{ field: 'email', message: 'Please enter a valid email address' }] } } } });
    const u = userEvent.setup();
    render(<PrayerContactPanel tabs="both" />);
    await u.click(screen.getByRole('tab', { name: 'General inquiry' }));
    expect(screen.queryByLabelText('Submit anonymously')).toBeNull();
    await u.type(screen.getByPlaceholderText('Your name'), 'Mary Toe');
    await u.type(screen.getByPlaceholderText('you@example.com'), 'mary@example.com');
    await u.type(screen.getByPlaceholderText('How can we help?'), 'What time is service?');
    await u.click(screen.getByRole('button', { name: /send message/i }));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(api.post.mock.calls[0][0]).toBe('/contact');
    expect(api.post.mock.calls[0][1]).toMatchObject({ subject: 'General inquiry', reason: 'general', name: 'Mary Toe' });
    expect(await screen.findByText('Please enter a valid email address')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Validation failed');
  });
});

describe('Donate page', () => {
  test('validates the amount client-side and sends cents + frequency to checkout', async () => {
    api.get.mockResolvedValue({ data: { enabled: true, mode: 'test', currency: 'usd', minCents: 100, maxCents: 5000000, presetAmountsCents: [2500, 5000], funds: [{ key: 'general', label: 'General Giving' }], frequencies: ['one-time', 'monthly'] } });
    api.post.mockResolvedValue({ data: { url: 'https://checkout.stripe.com/c/pay/cs_test_x' } });
    const assign = vi.fn();
    Object.defineProperty(window, 'location', { value: { ...window.location, assign }, writable: true });
    const { default: Donate } = await import('../src/pages/Donate.jsx');
    const u = userEvent.setup();
    render(<MemoryRouter><Donate /></MemoryRouter>);
    await screen.findByText(/TEST MODE/);
    await u.click(screen.getByRole('radio', { name: 'Monthly' }));
    await u.type(screen.getByPlaceholderText('Other amount'), '0.50');
    await u.type(screen.getByPlaceholderText('you@example.com'), 'donor@example.com');
    await u.click(screen.getByRole('button', { name: /give/i }));
    expect(await screen.findByText(/between \$1 and \$50,000/)).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
    await u.clear(screen.getByPlaceholderText('Other amount'));
    await u.type(screen.getByPlaceholderText('Other amount'), '75.25');
    await u.click(screen.getByRole('button', { name: /give \$75\.25 monthly/i }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/donations/checkout', expect.objectContaining({ amountCents: 7525, frequency: 'monthly', fund: 'general', donor: { name: '', email: 'donor@example.com', message: '', isAnonymous: false } })));
    const first = api.post.mock.calls.find((c) => c[0] === '/donations/checkout')[1];
    expect(first.requestId).toMatch(/^[0-9a-f-]{36}$/); // idempotency key: a retry of the same gift reuses it
    await waitFor(() => expect(assign).toHaveBeenCalledWith('https://checkout.stripe.com/c/pay/cs_test_x'));
  });
});
