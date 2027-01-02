import assert from 'node:assert/strict';
import test from 'node:test';
import { requireTrustedOrigin } from '../src/middleware/csrf.js';

function createReq({ method = 'POST', origin, secFetchSite } = {}) {
  const headers = {};
  if (origin !== undefined) headers.origin = origin;
  if (secFetchSite !== undefined) headers['sec-fetch-site'] = secFetchSite;
  return {
    method,
    get(name) {
      return headers[name.toLowerCase()];
    },
  };
}

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

const allowed = ['https://rds-computer.vercel.app', 'http://localhost:5173'];

test('allows trusted production Vercel origin even when browser sends Sec-Fetch-Site: cross-site', () => {
  const middleware = requireTrustedOrigin(allowed);
  const req = createReq({
    method: 'POST',
    origin: 'https://rds-computer.vercel.app',
    secFetchSite: 'cross-site',
  });
  const res = createRes();
  let nextCalled = false;

  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.equal(res.statusCode, 200);
});

test('allows localhost development origin on mutating requests', () => {
  const middleware = requireTrustedOrigin(allowed);
  const req = createReq({
    method: 'POST',
    origin: 'http://localhost:5173',
    secFetchSite: 'same-site',
  });
  const res = createRes();
  let nextCalled = false;

  middleware(req, res, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});

test('rejects untrusted or missing origin on mutating requests with 403', () => {
  const middleware = requireTrustedOrigin(allowed);

  for (const badOrigin of [undefined, '', 'https://evil.example', '*']) {
    const req = createReq({
      method: 'POST',
      origin: badOrigin,
      secFetchSite: 'cross-site',
    });
    const res = createRes();
    let nextCalled = false;

    middleware(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 403);
    assert.equal(res.body?.message, 'Request origin is not allowed.');
  }
});

test('ignores wildcard entries in allowedOrigins and allows safe GET requests', () => {
  const middleware = requireTrustedOrigin(['*']);
  const postReq = createReq({ method: 'POST', origin: 'https://any.example' });
  const postRes = createRes();
  let postNext = false;
  middleware(postReq, postRes, () => {
    postNext = true;
  });
  assert.equal(postNext, false);
  assert.equal(postRes.statusCode, 403);

  const getReq = createReq({ method: 'GET' });
  const getRes = createRes();
  let getNext = false;
  middleware(getReq, getRes, () => {
    getNext = true;
  });
  assert.equal(getNext, true);
});
