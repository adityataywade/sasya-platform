import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENQUIRY_CATEGORIES,
  validateAndSanitizeEnquiry,
  createEnquiryDispatcher,
  buildEnquiryMailto,
} from '../src/services/enquiry-service.js';

const VALID_PRODUCT_INPUT = {
  honeypot: '',
  name: '  Aarav   Mehta \r\n',
  email: 'AARAV@Example.COM ',
  organization: 'SunGrid Ops',
  category: 'Product enquiries',
  siteType: 'Commercial / industrial rooftop',
  panelCount: '120',
  arrayNotes: '2m x 1m modules',
  message: 'Interested in SCR Alpha A1 dry-sweep validation updates for our rooftop site.',
};

test('validates and sanitizes product enquiry with installation info', () => {
  const res = validateAndSanitizeEnquiry(VALID_PRODUCT_INPUT, { elapsedMs: 3000 });
  assert.equal(res.valid, true);
  assert.equal(res.isSpam, false);
  assert.equal(res.data.name, 'Aarav Mehta');
  assert.equal(res.data.email, 'aarav@example.com');
  assert.equal(res.data.installation.panelCount, 120);
  assert.equal(res.data.installation.siteType, 'Commercial / industrial rooftop');
});

test('omits installation details for non-product categories', () => {
  const res = validateAndSanitizeEnquiry(
    {
      ...VALID_PRODUCT_INPUT,
      category: 'Business partnerships',
    },
    { elapsedMs: 2500 }
  );
  assert.equal(res.valid, true);
  assert.equal(res.data.installation, null);
  assert.ok(ENQUIRY_CATEGORIES.includes('Engineering collaboration'));
});

test('rejects invalid inputs with field-specific error messages', () => {
  const res = validateAndSanitizeEnquiry(
    {
      honeypot: '',
      name: 'A',
      email: 'not-an-email',
      category: 'Unknown',
      message: 'Too short',
      panelCount: '-5',
    },
    { elapsedMs: 3000 }
  );
  assert.equal(res.valid, false);
  assert.ok(res.errors.name);
  assert.ok(res.errors.email);
  assert.ok(res.errors.category);
  assert.ok(res.errors.message);
});

test('blocks spam via honeypot or instant submission', () => {
  const botHoneypot = validateAndSanitizeEnquiry(
    { ...VALID_PRODUCT_INPUT, honeypot: 'http://spam.example' },
    { elapsedMs: 4000 }
  );
  assert.equal(botHoneypot.valid, false);
  assert.equal(botHoneypot.isSpam, true);

  const botFast = validateAndSanitizeEnquiry(VALID_PRODUCT_INPUT, { elapsedMs: 150 });
  assert.equal(botFast.valid, false);
  assert.equal(botFast.isSpam, true);
});

test('delivers successfully when trusted endpoint returns 200 ok', async () => {
  const { data } = validateAndSanitizeEnquiry(VALID_PRODUCT_INPUT, { elapsedMs: 3000 });
  let calls = 0;
  const dispatcher = createEnquiryDispatcher({
    endpointUrl: 'https://example.invalid/api/enquiry',
    recipientEmail: 'adityataywade.sasya@gmail.com',
    fetchImpl: async (url, init) => {
      calls += 1;
      assert.equal(init.method, 'POST');
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, referenceId: 'ENQ-001' }),
      };
    },
  });

  const result = await dispatcher.submit(data, { now: 10_000 });
  assert.equal(calls, 1);
  assert.equal(result.status, 'delivered');
  assert.equal(result.referenceId, 'ENQ-001');

  // Duplicate submission within cooldown must be blocked
  const dup = await dispatcher.submit(data, { now: 15_000 });
  assert.equal(dup.status, 'duplicate');
  assert.equal(calls, 1);
});

test('prevents concurrent duplicate submissions while in flight', async () => {
  const { data } = validateAndSanitizeEnquiry(VALID_PRODUCT_INPUT, { elapsedMs: 3000 });
  let resolveFetch;
  const dispatcher = createEnquiryDispatcher({
    endpointUrl: 'https://example.invalid/api/enquiry',
    recipientEmail: 'adityataywade.sasya@gmail.com',
    fetchImpl: () =>
      new Promise((resolve) => {
        resolveFetch = resolve;
      }),
  });

  const p1 = dispatcher.submit(data, { now: 1000 });
  assert.equal(dispatcher.isInFlight(), true);
  const p2 = await dispatcher.submit(data, { now: 1005 });
  assert.equal(p2.status, 'duplicate');

  resolveFetch({ ok: true, status: 200, json: async () => ({ ok: true }) });
  const r1 = await p1;
  assert.equal(r1.status, 'delivered');
  assert.equal(dispatcher.isInFlight(), false);
});

test('never reports success when server delivery fails or rejects', async () => {
  const { data } = validateAndSanitizeEnquiry(VALID_PRODUCT_INPUT, { elapsedMs: 3000 });

  const failHttp = createEnquiryDispatcher({
    endpointUrl: 'https://example.invalid/api/enquiry',
    recipientEmail: 'adityataywade.sasya@gmail.com',
    fetchImpl: async () => ({
      ok: false,
      status: 500,
      json: async () => ({ ok: false, error: 'Upstream mail relay unavailable' }),
    }),
  });
  const res500 = await failHttp.submit(data);
  assert.equal(res500.status, 'error');
  assert.match(res500.message, /Upstream mail relay unavailable/);
  assert.ok(res500.mailtoHref.startsWith('mailto:adityataywade.sasya@gmail.com'));

  const failNet = createEnquiryDispatcher({
    endpointUrl: 'https://example.invalid/api/enquiry',
    recipientEmail: 'adityataywade.sasya@gmail.com',
    fetchImpl: async () => {
      throw new Error('Network unreachable');
    },
  });
  const resNet = await failNet.submit(data);
  assert.equal(resNet.status, 'error');
});

test('returns prepared fallback without faking delivery when endpoint is unconfigured', async () => {
  const { data } = validateAndSanitizeEnquiry(VALID_PRODUCT_INPUT, { elapsedMs: 3000 });
  const dispatcher = createEnquiryDispatcher({
    endpointUrl: '',
    recipientEmail: 'adityataywade.sasya@gmail.com',
  });

  const res = await dispatcher.submit(data);
  assert.equal(res.status, 'prepared');
  assert.match(res.mailtoHref, /^mailto:adityataywade\.sasya@gmail\.com/);
  const mailto = buildEnquiryMailto('adityataywade.sasya@gmail.com', data);
  assert.ok(mailto.includes('Estimated%20panels%3A%20120'));
});

