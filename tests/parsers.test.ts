import assert from 'node:assert/strict';
import test from 'node:test';
import { SEED_INITIATIVES } from '../src/data/seedData.ts';
import {
  computeDeliveryDelta,
  enrichInitiative,
  parseBlocker,
  parseFlexibleDate,
  parsePlannedEndDates,
  parseRemarks,
} from '../src/utils/parsers.ts';

test('parseFlexibleDate handles varied sheet date formats cleanly', () => {
  assert.equal(parseFlexibleDate('01-Apr-26').iso, '2026-04-01');
  assert.equal(parseFlexibleDate('29-Oct-25').iso, '2025-10-29');
  assert.equal(parseFlexibleDate('8/14/2026').formatted, '14-Aug-26');
  assert.equal(parseFlexibleDate('21 Oct 26').iso, '2026-10-21');
  assert.equal(parseFlexibleDate('TBD').formatted, 'TBD');
  assert.equal(parseFlexibleDate('Awaited').formatted, 'Awaited');
  assert.equal(parseFlexibleDate('').formatted, '—');
});

test('parsePlannedEndDates tracks multi-date revisions and slippage days', () => {
  const zoho = parsePlannedEndDates(
    '5/27/2026\n6/23/2026\n7/31/2026\n8/25/2026\n9/10/2026\n9/23/2026'
  );
  assert.equal(zoho.revisionCount, 6);
  assert.equal(zoho.baselineFormatted, '27-May-26');
  assert.equal(zoho.latestFormatted, '23-Sep-26');
  assert.equal(zoho.slippageDays, 119);

  const mig = parsePlannedEndDates('8/14/2026\n13-Oct-26\n21 Oct 26\n04 Nov 26');
  assert.equal(mig.revisionCount, 4);
  assert.equal(mig.latestFormatted, '04-Nov-26');

  const tbd = parsePlannedEndDates('TBD');
  assert.equal(tbd.statusKind, 'tbd');
  assert.equal(tbd.revisionCount, 0);
});

test('parseRemarks parses reverse-chronological updates and edge formats', () => {
  const entries = parseRemarks(
    '21 Oct: Made Live on Production on 08 Oct\n07 Oct:- UAT Sign off Provided (30 Sep)\n16Sep: UAT in progress'
  );
  assert.equal(entries.length, 3);
  assert.equal(entries[0].dateLabel, '21 Oct');
  assert.equal(entries[1].dateLabel, '07 Oct');
  assert.equal(entries[2].dateLabel, '16 Sep');

  const hyphenEntries = parseRemarks(
    '19 Nov- UI/UX Designing Complete. PRD In Progress\n12 Nov- UI Designing is in progress'
  );
  assert.equal(hyphenEntries.length, 2);
  assert.equal(hyphenEntries[0].dateLabel, '19 Nov');

  const blankBody = parseRemarks('19 Nov: \n12 Nov: Detailed Exploration of Tools In-Progress');
  assert.equal(blankBody.length, 2);
  assert.equal(blankBody[0].dateLabel, '19 Nov');
});

test('computeDeliveryDelta flags early and late completion accurately', () => {
  const planned = parsePlannedEndDates('27-Oct-26');
  const early = computeDeliveryDelta(planned, parseFlexibleDate('22-Oct-26'));
  assert.equal(early?.kind, 'early');
  assert.equal(early?.label, '5d early');

  const late = computeDeliveryDelta(parsePlannedEndDates('15-May-26'), parseFlexibleDate('09-Jul-26'));
  assert.equal(late?.kind, 'late');
  assert.equal(late?.label, '+55d late');
});

test('parseBlocker extracts owner and summary', () => {
  const b1 = parseBlocker('Network Team: 2 firewall issues pending');
  assert.equal(b1?.owner, 'Network Team');
  assert.equal(b1?.summary, '2 firewall issues pending');
});

test('seed dataset contains expected Sheet 1 and Sheet 2 initiatives and staleness', () => {
  const productCount = SEED_INITIATIVES.filter((i) => i.sheet === 'product').length;
  const bsgCount = SEED_INITIATIVES.filter((i) => i.sheet === 'bsg').length;
  assert.equal(productCount, 36);
  assert.equal(bsgCount, 11);

  const waba = SEED_INITIATIVES.find((i) => i.initiativeName === 'WABA');
  assert.ok(waba);
  const enrichedWaba = enrichInitiative(waba, '2026-11-28');
  assert.equal(enrichedWaba.plannedInfo.statusKind, 'awaited');
  assert.equal(enrichedWaba.inferredDependency?.owner, 'Infobip (Vendor)');
  assert.equal(enrichedWaba.isStale, true);
});
