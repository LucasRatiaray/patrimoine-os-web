/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeEach, vi, type MockInstance } from 'vitest';
import { apiClient } from './apiClient';
import { useAuthStore } from '../store/authStore';
import axios from 'axios';

describe('apiClient Request Interceptor', () => {
  beforeEach(() => {
    useAuthStore.getState().logout();
  });

  it('should not add Authorization header if no token is in store', async () => {
    const handler = (apiClient.interceptors.request as any).handlers[0].fulfilled;
    const config = { headers: {} };
    const result = await handler(config);
    expect(result.headers.Authorization).toBeUndefined();
  });

  it('should add Authorization header if token is in store', async () => {
    useAuthStore.setState({ accessToken: 'test-access-token' });
    const handler = (apiClient.interceptors.request as any).handlers[0].fulfilled;
    const config = { headers: {} };
    const result = await handler(config);
    expect(result.headers.Authorization).toBe('Bearer test-access-token');
  });

  it('refreshes once before the request when the user is logged in without a token', async () => {
    // Après un rechargement : l'utilisateur est persisté, pas le jeton d'accès.
    useAuthStore.setState({ user: { id: 'u1' } as any, accessToken: null });
    const postSpy = vi.spyOn(axios, 'post').mockResolvedValue({
      data: { accessToken: 'fresh-token' },
    });
    const handler = (apiClient.interceptors.request as any).handlers[0].fulfilled;

    const [first, second] = await Promise.all([
      handler({ url: '/properties', headers: {} }),
      handler({ url: '/tenants', headers: {} }),
    ]);

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(first.headers.Authorization).toBe('Bearer fresh-token');
    expect(second.headers.Authorization).toBe('Bearer fresh-token');
    postSpy.mockRestore();
  });
});

describe('apiClient Response Interceptor', () => {
  let axiosPostSpy: MockInstance;

  beforeEach(() => {
    useAuthStore.getState().logout();
    vi.restoreAllMocks();
  });

  it('should trigger token refresh on 401 error', async () => {
    useAuthStore.setState({ refreshToken: 'test-refresh-token' });

    axiosPostSpy = vi.spyOn(axios, 'post').mockResolvedValue({
      data: { accessToken: 'new-access-token', refreshToken: 'new-refresh-token' },
    });

    // Mock the apiClient function to resolve when called again
    vi.spyOn(apiClient, 'request').mockResolvedValue({ data: 'success' } as any);

    const errorHandler = (apiClient.interceptors.response as any).handlers[0].rejected;

    const mockError = {
      response: { status: 401 },
      config: {
        headers: {},
        url: '/test',
        adapter: async (config: any) => {
          return { data: 'success', status: 200, statusText: 'OK', headers: {}, config } as any;
        },
      },
    };

    await errorHandler(mockError);

    expect(axiosPostSpy).toHaveBeenCalledWith(
      expect.stringContaining('/auth/refresh'),
      { refreshToken: 'test-refresh-token' },
      { withCredentials: true },
    );

    expect(useAuthStore.getState().accessToken).toBe('new-access-token');
    expect(useAuthStore.getState().refreshToken).toBe('new-refresh-token');
  });

  it('should logout and reject on refresh failure', async () => {
    useAuthStore.setState({ refreshToken: 'invalid-refresh-token' });

    axiosPostSpy = vi.spyOn(axios, 'post').mockRejectedValue(new Error('Invalid Refresh'));

    const errorHandler = (apiClient.interceptors.response as any).handlers[0].rejected;

    const mockError = {
      response: { status: 401 },
      config: {
        headers: {},
        url: '/test',
        adapter: async (config: any) => {
          return {
            data: 'error',
            status: 400,
            statusText: 'Bad Request',
            headers: {},
            config,
          } as any;
        },
      },
    };

    await expect(errorHandler(mockError)).rejects.toThrow('Invalid Refresh');

    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().refreshToken).toBeNull();
  });

  it('should not trigger token refresh on auth routes (e.g. /auth/login)', async () => {
    axiosPostSpy = vi.spyOn(axios, 'post');
    const errorHandler = (apiClient.interceptors.response as any).handlers[0].rejected;

    const mockError = {
      response: { status: 401, data: { code: 'TWO_FACTOR_REQUIRED' } },
      config: {
        headers: {},
        url: '/auth/login',
      },
    };

    await expect(errorHandler(mockError)).rejects.toEqual(mockError);
    expect(axiosPostSpy).not.toHaveBeenCalled();
  });
});
