// Tipu-tipu Detector: the scoring model, kept apart from the page.
// Everything here is plain calculation (no page, no network), so it can be
// reused or tested on its own. The weights live in model.json.

export const INTERVAL = 150; // milliseconds between two samples
export const FORMAT = 'tipu-tipu-model';
export const VERSION = 1;

const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const sd = a => { if (a.length < 3) return null; const m = avg(a); return Math.sqrt(avg(a.map(x => (x - m) ** 2))) };
const mean = (list, key) => avg(list.map(x => x[key]).filter(Number.isFinite));

// Facial movements shown live, in the charts and in the detail tables.
export const FACE = [
  ['blink', 'Kedip / mata tertutup', ['eyeBlinkLeft', 'eyeBlinkRight']],
  ['squint', 'Mata menyipit', ['eyeSquintLeft', 'eyeSquintRight']],
  ['wide', 'Mata membelalak', ['eyeWideLeft', 'eyeWideRight']],
  ['browUp', 'Alis bagian dalam naik', ['browInnerUp']],
  ['browDown', 'Alis mengernyit', ['browDownLeft', 'browDownRight']],
  ['smile', 'Senyum', ['mouthSmileLeft', 'mouthSmileRight']],
  ['frown', 'Sudut bibir turun', ['mouthFrownLeft', 'mouthFrownRight']],
  ['press', 'Bibir ditekan', ['mouthPressLeft', 'mouthPressRight']],
  ['pucker', 'Bibir mengerucut', ['mouthPucker']],
  ['jaw', 'Rahang terbuka', ['jawOpen']],
];

// The four signals that make up the score. Their weights come from model.json.
export const SIGNALS = [
  { key: 'duchenne', label: 'senyum lebar sampai ke mata', name: 'Senyum lebar sampai ke mata' },
  { key: 'eyes', label: 'mata banyak bergerak', name: 'Gerak bola mata' },
  { key: 'variation', label: 'nada suara naik-turun', name: 'Nada suara naik-turun' },
  { key: 'pause', label: 'banyak jeda saat bicara', name: 'Porsi jeda saat bicara' },
];
export const KEYS = SIGNALS.map(s => s.key);

// Used when model.json can't be loaded (for example when the page is opened as a file).
export const DEFAULT_WEIGHTS = { duchenne: .5, eyes: .2, variation: .15, pause: .15 };

// Frames with nobody, several people at once or a tiny face are skipped.
export function readFace(result) {
  if (result.faceLandmarks.length !== 1 || !result.faceBlendshapes.length) return null;
  const marks = result.faceLandmarks[0], xs = marks.map(p => p.x), ys = marks.map(p => p.y);
  const width = Math.max(...xs) - Math.min(...xs), size = width * (Math.max(...ys) - Math.min(...ys));
  if (size < .01) return null;
  const m = Object.fromEntries(result.faceBlendshapes[0].categories.map(c => [c.categoryName, c.score]));
  const of = names => avg(names.map(n => m[n] || 0));
  return {
    size,
    values: Object.fromEntries(FACE.map(([key, , names]) => [key, of(names)])),
    look: ['In', 'Out', 'Up', 'Down'].map(d => of(['eyeLook' + d + 'Left', 'eyeLook' + d + 'Right'])),
    nose: { x: marks[1].x / width, y: marks[1].y / width },
  };
}

// One person's measurements from the frames and sound collected for them.
export function measure(s) {
  const smile = avg(s.faces.map(f => f.smile * (1 + f.squint)));
  // A blink is counted each time the eyes go from open to closed.
  let blinks = 0, shut = false;
  for (const f of s.faces) { if (!shut && f.blink > .45) { blinks++; shut = true } else if (f.blink < .3) shut = false }
  const seconds = s.faces.length * INTERVAL / 1000;
  const head = avg(s.faces.slice(1).map((f, i) => Math.hypot(f.nose.x - s.faces[i].nose.x, f.nose.y - s.faces[i].nose.y)));
  const extra = {
    ...Object.fromEntries(FACE.map(([key]) => [key, mean(s.faces, key)])),
    blinkRate: blinks * 60 / seconds, blinks, head, seconds, frames: s.faces.length,
    pitchHz: mean(s.voices, 'pitch'), volume: mean(s.voices, 'db'),
  };
  const eyes = avg(s.faces.slice(1).map((f, i) => avg(f.look.map((x, j) => Math.abs(x - s.faces[i].look[j])))));
  const pitches = s.voices.map(x => x.pitch).filter(Number.isFinite), spread = sd(pitches);
  return { ...extra, duchenne: smile, eyes, variation: spread === null ? null : spread / avg(pitches), pause: pitches.length ? s.voices.filter(x => !x.loud).length / s.voices.length : null };
}

