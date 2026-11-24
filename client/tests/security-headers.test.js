import { describe, expect, test } from 'vitest';
import { buildCsp, checkDeployContext } from '../scripts/security-headers.mjs';

describe('Content-Security-Policy', () => {
  test('allows the API origin and the embeds the site uses, nothing inline for scripts', () => {
    const csp = buildCsp({ apiUrl: 'https://cvm-api.onrender.com/' });
    expect(csp).toContain("connect-src 'self' https://cvm-api.onrender.com;");
    expect(csp).toContain("script-src 'self';");
    expect(csp).toMatch(/frame-src [^;]*https:\/\/www\.youtube-nocookie\.com[^;]*https:\/\/www\.google\.com/);
    expect(csp).toMatch(/img-src [^;]*https:\/\/i\.ytimg\.com/);
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  });
  test('rejects a malformed API URL instead of emitting a broken policy', () => {
    expect(() => buildCsp({ apiUrl: 'not a url' })).toThrow(/VITE_API_URL/);
  });
});

describe('Netlify deploy-context guard', () => {
  test('production must call an https, non-staging API', () => {
    expect(checkDeployContext({ context: 'production', apiUrl: '' }).errors[0]).toMatch(/must be set/);
    expect(checkDeployContext({ context: 'production', apiUrl: 'http://api.example.org' }).errors[0]).toMatch(/https/);
    expect(checkDeployContext({ context: 'production', apiUrl: 'https://cvm-api-staging.onrender.com' }).errors[0]).toMatch(/non-production API/);
    expect(checkDeployContext({ context: 'production', apiUrl: 'https://cvm-api.onrender.com', siteEnv: 'staging' }).errors[0]).toMatch(/VITE_SITE_ENV/);
    expect(checkDeployContext({ context: 'production', apiUrl: 'https://cvm-api.onrender.com', siteEnv: 'production' })).toEqual({ errors: [], noindex: false });
  });
  test('the API URL must be an origin only (the app appends /api itself)', () => {
    expect(checkDeployContext({ context: 'production', apiUrl: 'https://cvm-api-x1.onrender.com/api' }).errors[0]).toMatch(/origin only.*use "https:\/\/cvm-api-x1\.onrender\.com"/);
    expect(checkDeployContext({ context: 'production', apiUrl: 'https://cvm-api-x1.onrender.com/?a=1' }).errors[0]).toMatch(/origin only/);
    expect(checkDeployContext({ context: 'production', apiUrl: 'https://cvm-api-x1.onrender.com/' }).errors).toEqual([]);
  });
  test('staging and preview builds also require an https API URL', () => {
    expect(checkDeployContext({ context: 'branch-deploy', apiUrl: '' }).errors[0]).toMatch(/must be set for the branch-deploy build/);
    expect(checkDeployContext({ context: 'deploy-preview', apiUrl: undefined }).errors[0]).toMatch(/must be set/);
    expect(checkDeployContext({ context: 'branch-deploy', apiUrl: 'http://cvm-api-staging.onrender.com' }).errors[0]).toMatch(/https/);
  });
  test('staging and previews are noindexed; local builds are untouched', () => {
    expect(checkDeployContext({ context: 'branch-deploy', apiUrl: 'https://cvm-api-staging.onrender.com' })).toEqual({ errors: [], noindex: true });
    expect(checkDeployContext({ context: 'deploy-preview', apiUrl: 'https://cvm-api-staging.onrender.com' }).noindex).toBe(true);
    expect(checkDeployContext({ context: undefined, apiUrl: '' })).toEqual({ errors: [], noindex: false });
  });
});
