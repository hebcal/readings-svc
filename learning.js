import '@hebcal/locales';
import '@hebcal/learning/arukhHaShulchanYomi';
import '@hebcal/learning/chofetzChaim';
import '@hebcal/learning/dirshuAmudYomi';
import '@hebcal/learning/dirshuDafHalacha';
import '@hebcal/learning/kitzurShulchanAruch';
import '@hebcal/learning/seferHaMitzvot';
import '@hebcal/learning/shemiratHaLashon';
import '@hebcal/learning/tanyaYomi';
import {calendar} from '@hebcal/core';
import {isoDateString} from '@hebcal/hdate';
import {getStartAndEnd} from './date.js';

/**
 * The series hebcal-api-go has no native schedule for. Each needs its
 * `@hebcal/learning/<name>` import above, which registers the schedule. The
 * order here is the order of a day's items in the response.
 */
const queryToDailyLearningName = {
  dsm: 'seferHaMitzvot',
  dcc: 'chofetzChaim',
  dshl: 'shemiratHaLashon',
  ayd: 'dirshuAmudYomi',
  ahsy: 'arukhHaShulchanYomi',
  dksa: 'kitzurShulchanAruch',
  ddh: 'dirshuDafHalacha',
  dtn: 'tanyaYomi',
};

/**
 * Render a daily-learning event as a classic-API item, limited to the fields
 * hebcal-api-go reads. Links carry no utm_* tracking: the caller adds its own.
 * @param {import('@hebcal/core').Event} ev
 * @param {string} locale
 * @return {Object}
 */
function eventToItem(ev, locale) {
  const title = ev.renderBrief(locale);
  const desc = ev.getDesc();
  const item = {
    title,
    date: isoDateString(ev.greg()),
    category: ev.getCategories()[0],
  };
  // The caller falls back to title when title_orig is absent
  if (title !== desc) {
    item.title_orig = desc;
  }
  item.hebrew = ev.renderBrief('he-x-NoNikud');
  const link = ev.url();
  if (link) {
    item.link = link;
  }
  if (ev.memo) {
    item.memo = ev.memo.normalize();
  }
  return item;
}

/**
 * Build the daily learning readings for a date range.
 * Reads `start` and `end` (YYYY-MM-DD) plus per-learning toggle params
 * (e.g. `dcc=on`) from the URL's search params.
 * @param {URL} url
 * @return {{items: Object[]}}
 */
export function dailyLearning(url) {
  const sp = url.searchParams;
  const { start, end } = getStartAndEnd(sp);
  const dailyLearning = {};
  for (const [queryName, learningKey] of Object.entries(queryToDailyLearningName)) {
    const val = sp.get(queryName);
    if (val === 'on' || val === '1') {
      dailyLearning[learningKey] = true;
    }
  }
  const locale = sp.get('lg') || 'en';
  const events = calendar({
    start,
    end,
    noHolidays: true,
    dailyLearning,
    locale,
  });
  return { items: events.map((ev) => eventToItem(ev, locale)) };
}
