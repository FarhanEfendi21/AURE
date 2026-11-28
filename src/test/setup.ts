import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Work around jsdom 26 + Node undici cross-realm AbortSignal mismatch used by React Router v7 data routers
const OriginalRequest = globalThis.Request;
if (typeof OriginalRequest === 'function' && typeof AbortController === 'function') {
  try {
    new OriginalRequest('http://localhost/', { signal: new AbortController().signal });
  } catch {
    globalThis.Request = class JsdomCompatibleRequest extends OriginalRequest {
      constructor(input: RequestInfo | URL, init?: RequestInit) {
        if (init?.signal) {
          const { signal: _crossRealmSignal, ...rest } = init;
          super(input, rest);
          return;
        }
        super(input, init);
      }
    };
  }
}

afterEach(() => {
  cleanup();
});
