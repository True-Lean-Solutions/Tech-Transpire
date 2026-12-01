// Media section rules (D-57): node --experimental-strip-types --no-warnings --test tests/media.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateVideos, sortVideos, formatDuration, isoDuration, getEmbed, watchUrl, type VideoEntry, type VideoData } from '../src/lib/media-core.ts';

const base: VideoData = {
  title: 'T', summary: 'S', description: 'D', collection: 'start-here', format: 'film', durationSeconds: 105,
  provider: 'vimeo', providerId: '123', featured: false, order: 1, publishedAt: new Date('2026-12-01'), draft: false,
};
const entry = (id: string, over: Partial<VideoData> = {}): VideoEntry => ({ id, filePath: `src/content/videos/${id}.yaml`, data: { ...base, ...over } });

test('a valid set passes', () => {
  assert.deepEqual(validateVideos([entry('a', { featured: true }), entry('b', { order: 2 }), entry('c', { collection: 'services' })]), []);
});

test('more than one featured video fails', () => {
  const errs = validateVideos([entry('a', { featured: true }), entry('b', { order: 2, featured: true })]);
  assert.equal(errs.length, 1);
  assert.match(errs[0], /More than one video has featured: true/);
});

test('a featured short fails', () => {
  assert.match(validateVideos([entry('a', { format: 'short', featured: true })])[0], /a short can't be featured/);
});

test('two entries with the same order in one collection fail', () => {
  assert.match(validateVideos([entry('a', { order: 3 }), entry('b', { order: 3 })])[0], /both order 3/);
  assert.deepEqual(validateVideos([entry('a', { order: 3 }), entry('b', { order: 3, collection: 'healthcare' })]), []);
});

test('drafts are ignored by the featured and order rules', () => {
  assert.deepEqual(validateVideos([entry('a', { featured: true }), entry('b', { featured: true, draft: true, order: 1 })]), []);
});

test('a planned video (providerId TBD) must stay a draft', () => {
  assert.match(validateVideos([entry('a', { providerId: 'TBD' })])[0], /must stay draft: true/);
  assert.deepEqual(validateVideos([entry('a', { providerId: 'TBD', draft: true })]), []);
});

test('file names must be kebab-case slugs', () => {
  assert.match(validateVideos([{ id: 'how-we-work', filePath: 'src/content/videos/How We Work.yaml', data: base }])[0], /kebab-case/);
  assert.match(validateVideos([entry('Bad_Slug')])[0], /kebab-case/);
});

test('sorting: collection order, then order', () => {
  const list = [entry('h', { collection: 'healthcare' }), entry('m2', { collection: 'our-method', order: 2 }), entry('m1', { collection: 'our-method', order: 1 }), entry('s', { collection: 'start-here' })];
  assert.deepEqual(sortVideos(list).map((e) => e.id), ['s', 'm1', 'm2', 'h']);
});

test('durations', () => {
  assert.equal(formatDuration(105), '1:45');
  assert.equal(formatDuration(272), '4:32');
  assert.equal(formatDuration(9), '0:09');
  assert.equal(isoDuration(105), 'PT1M45S');
  assert.equal(isoDuration(60), 'PT1M');
  assert.equal(isoDuration(3725), 'PT1H2M5S');
  assert.equal(isoDuration(30), 'PT30S');
});

test('embeds: captions on, autoplay after a click, muted only when asked', () => {
  const v = getEmbed({ provider: 'vimeo', providerId: '76979871', providerHash: 'abc', title: 'X' });
  assert.equal(v.src, 'https://player.vimeo.com/video/76979871?h=abc&title=0&byline=0&portrait=0&dnt=1&texttrack=en&autoplay=1');
  assert.equal(v.allow, 'autoplay; fullscreen; picture-in-picture');
  assert.match(getEmbed({ provider: 'vimeo', providerId: '1', title: 'X' }, { muted: true }).src, /&muted=1$/);
  const y = getEmbed({ provider: 'youtube', providerId: '_hbg9PJOWAk', title: 'X' }).src;
  assert.ok(y.startsWith('https://www.youtube-nocookie.com/embed/_hbg9PJOWAk?rel=0&'), y);
  assert.match(y, /cc_load_policy=1/);
  assert.equal(getEmbed({ provider: 'bunny', providerId: '12/ab-cd', title: 'X' }).src, 'https://iframe.mediadelivery.net/embed/12/ab-cd?autoplay=true&preload=false&responsive=true&captions=en');
  assert.doesNotMatch(getEmbed({ provider: 'youtube', providerId: 'x', title: 'X' }, { autoplay: false }).src, /autoplay/);
});

test('watch links on the host', () => {
  assert.equal(watchUrl({ provider: 'vimeo', providerId: '1', providerHash: 'h' }), 'https://vimeo.com/1/h');
  assert.equal(watchUrl({ provider: 'youtube', providerId: '_hbg9PJOWAk' }), 'https://www.youtube.com/watch?v=_hbg9PJOWAk');
  assert.equal(watchUrl({ provider: 'bunny', providerId: '12/ab' }), 'https://iframe.mediadelivery.net/play/12/ab');
});
