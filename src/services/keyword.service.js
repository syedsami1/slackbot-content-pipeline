const { parse } = require('csv-parse/sync');
const logger = require('../utils/logger');
const { 
  cleanKeyword, 
  deduplicateKeywords,
  removeStopwordsFromKeyword 
} = require('../utils/helpers');
const { validateKeywords } = require('../utils/validation');

class KeywordService {
  async parseCSV(fileContent) {
    try {
      const records = parse(fileContent, {
        columns: false,
        skip_empty_lines: true,
        trim: true
      });

      const keywords = records.flat().filter(k => k && k.trim().length > 0);
      return keywords;
    } catch (error) {
      logger.error('CSV parsing failed', error);
      throw new Error('Invalid CSV format');
    }
  }

  parseTextList(text) {
    const keywords = text
      .split(/[\n,;]+/)
      .map(k => k.trim())
      .filter(k => k.length > 0);
    
    return keywords;
  }

  cleanKeywords(keywords) {
    const cleaned = keywords.map(cleanKeyword);
    const deduplicated = deduplicateKeywords(cleaned);
    
    logger.info(`Cleaned ${keywords.length} keywords to ${deduplicated.length} unique keywords`);
    
    return deduplicated;
  }

  normalizeKeywords(keywords) {
    return keywords.map(keyword => {
      const cleaned = removeStopwordsFromKeyword(keyword);
      return cleaned.length > 0 ? cleaned : keyword;
    });
  }

  async processKeywords(keywords) {
    validateKeywords(keywords);
    
    const cleaned = this.cleanKeywords(keywords);
    const normalized = this.normalizeKeywords(cleaned);
    
    return {
      raw: keywords,
      cleaned: cleaned,
      normalized: normalized
    };
  }

  validateKeywordBatch(keywords) {
    const errors = [];

    if (keywords.length === 0) {
      errors.push('No keywords provided');
    }

    if (keywords.length > 1000) {
      errors.push('Too many keywords (max 1000)');
    }

    const tooLong = keywords.filter(k => k.length > 100);
    if (tooLong.length > 0) {
      errors.push(`${tooLong.length} keywords exceed 100 characters`);
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}

module.exports = new KeywordService();