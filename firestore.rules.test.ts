import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

/**
 * Security Rule Verification Spec for ONE BREATH: NO RESPAWN
 * Documents the 12 "Dirty Dozen" adversarial payloads and expected PERMISSION_DENIED outcomes.
 */
export const dirtyDozenPayloads = [
  {
    name: '1. Non-admin self-revive from DEAD to ALIVE',
    path: 'players/player_123',
    operation: 'update',
    auth: { uid: 'player_123', token: { email: 'survivor@gmail.com', email_verified: true } },
    existing: { status: 'DEAD', maxChapter: 2, kills: 3 },
    payload: { status: 'ALIVE' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Shadow / ghost field injection on create',
    path: 'players/player_123',
    operation: 'create',
    auth: { uid: 'player_123', token: { email: 'survivor@gmail.com', email_verified: true } },
    payload: { uid: 'player_123', status: 'ALIVE', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. UID spoofing across player documents',
    path: 'players/victim_456',
    operation: 'create',
    auth: { uid: 'attacker_123', token: { email: 'attacker@gmail.com', email_verified: true } },
    payload: { uid: 'victim_456', status: 'DEAD' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Unverified admin email spoofing',
    path: 'players/player_123',
    operation: 'update',
    auth: { uid: 'spoof_uid', token: { email: 'vivexhere@gmail.com', email_verified: false } },
    payload: { status: 'ALIVE' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Cross-user PII read / collection list on players',
    path: 'players/victim_456',
    operation: 'get',
    auth: { uid: 'attacker_123', token: { email: 'attacker@gmail.com', email_verified: true } },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Direct leaderboard fabrication without matching players write',
    path: 'leaderboard/player_123',
    operation: 'update',
    auth: { uid: 'player_123', token: { email: 'survivor@gmail.com', email_verified: true } },
    payload: { maxChapter: 50, status: 'ESCAPED', statusPriority: 3, kills: 99, rankScore: 503000099 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. RankScore calculation mismatch',
    path: 'leaderboard/player_123',
    operation: 'update',
    auth: { uid: 'player_123', token: { email: 'survivor@gmail.com', email_verified: true } },
    payload: { maxChapter: 1, status: 'ALIVE', statusPriority: 2, kills: 0, rankScore: 99999999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Type poisoning (string kills, out-of-range chapter)',
    path: 'players/player_123',
    operation: 'update',
    auth: { uid: 'player_123', token: { email: 'survivor@gmail.com', email_verified: true } },
    payload: { kills: '9999', maxChapter: 99 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Oversized payload string exhaustion',
    path: 'players/player_123',
    operation: 'update',
    auth: { uid: 'player_123', token: { email: 'survivor@gmail.com', email_verified: true } },
    payload: { displayName: 'A'.repeat(2000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Client-forged updatedAt timestamp',
    path: 'players/player_123',
    operation: 'update',
    auth: { uid: 'player_123', token: { email: 'survivor@gmail.com', email_verified: true } },
    payload: { updatedAt: '2099-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Malformed path ID poisoning',
    path: 'players/bad$id*chars',
    operation: 'create',
    auth: { uid: 'bad$id*chars', token: { email: 'x@gmail.com', email_verified: true } },
    payload: { uid: 'bad$id*chars' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Unauthenticated write to leaderboard',
    path: 'leaderboard/anon',
    operation: 'create',
    auth: null,
    payload: { uid: 'anon', status: 'ESCAPED' },
    expected: 'PERMISSION_DENIED',
  },
];

describe('ONE BREATH Dirty Dozen Security Spec', () => {
  it('defines all 12 adversarial test cases', () => {
    assert.equal(dirtyDozenPayloads.length, 12);
    for (const testCase of dirtyDozenPayloads) {
      assert.equal(testCase.expected, 'PERMISSION_DENIED');
    }
  });
});
