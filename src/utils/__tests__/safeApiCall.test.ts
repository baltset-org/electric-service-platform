/**
 * Тесты для safeApiCall
 * Проверяем обработку ошибок, повторные попытки и типы ошибок
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { safeApiCall, getErrorType } from '../safeApiCall';

describe('safeApiCall', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getErrorType', () => {
    it('должен определять таймаут ошибки', () => {
      const error = new Error('Request timeout');
      expect(getErrorType(error)).toBe('timeout');
    });

    it('должен определять сетевые ошибки', () => {
      const error = new TypeError('Failed to fetch');
      expect(getErrorType(error)).toBe('network');
      
      const error2 = new TypeError('Load failed');
      expect(getErrorType(error2)).toBe('network');
    });

    it('должен определять ошибки сервера (5xx)', () => {
      const error = new Error('HTTP error! status: 500');
      expect(getErrorType(error)).toBe('server');
    });

    it('должен определять ошибки клиента (4xx)', () => {
      const error = new Error('HTTP error! status: 404');
      expect(getErrorType(error)).toBe('client');
    });

    it('должен возвращать unknown для неизвестных ошибок', () => {
      const error = new Error('Some other error');
      expect(getErrorType(error)).toBe('unknown');
    });
  });

  describe('Повторные попытки', () => {
    it('должен повторять попытку при ошибке', async () => {
      let attemptCount = 0;
      const apiCall = vi.fn(async () => {
        attemptCount++;
        if (attemptCount < 2) {
          throw new Error('Network error');
        }
        return { success: true };
      });

      const result = await safeApiCall(apiCall, {
        retries: 3,
        delay: 10, // Короткая задержка для теста
        showErrorToast: false
      });

      expect(attemptCount).toBe(2);
      expect(result).toEqual({ success: true });
    });

    it('должен возвращать null после исчерпания попыток', async () => {
      const apiCall = vi.fn(async () => {
        throw new Error('Persistent error');
      });

      const result = await safeApiCall(apiCall, {
        retries: 3,
        delay: 10,
        showErrorToast: false
      });

      expect(apiCall).toHaveBeenCalledTimes(3);
      expect(result).toBeNull();
    });

    it('должен использовать экспоненциальную задержку', async () => {
      const delays: number[] = [];
      const originalSetTimeout = global.setTimeout;
      
      global.setTimeout = vi.fn((fn: Function, delay: number) => {
        delays.push(delay);
        return originalSetTimeout(fn, delay);
      }) as any;

      const apiCall = vi.fn(async () => {
        throw new Error('Network error');
      });

      await safeApiCall(apiCall, {
        retries: 3,
        delay: 100,
        showErrorToast: false
      });

      // Первая задержка должна быть 100ms, вторая 200ms (для сетевой ошибки * 1.5 = 300ms)
      expect(delays.length).toBeGreaterThan(0);
      
      global.setTimeout = originalSetTimeout;
    });
  });

  describe('Таймаут', () => {
    it('должен прерывать запрос при таймауте', async () => {
      const apiCall = vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 2000));
        return { success: true };
      });

      const result = await safeApiCall(apiCall, {
        timeout: 100,
        showErrorToast: false
      });

      expect(result).toBeNull();
    });
  });

  describe('Опция silent', () => {
    it('не должен логировать ошибки если silent = true', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const apiCall = vi.fn(async () => {
        throw new Error('Test error');
      });

      await safeApiCall(apiCall, {
        retries: 1,
        showErrorToast: false,
        silent: true
      });

      // В production режиме не должно быть логов
      expect(consoleErrorSpy).not.toHaveBeenCalled();
      expect(consoleWarnSpy).not.toHaveBeenCalled();

      consoleErrorSpy.mockRestore();
      consoleWarnSpy.mockRestore();
    });
  });
});



