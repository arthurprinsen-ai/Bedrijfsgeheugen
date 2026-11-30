import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const data = JSON.parse(fs.readFileSync('data/regelgeving.json', 'utf8'));
const page = fs.readFileSync('frisse-blik.html', 'utf8');

test('the large company figure matches the year the page puts next to it', () => {
  // CBS 2025, 250+ employees: 66.2%. The 59.2% published before was the 2024 figure for 500+.
  if (page.includes('Grootbedrijf 250+ (2025)')) assert.equal(data.stats.grootAI, '66,2%');
});

test('published regulation text carries no search citations or links', () => {
  assert.doesNotMatch(JSON.stringify([data.omnibusStatus, data.deadlines]), /http|utm_source/);
});
