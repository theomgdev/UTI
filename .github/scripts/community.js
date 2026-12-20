// Community helper for GitHub Discussions, issues and pull requests.
// Runs inside actions/github-script. All repo-specific wording lives in
// .github/community.json, so this file is identical across repositories.
'use strict';

const fs = require('fs');
const path = require('path');

const MARK = {
  welcome: '<!-- community-bot:welcome -->',
  answerNudge: '<!-- community-bot:answer-nudge -->',
  firstIssue: '<!-- community-bot:first-issue -->',
  firstPr: '<!-- community-bot:first-pr -->',
};

const GREETING_WORDS = [
  'hi', 'hello', 'hey', 'heya', 'hiya', 'yo', 'howdy', 'greetings',
  'good morning', 'good afternoon', 'good evening',
  'selam', 'selamlar', 'slm', 'merhaba', 'merhabalar', 'mrb',
  'selamun aleykum', 'selamun aleyk\u00fcm', 'selam\u00fcn aleyk\u00fcm', 'sa', 'as',
  'hola', 'hallo', 'bonjour', 'salut', 'ciao', 'ola', 'privet', 'namaste',
];

function normalise(text) {
  return String(text || '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/[`*_>#~\[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

// True when a post says hello and (almost) nothing else, e.g. "Hi!", "selam :)",
// "Hello everyone, nice project". Long posts that start with "Hi" are real posts.
function isGreetingOnly(title, body) {
  const t = normalise(title);
  const b = normalise(body);
  const all = (t + ' ' + b).trim();
  if (!all || all.length > 90) return false;
  const words = all.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  if (words.length > 8) return false;
  const joined = ' ' + words.join(' ') + ' ';
  return GREETING_WORDS.some((g) => joined.includes(' ' + g + ' '));
}

const TR_WORDS = ['selam', 'merhaba', 'nas\u0131l', 'te\u015fekk\u00fcr', 'tesekkur', 'bir', 've', 'bu', 'i\u00e7in', 'icin', 'ama', 'neden', 'nedir', 'mi', 'm\u0131', 'de\u011fil'];

function looksTurkish(title, body) {
  const text = String(title || '') + ' ' + String(body || '');
  if (/[\u011f\u011e\u0131\u0130\u015f\u015e]/.test(text)) return true; // g-breve, dotless i, s-cedilla
  const words = normalise(text).split(/[^\p{L}]+/u);
  const hits = words.filter((w) => TR_WORDS.includes(w)).length;
  return hits >= 2 || /\b(selam|merhaba)\b/.test(normalise(text));
}

function isBot(user) {
  if (!user) return true;
  return user.type === 'Bot' || /\[bot\]$/i.test(user.login || '');
}

function isMaintainer(config, login, association) {
  const list = (config.maintainers || []).map((m) => m.toLowerCase());
  if (login && list.includes(String(login).toLowerCase())) return true;
  return ['OWNER', 'MEMBER', 'COLLABORATOR'].includes(String(association || '').toUpperCase());
}

const THANKS = /\b(thanks|thank you|thx|ty|solved|that works|works now|got it|makes sense|te\u015fekk\u00fcr\w*|tesekkur\w*|sa\u011fol\w*|sagol\w*|anlad\u0131m|cozuldu|\u00e7\u00f6z\u00fcld\u00fc)\b/i;

function fill(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

function join(parts) {
  return parts.filter((p) => p && String(p).trim()).join('\n\n');
}

function discussionReply(config, d) {
  const vars = { user: '@' + d.login, repo: config.name, ...(config.vars || {}) };
  let core;
  if (isGreetingOnly(d.title, d.body)) {
    core = config.greeting;
  } else {
    const c = config.categories || {};
    core = c[d.category] || c.default;
  }
  if (!core) return null;
  const tr = looksTurkish(d.title, d.body) ? config.turkishNote : '';
  return join([MARK.welcome, fill(core, vars), fill(tr, vars), fill(config.footer || '', vars)]);
}

function answerNudge(config, d, comment) {
  if (!d.answerable || d.answered) return null;
  if (!comment || !d.authorLogin) return null;
  if (String(comment.login).toLowerCase() !== String(d.authorLogin).toLowerCase()) return null;
  if (!THANKS.test(comment.body || '')) return null;
  if ((d.existingBodies || []).some((b) => b.includes(MARK.answerNudge))) return null;
  const vars = { user: '@' + comment.login, repo: config.name, ...(config.vars || {}) };
  return join([MARK.answerNudge, fill(config.answerNudge, vars)]);
}

function firstContributionReply(config, kind, login) {
  const vars = { user: '@' + login, repo: config.name, ...(config.vars || {}) };
  const tpl = kind === 'pr' ? config.firstPullRequest : config.firstIssue;
  if (!tpl) return null;
  return join([kind === 'pr' ? MARK.firstPr : MARK.firstIssue, fill(tpl, vars), fill(config.footer || '', vars)]);
}

function loadConfig(root) {
  const file = path.join(root || process.cwd(), '.github', 'community.json');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// ---------------------------------------------------------------- GitHub I/O

const DISCUSSION_QUERY = `query($owner:String!, $repo:String!, $number:Int!) {
  repository(owner:$owner, name:$repo) {
    discussion(number:$number) {
      id title body answerChosenAt
      author { login }
      authorAssociation
      category { slug isAnswerable }
      comments(last: 50) { nodes { body author { login } } }
    }
  }
}`;

async function fetchDiscussion(github, owner, repo, number) {
  const r = await github.graphql(DISCUSSION_QUERY, { owner, repo, number });
  return r.repository.discussion;
}

async function addDiscussionComment(github, discussionId, body) {
  await github.graphql(
    `mutation($id:ID!, $body:String!) { addDiscussionComment(input:{discussionId:$id, body:$body}) { comment { url } } }`,
    { id: discussionId, body }
  );
}

async function run({ github, context, core }) {
  const config = loadConfig(process.env.GITHUB_WORKSPACE);
  const { owner, repo } = context.repo;
  const event = context.eventName;
  const p = context.payload;
  const dryRun = event === 'workflow_dispatch' && String((p.inputs || {}).dry_run) !== 'false';

  const say = async (label, body, post) => {
    if (!body) { core.info(`${label}: nothing to post`); return; }
    core.info(`${label}:\n${body}`);
    await core.summary.addHeading(label, 3).addCodeBlock(body, 'markdown').write();
    if (dryRun) { core.info('dry run: not posted'); return; }
    await post(body);
  };

  if (event === 'discussion' || event === 'workflow_dispatch') {
    const number = event === 'discussion' ? p.discussion.number : Number(p.inputs.discussion_number);
    const d = await fetchDiscussion(github, owner, repo, number);
    const login = d.author ? d.author.login : '';
    const bodies = d.comments.nodes.map((n) => n.body || '');
    const skip = !d.author || /\[bot\]$/i.test(login) || isMaintainer(config, login, d.authorAssociation);
    if (skip) core.info(`author ${login || '(ghost)'} is a maintainer or bot: a real event would post nothing`);
    if (bodies.some((b) => b.includes(MARK.welcome))) { core.info('already welcomed'); return; }
    if (skip && !dryRun) return;
    const body = discussionReply(config, { login, title: d.title, body: d.body, category: d.category.slug });
    await say(`Welcome reply for #${number} (${d.category.slug})`, body, (b) => addDiscussionComment(github, d.id, b));
    return;
  }

  if (event === 'discussion_comment') {
    const c = p.comment;
    if (isBot(c.user)) return;
    const d = await fetchDiscussion(github, owner, repo, p.discussion.number);
    const body = answerNudge(config, {
      answerable: d.category.isAnswerable,
      answered: Boolean(d.answerChosenAt),
      authorLogin: d.author && d.author.login,
      existingBodies: d.comments.nodes.map((n) => n.body || ''),
    }, { login: c.user.login, body: c.body });
    if (body) await say('Answer nudge', body, (b) => addDiscussionComment(github, d.id, b));
    return;
  }

  if (event === 'issues' || event === 'pull_request_target') {
    const isPr = event === 'pull_request_target';
    const item = isPr ? p.pull_request : p.issue;
    const user = item.user;
    if (isBot(user) || isMaintainer(config, user.login, item.author_association)) return;
    const all = await github.paginate(github.rest.issues.listForRepo, {
      owner, repo, creator: user.login, state: 'all', per_page: 100,
    });
    const same = all.filter((i) => Boolean(i.pull_request) === isPr);
    if (same.length > 1) { core.info(`${user.login} has opened ${same.length} of these before`); return; }
    const body = firstContributionReply(config, isPr ? 'pr' : 'issue', user.login);
    await say(isPr ? 'First pull request' : 'First issue', body,
      (b) => github.rest.issues.createComment({ owner, repo, issue_number: item.number, body: b }));
  }
}

module.exports = {
  run, MARK, isGreetingOnly, looksTurkish, isBot, isMaintainer,
  discussionReply, answerNudge, firstContributionReply, loadConfig, fill,
};
