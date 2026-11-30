'use strict';

// English "per" and "end" are also ordinary rule words. Preserve their case
// until abbreviation expansion, so "per round" is not changed to
// "perception round". A bare abbreviation or explicit PER / END still works.
module.exports = function searchScript(script, lang) {
  if (lang !== 'en' || script.includes('/* reader-search: preserve ordinary per/end */')) return script;
  const originalQuery = String.raw`    var q = document.getElementById('query').value.replace(/^\s+|\s+$/g, '').toLowerCase();`;
  const originalStats = String.raw`
        .replace(/(^|[^a-z])(str|per|end|cha|int|agi|lck|luk)(?![a-z])/g, function(all, before, stat) {
            var names = {str:'strength',per:'perception',end:'endurance',cha:'charisma',int:'intelligence',agi:'agility',lck:'luck',luk:'luck'};
            return before + names[stat];
        });`;
  const replacement = String.raw`    /* reader-search: preserve ordinary per/end */
    var rawQuery = document.getElementById('query').value.replace(/^\s+|\s+$/g, '');
    var statOnly = /^(per|end)$/i.test(rawQuery);
    var q = rawQuery.replace(/(^|[^a-z])(str|per|end|cha|int|agi|lck|luk)(?![a-z])/gi, function(all, before, stat) {
        var key = stat.toLowerCase();
        if ((key === 'per' || key === 'end') && !statOnly && stat !== stat.toUpperCase()) return all;
        var names = {str:'strength',per:'perception',end:'endurance',cha:'charisma',int:'intelligence',agi:'agility',lck:'luck',luk:'luck'};
        return before + names[key];
    }).toLowerCase();`;
  const normalized = script.replace(/\r\n/g, '\n');
  if (!normalized.includes(originalQuery) || !normalized.includes(originalStats)) {
    throw new Error('Unexpected English search script format');
  }
  return normalized.replace(originalQuery, () => replacement).replace(originalStats, ';');
};