// Each signal rescaled from 0 (lowest in this video) to 1 (highest in this video).
// A signal that fewer than two people have, or that is the same for everyone, is left out.
export function relative(valuesList) {
  const rel = valuesList.map(() => ({}));
  for (const key of KEYS) {
    const have = valuesList.map((v, i) => [v[key], i]).filter(([x]) => Number.isFinite(x));
    if (have.length < 2) continue;
    const xs = have.map(([x]) => x), min = Math.min(...xs), max = Math.max(...xs);
    if (max - min < 1e-6) continue;
    for (const [x, i] of have) rel[i][key] = (x - min) / (max - min);
  }
  return rel;
}

// Score 0-100 from the relative signals: a weighted average of the signals this person has.
export function score(rel, weights) {
  let points = 0, weight = 0;
  for (const key of KEYS) if (Number.isFinite(rel[key]) && weights[key] > 0) { points += weights[key] * rel[key]; weight += weights[key] }
  return weight ? Math.round(100 * points / weight) : 0;
}

// Scores are relative: each person is compared only with the others in the same video.
export function rank(list, weights = DEFAULT_WEIGHTS) {
  const people = list.filter(s => s.faces.length >= 5).map((s, i) => ({ number: i + 1, thumb: s.thumb, values: measure(s) }));
  const rel = relative(people.map(p => p.values));
  people.forEach((p, i) => {
    p.rel = rel[i];
    p.score = score(rel[i], weights);
    p.reasons = SIGNALS.filter(({ key }) => weights[key] > .01 && rel[i][key] >= .7).map(s => s.label);
  });
  return people;
}

// ---------- Learning from labelled videos ----------

export const MIN_VIDEOS = 3; // labelled videos needed before the weights are refit
const PRIOR_SCALE = 4, PRIOR_STRENGTH = 1, STEPS = 3000, RATE = .1;

const sigmoid = z => 1 / (1 + Math.exp(-z));
export const cleanWeights = w => {
  const out = {}; let total = 0;
  for (const key of KEYS) { out[key] = Math.max(0, Number(w?.[key]) || 0); total += out[key] }
  if (!(total > 1e-9)) return { ...DEFAULT_WEIGHTS };
  for (const key of KEYS) out[key] /= total;
  return out;
};

// One labelled video, as saved: only the four signal values per person, no pictures.
export function videoRecord(people, labels, meta = {}) {
  return {
    savedAt: meta.savedAt || new Date().toISOString(),
    source: meta.source || null,
    people: people.map((p, i) => ({
      label: ['liar', 'honest'].includes(labels[i]) ? labels[i] : 'unknown',
      values: Object.fromEntries(KEYS.map(k => [k, Number.isFinite(p.values[k]) ? p.values[k] : null])),
    })),
  };
}

// Rows for training: the relative signals of every labelled person (missing signal = 0.5, the middle).
export function examples(videos) {
  const rows = [];
  videos.forEach((video, v) => {
    const rel = relative(video.people.map(p => p.values));
    video.people.forEach((p, i) => {
      if (p.label !== 'liar' && p.label !== 'honest') return;
      rows.push({ video: v, x: KEYS.map(k => Number.isFinite(rel[i][k]) ? rel[i][k] : .5), y: p.label === 'liar' ? 1 : 0 });
    });
  });
  return rows;
}

