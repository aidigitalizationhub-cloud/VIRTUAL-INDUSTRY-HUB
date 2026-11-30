// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('better-auth/react', () => ({ createAuthClient: () => ({ useSession: vi.fn(), signIn: {}, signUp: {}, signOut: vi.fn() }) }));

describe('admin email authentication fetch contract', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('uses literal POST methods for explicit email sign-in and sign-out requests', async () => {
    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ user: { id: 'user-1' } }) });
    vi.stubGlobal('fetch', fetch);
    const { signInWithEmail, signOutWithEmail } = await import('./auth-client');

    await signInWithEmail('admin@example.test', 'password');
    await signOutWithEmail();

    expect(fetch).toHaveBeenNthCalledWith(1, expect.stringMatching(/\/api\/auth\/sign-in\/email$/), expect.objectContaining({ method: 'POST', credentials: 'include' }));
    expect(fetch).toHaveBeenNthCalledWith(2, expect.stringMatching(/\/api\/auth\/sign-out$/), expect.objectContaining({ method: 'POST', credentials: 'include' }));
    for (const [, init] of fetch.mock.calls) expect(typeof init.method).toBe('string');
  });

  it('surfaces a failed sign-out response rather than silently keeping a rejected admin session', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    const { signOutWithEmail } = await import('./auth-client');
    await expect(signOutWithEmail()).rejects.toThrow('Sign-out failed (503).');
  });
});
