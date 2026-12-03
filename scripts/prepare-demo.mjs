// Put the demo student back into the starting state of the hackathon scenario:
// a completed initial diagnostic with one confirmed, open foundation gap and no
// reassessment, so judges can run lesson → tutor → reassessment themselves.

import { QUESTIONS } from '../worker/curriculum.ts';
import { correctAnswerInput } from '../worker/answer-check.ts';

const BASE = process.env.API_BASE ?? 'http://127.0.0.1:8787/api';
let cookie = '';

async function call(path, { method = 'GET', body } = {}) {
  const headers = { cookie };
  if (body !== undefined) headers['content-type'] = 'application/json';
  const response = await fetch(`${BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const setCookie = response.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  const text = await response.text();
  return { status: response.status, data: text ? JSON.parse(text) : null };
}

const auth = await call('/auth/login', { method: 'POST', body: { email: 'aarav@personallearn.demo', password: 'Demo@2026' } });
if (auth.status !== 200) throw new Error(`login failed: ${JSON.stringify(auth.data)}`);

await call('/student/demo/reset', { method: 'POST', body: {} });

const start = await call('/student/assessments', { method: 'POST', body: { kind: 'diagnostic' } });
if (start.status !== 201) throw new Error(`start failed: ${JSON.stringify(start.data)}`);
let question = start.data.question;
const assessmentId = start.data.assessmentId;

while (question) {
  let answer;
  if (question.id === 'q_lin_1') answer = '11/3';
  else if (question.probedConceptId === 'c_negsign') answer = question.id === 'q_neg_3' ? '-6x-12' : '0';
  else answer = correctAnswerInput(QUESTIONS.find((item) => item.id === question.id).answerSpec);

  const response = await call(`/student/assessments/${assessmentId}/answers`, { method: 'POST', body: { questionId: question.id, answer } });
  if (response.status !== 200) throw new Error(`answer failed: ${JSON.stringify(response.data)}`);
  if (response.data.done) break;
  question = response.data.next;
}

// Leave a scheduled revision slot so the planner demonstrates a real suggestion.
const planner = await call('/student/planner');
const suggestion = planner.data?.suggestions?.[0];
if (suggestion) {
  await call('/student/planner/slots', {
    method: 'POST',
    body: { day: suggestion.day, startMin: suggestion.startMin, endMin: suggestion.endMin, label: suggestion.label, kind: 'revision', conceptId: suggestion.conceptId },
  });
}

const dashboard = await call('/student/dashboard');
console.log(
  JSON.stringify(
    {
      score: dashboard.data.summary.latestScore,
      gaps: dashboard.data.focus.map((item) => `${item.name} (${Math.round(item.confidence * 100)}%)`),
      lessonsCompleted: dashboard.data.completedLessons.length,
      revision: dashboard.data.nextRevision?.conceptName ?? null,
    },
    null,
    2,
  ),
);