// Logistic regression, pulled toward the starting weights and kept non-negative
// so the result still reads as "how much each signal counts".
export function fit(rows, prior = DEFAULT_WEIGHTS) {
  const p0 = cleanWeights(prior), mu = KEYS.map(k => PRIOR_SCALE * p0[k]);
  let beta = mu.slice(), bias = 0;
  const n = Math.max(1, rows.length);
  for (let step = 0; step < STEPS; step++) {
    const g = KEYS.map(() => 0); let gb = 0;
    for (const { x, y } of rows) {
      const err = sigmoid(bias + x.reduce((s, xi, j) => s + beta[j] * xi, 0)) - y;
      x.forEach((xi, j) => g[j] += err * xi); gb += err;
    }
    beta = beta.map((b, j) => Math.max(0, b - RATE * (g[j] / n + PRIOR_STRENGTH * (b - mu[j]) / n)));
    bias -= RATE * (gb / n + .01 * bias / n);
  }
  return { weights: cleanWeights(Object.fromEntries(KEYS.map((k, j) => [k, beta[j]]))), bias, coefficients: Object.fromEntries(KEYS.map((k, j) => [k, beta[j]])) };
}

// What the dataset holds, and whether there is enough to learn from.
export function summary(videos) {
  const rows = examples(videos), liars = rows.filter(r => r.y).length;
  const usable = new Set(rows.map(r => r.video)).size;
  return { videos: usable, people: rows.length, liars, honest: rows.length - liars, ready: usable >= MIN_VIDEOS && liars > 0 && liars < rows.length };
}

// Leave one video out: learn from the others, then check whether the top-scored
// labelled person in the left-out video really lied. Compared with the starting
// weights and with a blind guess.
export function evaluate(videos, prior = DEFAULT_WEIGHTS) {
  let tested = 0, learnedHits = 0, defaultHits = 0, chance = 0;
  videos.forEach((video, v) => {
    const rel = relative(video.people.map(p => p.values));
    const labelled = video.people.map((p, i) => ({ label: p.label, rel: rel[i] })).filter(p => p.label === 'liar' || p.label === 'honest');
    const liars = labelled.filter(p => p.label === 'liar').length;
    if (labelled.length < 2 || !liars) return;
    const rest = videos.filter((_, j) => j !== v);
    if (!summary(rest).ready) return;
    const learned = fit(examples(rest), prior).weights;
    const top = w => labelled.reduce((best, p) => score(p.rel, w) > score(best.rel, w) ? p : best);
    tested++;
    if (top(learned).label === 'liar') learnedHits++;
    if (top(prior).label === 'liar') defaultHits++;
    chance += liars / labelled.length;
  });
  return { tested, learnedHits, defaultHits, chance };
}

// ---------- The model file (model.json and exports) ----------

export function emptyModel(weights = DEFAULT_WEIGHTS) {
  return { format: FORMAT, version: VERSION, defaultWeights: cleanWeights(weights), learnedWeights: null, useLearned: true, updatedAt: null, videos: [] };
}

// Checks a loaded or imported file and returns a clean model, or throws with a reason.
export function parseModel(data) {
  if (!data || data.format !== FORMAT) throw Error('Ini bukan file model Tipu-tipu Detector.');
  if (data.version !== VERSION) throw Error('Versi file model tidak dikenal.');
  const model = emptyModel(data.defaultWeights || DEFAULT_WEIGHTS);
  model.learnedWeights = data.learnedWeights ? cleanWeights(data.learnedWeights) : null;
  model.useLearned = data.useLearned !== false;
  model.updatedAt = typeof data.updatedAt === 'string' ? data.updatedAt : null;
  model.videos = (Array.isArray(data.videos) ? data.videos : []).filter(v => Array.isArray(v?.people)).map(v => ({
    savedAt: typeof v.savedAt === 'string' ? v.savedAt : null,
    source: typeof v.source === 'string' ? v.source : null,
    people: v.people.map(p => ({
      label: ['liar', 'honest'].includes(p?.label) ? p.label : 'unknown',
      values: Object.fromEntries(KEYS.map(k => [k, Number.isFinite(p?.values?.[k]) ? p.values[k] : null])),
    })),
  }));
  return model;
}

// The weights the page scores with right now.
export const activeWeights = model => model.useLearned && model.learnedWeights ? model.learnedWeights : model.defaultWeights;

// Adds a labelled video and refits when there is enough. Returns a new model.
export function learn(model, video) {
  const next = { ...model, videos: [...model.videos, video] };
  return refit(next);
}
export function refit(model) {
  const s = summary(model.videos);
  return { ...model, learnedWeights: s.ready ? fit(examples(model.videos), model.defaultWeights).weights : null, updatedAt: new Date().toISOString() };
}
