const test = require('node:test');
const assert = require('node:assert');
const BASE = process.env.BASE_URL || 'http://localhost:3000';

async function api(path, body, token) {
  const r = await fetch(BASE + '/api/' + path, body && { method: 'POST', body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) } });
  return { status: r.status, data: await r.json() };
}

test('contract', async t => {
  const user = { email: `t${Date.now()}@test.com`, password: 'secret123', name: 'Test' };
  let token;
  await t.test('health', async () => assert.equal((await api('health')).data.status, 'ok'));
  await t.test('signup and login', async () => {
    assert.equal((await api('auth/signup', user)).status, 201);
    token = (await api('auth/login', user)).data.token;
    assert.ok(token);
  });
  await t.test('chat needs login', async () =>
    assert.equal((await api('matches/demo/chat', { text: 'hi' })).status, 401));
  await t.test('fan cannot simulate', async () =>
    assert.equal((await api('matches/demo/simulate', {}, token)).status, 403));
  await t.test('balls are in order', async () => {
    const { balls } = (await api('matches/demo/balls?since=0')).data;
    balls.slice(1).forEach((b, i) => assert.equal(b.seq, balls[i].seq + 1));
  });
  await t.test('no double prediction', async () => {
    const o = (await api('matches')).data.matches[0].openOver;
    const body = { innings: o.innings, over: o.over, bucket: '6-10' };
    await api('matches/demo/predictions', body, token);
    assert.equal((await api('matches/demo/predictions', body, token)).status, 409);
  });
  await t.test('websocket replays missed balls', async () => {
    const last = (await api('matches')).data.matches[0].lastSeq;
    const ws = new WebSocket(BASE.replace('http', 'ws') + `/ws?matchId=demo&since=${last - 3}`);
    const first = await new Promise((res, rej) => { ws.onmessage = e => res(JSON.parse(e.data)); ws.onerror = rej; });
    ws.close();
    assert.equal(first.seq, last - 2);
  });
  await t.test('refuses unanswerable question', async () => {
    const r = await api('matches/demo/ask', { question: 'Who will win the next world cup?' }, token);
    assert.match(r.data.answer, /can't answer/);
  });
  await t.test('abuse blocked, then rate limit', async () => {
    const chat = text => api('matches/demo/chat', { text }, token);
    assert.equal((await chat('you idiot')).status, 422);
    await Promise.all([1, 2, 3, 4].map(() => chat('nice shot')));
    assert.equal((await chat('nice shot')).status, 429);
  });
});
