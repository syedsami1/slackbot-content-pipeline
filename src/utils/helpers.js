const { removeStopwords } = require('stopword');

const cleanKeyword = (keyword) => {
  return keyword
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, ' ');
};

const deduplicateKeywords = (keywords) => {
  return [...new Set(keywords.map(k => cleanKeyword(k)))].filter(k => k.length > 0);
};

const removeStopwordsFromKeyword = (keyword) => {
  const words = keyword.split(' ');
  const filtered = removeStopwords(words);
  return filtered.join(' ') || keyword;
};

const chunkArray = (array, size) => {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
};

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

module.exports = {
  cleanKeyword,
  deduplicateKeywords,
  removeStopwordsFromKeyword,
  chunkArray,
  sleep
};