// Run with: node --test .github/scripts/community.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const m = require('./community.js');

const root = path.join(__dirname, '..', '..');
const config = m.loadConfig(root);

test('greetings are recognised, real posts are not', () => {
  for (const [t, b] of [['Hi', ''], ['selam', ''], ['Hello!', 'nice project :)'], ['Merhaba arkadaslar', ''], ['hey', 'hey everyone']]) {
    assert.ok(m.isGreetingOnly(t, b), `${t} / ${b}`);
  }
  for (const [t, b] of [
    ['Hi, question about the loop capacity', 'Why does the capacity stop at 0.27 when I change N to 2000 and the budget to 3?'],
    ['Reproduction on a Ryzen', 'Ran everything, numbers match except E4.'],
    ['This is a hit', ''],
  ]) {
    assert.ok(!m.isGreetingOnly(t, b), t);
  }
});

test('Turkish is detected', () => {
  assert.ok(m.looksTurkish('Soru', 'Bu deney neden GPU istiyor?'));
  assert.ok(m.looksTurkish('selam', ''));
  assert.ok(!m.looksTurkish('Question', 'Why does this need a GPU?'));
});

test('bots and maintainers are skipped', () => {
  assert.ok(m.isBot({ login: 'dependabot[bot]', type: 'Bot' }));
  assert.ok(m.isBot(null));
  assert.ok(!m.isBot({ login: 'someone', type: 'User' }));
  assert.ok(m.isMaintainer(config, 'theomgdev', 'NONE'));
  assert.ok(m.isMaintainer(config, 'x', 'COLLABORATOR'));
  assert.ok(!m.isMaintainer(config, 'x', 'NONE'));
});

test('every category has a reply and every reply is marked and filled', () => {
  for (const cat of ['q-a', 'ideas', 'show-and-tell', 'general', 'reproductions', 'polls', 'something-new']) {
    const r = m.discussionReply(config, { login: 'alice', title: 'A real question about section 4', body: 'Details here that are long enough to not be a greeting at all.', category: cat });
    assert.ok(r && r.startsWith(m.MARK.welcome), cat);
    assert.ok(r.includes('@alice'), cat);
    assert.ok(!/\{\w+\}/.test(r), `unfilled placeholder in ${cat}`);
  }
  const g = m.discussionReply(config, { login: 'bob', title: 'hi', body: '', category: 'general' });
  assert.ok(g.includes(m.fill(config.greeting, { user: '@bob', repo: config.name, ...config.vars }).slice(0, 20)));
  const tr = m.discussionReply(config, { login: 'can', title: 'Bir soru', body: 'Bu deney neden boyle?', category: 'q-a' });
  assert.ok(tr.includes(m.fill(config.turkishNote, { user: '@can', ...config.vars }).slice(0, 15)));
});

test('answer nudge fires once, only for the author, only on thanks', () => {
  const d = { answerable: true, answered: false, authorLogin: 'alice', existingBodies: [] };
  assert.ok(m.answerNudge(config, d, { login: 'alice', body: 'Thanks, that works!' }));
  assert.ok(m.answerNudge(config, d, { login: 'alice', body: 'tesekkurler, cozuldu' }));
  assert.equal(m.answerNudge(config, d, { login: 'bob', body: 'thanks' }), null);
  assert.equal(m.answerNudge(config, d, { login: 'alice', body: 'Still broken on my side' }), null);
  assert.equal(m.answerNudge(config, { ...d, answered: true }, { login: 'alice', body: 'thanks' }), null);
  assert.equal(m.answerNudge(config, { ...d, answerable: false }, { login: 'alice', body: 'thanks' }), null);
  assert.equal(m.answerNudge(config, { ...d, existingBodies: [m.MARK.answerNudge] }, { login: 'alice', body: 'thanks' }), null);
});

test('first issue and first PR replies exist', () => {
  assert.ok(m.firstContributionReply(config, 'issue', 'eve').includes('@eve'));
  assert.ok(m.firstContributionReply(config, 'pr', 'eve').includes('@eve'));
});

test('config text stays ASCII-safe for machine readers', () => {
  const raw = JSON.stringify(config);
  assert.ok(!/[\u2013\u2014]/.test(raw), 'no em or en dashes in bot text');
});
