#!/usr/bin/env node
/**
 * Staging / local smoke check for HerLytics API.
 * Usage: node scripts/smoke-check.mjs [baseUrl]
 * Default baseUrl: http://localhost:3001/v1
 */

const baseUrl = (process.argv[2] || 'http://localhost:3001/v1').replace(/\/+$/, '');

async function check(name, fn) {
  try {
    await fn();
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name} -> ${err.message}`);
    process.exitCode = 1;
  }
}

async function main() {
  await check('GET /health returns 200', async () => {
    const res = await fetch(`${baseUrl}/health`);
    if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
    const body = await res.json();
    if (body.checks?.database !== 'up') {
      throw new Error(`Database check not up: ${JSON.stringify(body)}`);
    }
  });

  await check('GET /profile rejects unauthenticated requests with 401', async () => {
    const res = await fetch(`${baseUrl}/profile`);
    if (res.status !== 401) throw new Error(`Expected 401, got ${res.status}`);
  });

  await check('GET /admin/analytics rejects unauthenticated requests with 401', async () => {
    const res = await fetch(`${baseUrl}/admin/analytics`);
    if (res.status !== 401) throw new Error(`Expected 401, got ${res.status}`);
  });
}

main();
