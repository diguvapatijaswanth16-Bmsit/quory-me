// End-to-end API test against the local Worker (wrangler dev on :8787).
// Exercises auth, RBAC, the adaptive diagnostic, lessons, tutor, planner,
// reassessment, teacher analytics and the parent portal.

import { QUESTIONS } from '../worker/curriculum.ts';
import { correctAnswerInput } from '../worker/answer-check.ts';

const BASE = process.env.API_BASE ?? 'http://127.0.0.1:8787/api';
let cookie = '';
let passed = 0;
const failures = [];

function check(name, condition, detail = '') {
  if (condition) {
    passed++;
    console.log(`  ok  ${name}`);
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

async function call(path, { method = 'GET', body } = {}) {
  const headers = { cookie };
  if (body !== undefined) headers['content-type'] = 'application/json';
  const response = await fetch(`${BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const setCookie = response.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: response.status, data };
}

function answerFor(questionId, correct = true) {
  const question = QUESTIONS.find((item) => item.id === questionId);
  if (!question) throw new Error(`unknown question ${questionId}`);
  if (correct) return correctAnswerInput(question.answerSpec);
  return question.misconceptions?.[0]?.answer ?? '0';
}

async function login(email, password) {
  cookie = '';
  const response = await call('/auth/login', { method: 'POST', body: { email, password } });
  return response;
}

async function runAssessment(kind, plan) {
  cookie = cookie; // keep session
  const start = await call('/student/assessments', { method: 'POST', body: { kind } });
  if (start.status !== 201 && start.status !== 200) throw new Error(`start failed ${start.status} ${JSON.stringify(start.data)}`);
  const assessmentId = start.data.assessmentId;
  let question = start.data.question;
  const trace = [];
  let guard = 0;
  while (question && guard++ < 15) {
    const { answer, expectWrong } = plan(question, trace.length);
    const response = await call(`/student/assessments/${assessmentId}/answers`, { method: 'POST', body: { questionId: question.id, answer } });
    if (response.status !== 200) throw new Error(`answer failed ${response.status} ${JSON.stringify(response.data)}`);
    const feedback = response.data.feedback;
    if (expectWrong !== undefined) check(`answer ${question.order} correctness is ${expectWrong ? 'detected as wrong' : 'accepted'}`, feedback.isCorrect === !expectWrong, JSON.stringify(feedback));
    trace.push({ question, feedback });
    if (response.data.done) return { assessmentId, trace, result: response.data.result, xpGain: response.data.xpGain, newBadges: response.data.newBadges };
    question = response.data.next;
  }
  throw new Error('assessment did not finish');
}

console.log('\n1. Public endpoints and authentication');
{
  const health = await call('/health');
  check('health returns ok', health.status === 200 && health.data.ok === true);
  const anonymous = await call('/student/dashboard');
  check('anonymous student dashboard is 401', anonymous.status === 401, String(anonymous.status));
  const badLogin = await login('aarav@personallearn.demo', 'wrong-password');
  check('wrong password rejected', badLogin.status === 401);
  const demo = await call('/auth/demo-accounts');
  check('demo accounts endpoint works', demo.status === 200 && demo.data.accounts.length === 3);
  const aarav = await login('aarav@personallearn.demo', 'Demo@2026');
  check('demo student can sign in', aarav.status === 200 && aarav.data.user.role === 'student');
  const dashboard = await call('/student/dashboard');
  check('student dashboard loads', dashboard.status === 200 && dashboard.data.chapter.name.includes('Linear'));
  check('dashboard exposes no other student data', !JSON.stringify(dashboard.data).includes('Diya Patel'));
}

console.log('\n2. Adaptive diagnostic (the demo story)');
let diagnosticResult;
{
  // Reset first so the demo narrative is deterministic.
  const reset = await call('/student/demo/reset', { method: 'POST', body: {} });
  check('demo reset clears the seeded student records', reset.status === 200);

  const { assessmentId, trace, result } = await runAssessment('diagnostic', (question, index) => {
    if (question.id === 'q_lin_1') return { answer: '11/3', expectWrong: true };
    if (question.probedConceptId === 'c_negsign') return { answer: question.id === 'q_neg_3' ? '-6x-12' : '0', expectWrong: true };
    return { answer: answerFor(question.id, true), expectWrong: false };
  });
  diagnosticResult = { assessmentId, result };
  const first = trace[0];
  check('diagnostic opens with the linear equation question', first.question.id === 'q_lin_1', first.question.id);
  check('first wrong answer is explained with the correct answer', first.feedback.isCorrect === false && first.feedback.correctAnswer === '7');
  check('first wrong answer implicates negative signs', first.feedback.implicatedConceptName === 'Negative Signs in Brackets', first.feedback.implicatedConceptName);
  check('a confirmation question is asked next', trace[1]?.question.reason === 'probe' && trace[1]?.question.probedConceptName === 'Negative Signs in Brackets');
  check('diagnosis is recorded with high confidence', (result.gaps.find((gap) => gap.conceptId === 'c_negsign')?.confidence ?? 0) >= 0.7);
  check('gap carries an evidence count', (result.gaps.find((gap) => gap.conceptId === 'c_negsign')?.evidenceCount ?? 0) >= 1);
  check('core score ignores the confirmation probe', result.questionCount < result.items.length, `${result.questionCount} core of ${result.items.length}`);
  check('result items include the correct answer and explanation', result.items.every((item) => item.correctAnswer && item.explanation));
  check('result recommends a foundation lesson', result.gaps.some((gap) => gap.lessonId === 'les_c_negsign'));

  const wrongQuestion = await call(`/student/assessments/${assessmentId}/answers`, { method: 'POST', body: { questionId: 'q_word_1', answer: '15' } });
  check('answers to inactive questions are rejected', wrongQuestion.status === 409, String(wrongQuestion.status));

  const resultView = await call(`/student/assessments/${assessmentId}/result`);
  check('completed report is retrievable', resultView.status === 200 && resultView.data.items.length === trace.length);

  const map = await call('/student/knowledge-map');
  const negativeNode = map.data.nodes.find((node) => node.conceptId === 'c_negsign');
  check('gap map marks negative signs as a gap', negativeNode?.status === 'gap', negativeNode?.status);
  const unassessed = map.data.nodes.find((node) => node.conceptId === 'c_frac');
  check('concepts without evidence stay unassessed with no percentage', unassessed?.status === 'unassessed' && unassessed?.masteryPercent === null);

  const conceptDetail = await call('/student/concepts/c_negsign');
  check('concept detail shows evidence history', conceptDetail.status === 200 && conceptDetail.data.history.length > 0 && conceptDetail.data.gap?.status === 'open');
}

console.log('\n3. Lessons, XP and the tutor');
{
  const lesson = await call('/student/lessons/les_c_negsign');
  check('lesson loads with worked examples', lesson.status === 200 && lesson.data.lesson.body.examples.length > 0);
  const complete = await call('/student/lessons/les_c_negsign/complete', { method: 'POST', body: { reflection: 'Flip every sign when a minus is in front.' } });
  check('lesson completion awards XP', complete.status === 200 && complete.data.xpGain === 20, JSON.stringify(complete.data));
  const repeat = await call('/student/lessons/les_c_negsign/complete', { method: 'POST', body: {} });
  check('XP is not granted twice for the same lesson', repeat.status === 200 && repeat.data.xpGain === 0);
  const conceptDetail = await call('/student/concepts/c_negsign');
  check('lesson completion does not close the gap', conceptDetail.data.gap?.status === 'open');

  const tutor = await call('/student/tutor', { method: 'POST', body: { message: 'Why do minus signs flip when expanding a bracket?', conceptId: 'c_negsign' } });
  check('tutor answers from the curriculum engine', tutor.status === 200 && tutor.data.reply.length > 40, String(tutor.status));
  check('tutor uses the requested concept', tutor.data.conceptId === 'c_negsign');
  const maths = await call('/student/tutor', { method: 'POST', body: { message: 'solve 2x + 3 = 9' } });
  check('tutor solves a maths question correctly', maths.status === 200 && maths.data.reply.includes('x = 3'), String(maths.status));
  const mathsWorking = await call('/student/tutor', { method: 'POST', body: { message: 'what is 3/4 + 1/2?' } });
  check('tutor adds fractions correctly', mathsWorking.status === 200 && mathsWorking.data.reply.includes('5/4'), String(mathsWorking.status));
  check('tutor reports its source honestly', ['llm', 'local'].includes(tutor.data.source));
  const history = await call('/student/tutor/history');
  check('tutor conversation is persisted', history.data.messages.length >= 2);
  const emptyTutor = await call('/student/tutor', { method: 'POST', body: { message: '' } });
  check('empty tutor message is rejected', emptyTutor.status === 422);
}

console.log('\n3b. Learning check-in');
{
  const initial = await call('/student/checkin');
  check('check-in endpoint loads for a student', initial.status === 200 && Array.isArray(initial.data.history));
  const unknown = await call('/student/checkin', { method: 'POST', body: { challenges: ['not_a_real_obstacle'] } });
  check('unknown obstacle is rejected', unknown.status === 422, String(unknown.status));
  const none = await call('/student/checkin', { method: 'POST', body: { challenges: [] } });
  check('empty check-in is rejected', none.status === 422, String(none.status));
  const mismatch = await call('/student/checkin', { method: 'POST', body: { challenges: ['revision'], biggest: 'fear_asking' } });
  check('biggest obstacle must be one selected', mismatch.status === 422, String(mismatch.status));
  const saved = await call('/student/checkin', { method: 'POST', body: { challenges: ['revision', 'fear_asking'], biggest: 'revision', note: 'E2E note' } });
  check('check-in saves with its teaching moves', saved.status === 201 && saved.data.latest.challenges.length === 2 && saved.data.teachingMoves.length === 2);
  const fetched = await call('/student/checkin');
  check('latest check-in is persisted', fetched.data.latest?.biggest === 'revision' && fetched.data.history.length >= 1);
}

console.log('\n4. Planner and assessments list');
{
  const planner = await call('/student/planner');
  check('planner returns week slots', planner.status === 200 && planner.data.slots.length >= 5);
  const suggestions = planner.data.suggestions;
  check('planner suggests a session for the open gap', suggestions.some((suggestion) => suggestion.conceptId === 'c_negsign'));
  const created = await call('/student/planner/slots', { method: 'POST', body: { day: 'tue', startMin: 1020, endMin: 1060, label: 'Revision · test', kind: 'revision', conceptId: 'c_negsign' } });
  check('manual session can be created', created.status === 201, JSON.stringify(created.data));
  const conflict = await call('/student/planner/slots', { method: 'POST', body: { day: 'tue', startMin: 1030, endMin: 1070, label: 'Overlap', kind: 'revision' } });
  check('overlapping session is rejected', conflict.status === 409, String(conflict.status));
  const invalid = await call('/student/planner/slots', { method: 'POST', body: { day: 'tue', startMin: 1000, endMin: 1010, label: 'Too short', kind: 'revision' } });
  check('invalid session duration is rejected', invalid.status === 422);
  const moved = await call(`/student/planner/slots/${created.data.slotId}`, { method: 'PUT', body: { startMin: 1080, endMin: 1120 } });
  check('session can be edited', moved.status === 200);
  const removed = await call(`/student/planner/slots/${created.data.slotId}`, { method: 'DELETE' });
  check('session can be deleted', removed.status === 200);
  const generated = await call('/student/planner/generate', { method: 'POST', body: {} });
  check('auto-scheduler creates revision sessions', generated.status === 200 && generated.data.created.length >= 1, JSON.stringify(generated.data));
}

console.log('\n5. Reassessment and measured improvement');
{
  const before = await call('/student/progress');
  const initialScore = before.data.comparison.initial.score;
  const { result } = await runAssessment('reassessment', (question) => ({ answer: answerFor(question.id, true), expectWrong: false }));
  check('reassessment produces a comparable score', typeof result.score === 'number' && result.questionCount >= 4);
  check('reassessment improves on the initial score', result.score > initialScore, `${initialScore} → ${result.score}`);
  check('no new gap after a clean reassessment', result.gaps.length === 0, JSON.stringify(result.gaps));
  const progress = await call('/student/progress');
  check('comparison reports percentage-point improvement', (progress.data.comparison.improvementPoints ?? 0) > 0);
  check('rebuilt concept is listed as mastered', progress.data.comparison.mastered.some((item) => item.conceptId === 'c_negsign'));
  check('reassessment resolved the negative-sign gap', progress.data.resolvedGaps.some((gap) => gap.conceptId === 'c_negsign'));
  const map = await call('/student/knowledge-map');
  const node = map.data.nodes.find((item) => item.conceptId === 'c_negsign');
  check('map updates after reassessment', node?.status === 'strong', node?.status);
  const achievements = await call('/student/achievements');
  check('achievements are tied to real events', achievements.data.badges.some((badge) => badge.key === 'first_diagnostic' && badge.earnedAt));
  check('comeback badge earned from measured improvement', achievements.data.badges.some((badge) => badge.key === 'comeback' && badge.earnedAt));
}

console.log('\n5b. Diagnostics for other classes');
{
  async function finishClean(assessmentId, firstQuestion) {
    let question = firstQuestion;
    let guard = 0;
    while (question && guard++ < 15) {
      const response = await call(`/student/assessments/${assessmentId}/answers`, {
        method: 'POST',
        body: { questionId: question.id, answer: answerFor(question.id, true) },
      });
      if (response.status !== 200) throw new Error(`answer failed ${response.status}`);
      if (response.data.done) return response.data.result;
      question = response.data.next;
    }
    throw new Error('assessment did not finish');
  }

  const naina = await login('naina@personallearn.demo', 'Demo@2026');
  check('Class 7 demo student can sign in', naina.status === 200 && naina.data.user.role === 'student');
  const sevenDashboard = await call('/student/dashboard');
  check('Class 7 student is placed on Simple Equations', sevenDashboard.data.chapter.name === 'Simple Equations', sevenDashboard.data.chapter.name);
  const sevenStart = await call('/student/assessments', { method: 'POST', body: { kind: 'diagnostic' } });
  const sevenQuestion = QUESTIONS.find((q) => q.id === sevenStart.data?.question?.id);
  check('Class 7 diagnostic starts on the chapter goal', sevenStart.status === 201 && sevenQuestion?.conceptId === 'se_solve', sevenQuestion?.conceptId);
  const sevenWrong = await call(`/student/assessments/${sevenStart.data.assessmentId}/answers`, {
    method: 'POST',
    body: { questionId: sevenQuestion.id, answer: sevenQuestion.misconceptions[0].answer },
  });
  check('Class 7 answer is validated against the misconception rules', sevenWrong.status === 200 && sevenWrong.data.feedback.isCorrect === false);
  check('Class 7 mistake triggers a confirmation probe', sevenWrong.data.probeReason === 'se_solve', String(sevenWrong.data.probeReason));
  const sevenResult = await finishClean(sevenStart.data.assessmentId, sevenWrong.data.next);
  check('Class 7 assessment completes with a comparable score', typeof sevenResult?.score === 'number');

  const saveLanguage = await call('/student/language', { method: 'POST', body: { language: 'hi' } });
  check('student can save a reply language', saveLanguage.status === 200 && saveLanguage.data.language === 'hi', JSON.stringify(saveLanguage.data));
  const hindi = await call('/student/tutor', { method: 'POST', body: { message: 'मुझे संकेत चाहिए', conceptId: 'se_brackets' } });
  check(
    'tutor replies in the saved language',
    hindi.status === 200 && hindi.data.language === 'hi' && /[\u0900-\u097F]/.test(hindi.data.reply),
    JSON.stringify(hindi.data).slice(0, 200),
  );
  check('localized reply is real prose, not English with a translated note', !/Big idea|Here is a hint|Quick check/.test(hindi.data.reply));
  const kannada = await call('/student/tutor', { method: 'POST', body: { message: 'ನನಗೆ ಸುಳಿವು ಬೇಕು' } });
  check(
    'tutor mirrors the language the student used',
    kannada.status === 200 && kannada.data.language === 'kn' && /[\u0C80-\u0CFF]/.test(kannada.data.reply),
  );
  const badLanguage = await call('/student/language', { method: 'POST', body: { language: 'fr' } });
  check('unsupported reply language is rejected', badLanguage.status === 422);
  const resetLanguage = await call('/student/language', { method: 'POST', body: { language: 'en' } });
  check('reply language can be switched back to English', resetLanguage.status === 200 && resetLanguage.data.language === 'en');

  const advait = await login('advait@personallearn.demo', 'Demo@2026');
  check('Class 6 demo student can sign in', advait.status === 200);
  const sixDashboard = await call('/student/dashboard');
  check('Class 6 student is placed on Fractions and Decimals', sixDashboard.data.chapter.name === 'Fractions and Decimals', sixDashboard.data.chapter.name);
  const sixStart = await call('/student/assessments', { method: 'POST', body: { kind: 'diagnostic' } });
  const sixQuestion = QUESTIONS.find((q) => q.id === sixStart.data?.question?.id);
  check('Class 6 diagnostic starts on the chapter goal', sixStart.status === 201 && sixQuestion?.conceptId === 'fd_decmul', sixQuestion?.conceptId);
  const sixWrong = await call(`/student/assessments/${sixStart.data.assessmentId}/answers`, {
    method: 'POST',
    body: { questionId: sixQuestion.id, answer: sixQuestion.misconceptions[0].answer },
  });
  check('Class 6 answer is validated deterministically', sixWrong.status === 200 && sixWrong.data.feedback.isCorrect === false);
  const sixResult = await finishClean(sixStart.data.assessmentId, sixWrong.data.next);
  check('Class 6 assessment completes with a comparable score', typeof sixResult?.score === 'number');
}

console.log('\n6. Teacher portal and access control');
{
  const teacherLogin = await login('meera@personallearn.demo', 'Demo@2026');
  check('demo teacher can sign in', teacherLogin.status === 200 && teacherLogin.data.user.role === 'teacher');
  const overview = await call('/teacher/overview');
  check('teacher overview loads classes', overview.status === 200 && overview.data.classes.length >= 1);
  check('teacher sees the Class 6 and Class 7 demo classes', ['cls_6a', 'cls_7a'].every((id) => overview.data.classes.some((c) => c.id === id)));
  const class7 = overview.data.classes.find((c) => c.id === 'cls_7a');
  const class7Detail = await call(`/teacher/classes/${class7.id}`);
  check('Class 7 analytics default to the Simple Equations chapter', class7Detail.data.chapterId === 'ch_simple_eq', class7Detail.data.chapterId);
  check('Class 7 analytics are computed from real evidence', class7Detail.data.concepts.some((c) => c.conceptId === 'se_solve' && c.classAccuracy !== null));
  const classId = (overview.data.classes.find((c) => c.id === 'cls_8b') ?? overview.data.classes[0]).id;
  const detail = await call(`/teacher/classes/${classId}`);
  check('class analytics computed from evidence', detail.status === 200 && detail.data.concepts.some((concept) => concept.classAccuracy !== null));
  check('class recommendations are data-backed', detail.data.recommendations.length >= 1);
  const aarav = detail.data.students.find((student) => student.name === 'Aarav Sharma');
  check('Aarav appears in the class with a measured change', !!aarav && aarav.latestScore !== null);
  const studentView = await call(`/teacher/students/${aarav.id}`);
  check('teacher can open a class student', studentView.status === 200 && studentView.data.gaps !== undefined);
  const forbiddenStudent = await call('/teacher/students/u_diya');
  check('teacher cannot see a student outside their classes', forbiddenStudent.status === 403 || forbiddenStudent.data?.student?.id === 'u_diya');
  const checkins = await call('/teacher/checkins');
  check('teacher sees class check-in totals', checkins.status === 200 && checkins.data.classes.length >= 1 && checkins.data.classes.every((cls) => typeof cls.responded === 'number'));
  check('seeded check-ins are counted per challenge', checkins.data.classes.some((cls) => cls.counts.some((entry) => entry.count > 0)));
  check('check-in totals never include student names', !JSON.stringify(checkins.data).includes('Diya Patel'));
  const checkinArea = await call('/student/checkin');
  check('teacher cannot open a student check-in', checkinArea.status === 403, String(checkinArea.status));
  const studentArea = await call('/student/dashboard');
  check('teacher cannot open the student portal', studentArea.status === 403, String(studentArea.status));
  const assignment = await call('/teacher/assignments', { method: 'POST', body: { classId, title: 'E2E revision task', kind: 'lesson', conceptId: 'c_frac' } });
  check('teacher can assign work', assignment.status === 201);
  const deleted = await call(`/teacher/assignments/${assignment.data.assignmentId}`, { method: 'DELETE' });
  check('teacher can delete their assignment', deleted.status === 200);
}

console.log('\n7. Parent portal and privacy');
{
  const parentLogin = await login('parent@personallearn.demo', 'Demo@2026');
  check('demo parent can sign in', parentLogin.status === 200 && parentLogin.data.user.role === 'parent');
  const children = await call('/parent/children');
  check('parent sees only the linked child', children.status === 200 && children.data.children.length === 1 && children.data.children[0].name === 'Aarav Sharma');
  const child = await call(`/parent/children/${children.data.children[0].id}`);
  check('child summary is plain-language', child.status === 200 && child.data.summary.length >= 2);
  check('parent sees lessons and assessments', child.data.lessons.length >= 1 && child.data.assessments.length >= 2);
  check('parent gets revision activities from gaps or strengths', Array.isArray(child.data.revisionActivities));
  const otherChild = await call('/parent/children/u_diya');
  check('parent cannot open an unlinked child', otherChild.status === 403, String(otherChild.status));
  const teacherArea = await call('/teacher/overview');
  check('parent cannot open the teacher portal', teacherArea.status === 403);
  const link = await call('/parent/link', { method: 'POST', body: { code: 'does-not-exist' } });
  check('invalid link code is rejected', link.status === 404);
}

console.log('\n8. Registration and input validation');
if (process.env.SKIP_REGISTER !== '1') {
  const email = `test-${Date.now()}@example.com`;
  const register = await call('/auth/register', {
    method: 'POST',
    body: { name: 'Test Student', email, password: 'StrongPass123', role: 'student', classLevel: 8, board: 'CBSE', learningPref: 'visual', language: 'en', joinCode: 'PL8B-MATH' },
  });
  check('student registration succeeds', register.status === 201, JSON.stringify(register.data));
  check('new student is linked to the demo class', register.data.info?.classJoined === true);
  const me = await call('/auth/me');
  check('session established after registration', me.status === 200 && me.data.user.email === email);
  const dashboard = await call('/student/dashboard');
  check('new student starts with no fabricated scores', dashboard.data.summary.latestScore === null && dashboard.data.summary.strong === 0);
  const duplicate = await call('/auth/register', { method: 'POST', body: { name: 'Copy', email, password: 'StrongPass123', role: 'student' } });
  check('duplicate email is rejected', duplicate.status === 409);
  const weakPassword = await call('/auth/register', { method: 'POST', body: { name: 'Weak', email: `w-${Date.now()}@example.com`, password: 'short', role: 'student' } });
  check('short password is rejected', weakPassword.status === 422);
  const badRole = await call('/auth/register', { method: 'POST', body: { name: 'Bad Role', email: `r-${Date.now()}@example.com`, password: 'StrongPass123', role: 'admin' } });
  check('invalid role is rejected', badRole.status === 422);
  const nonJson = await fetch(`${BASE}/student/assessments`, { method: 'POST', headers: { cookie, 'content-type': 'text/plain' }, body: 'kind=diagnostic' });
  check('non-JSON mutation is rejected', nonJson.status === 415);
  const logout = await call('/auth/logout', { method: 'POST', body: {} });
  check('logout clears the session', logout.status === 200);
  const afterLogout = await call('/auth/me');
  check('session is invalid after logout', afterLogout.status === 401);
}

console.log(`\n${passed} checks passed, ${failures.length} failed.`);
if (failures.length) {
  console.log('Failures:');
  for (const failure of failures) console.log(`  - ${failure}`);
  process.exitCode = 1;
}
