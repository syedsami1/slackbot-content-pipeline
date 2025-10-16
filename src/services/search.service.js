const axios = require('axios');
const cheerio = require('cheerio');
const { search } = require('duck-duck-scrape');
const config = require('../config/environment');
const logger = require('../utils/logger');
const cacheService = require('./cache.service');
const { sleep } = require('../utils/helpers');

class SearchService {
  constructor() {
    this.provider = config.search.provider || 'duckduckgo';
    this.serperApiKey = config.search.serperApiKey;
    this.serpApiKey = config.search.serpApiKey;
    
    logger.info(`Search service initialized with provider: ${this.provider}`);
  }

  async searchKeyword(keyword) {
    try {
      // Check cache first
      const cached = await cacheService.getCachedSearchResults(keyword);
      if (cached) {
        logger.info(`Cache hit for keyword: ${keyword}`);
        return cached;
      }

      await sleep(500); // Rate limiting

      let results;
      
      switch (this.provider) {
        case 'serper':
          results = await this.searchWithSerper(keyword);
          break;
        case 'serpapi':
          results = await this.searchWithSerpApi(keyword);
          break;
        case 'duckduckgo':
        default:
          results = await this.searchWithDuckDuckGo(keyword);
          break;
      }

      // Cache results
      await cacheService.cacheSearchResults(keyword, results);
      
      return results;
    } catch (error) {
      logger.error(`Search failed for keyword: ${keyword}`, error.message);
      return [];
    }
  }

  /**
   * DuckDuckGo Search - Completely FREE, no API key required
   * No credit card, no signup needed
   */
  async searchWithDuckDuckGo(keyword) {
    try {
      logger.info(`Searching DuckDuckGo for: ${keyword}`);
      
      const searchResults = await search(keyword, {
        safeSearch: 'moderate'
      });

      if (!searchResults || !searchResults.results) {
        return [];
      }

      const results = searchResults.results.slice(0, 10).map(result => ({
        title: result.title || '',
        url: result.url || '',
        description: result.description || '',
        headings: this.extractHeadings(result.description || result.title || '')
      }));

      logger.info(`DuckDuckGo returned ${results.length} results for: ${keyword}`);
      return results;
    } catch (error) {
      logger.error(`DuckDuckGo search error for ${keyword}:`, error.message);
      
      // Fallback to Google scraping (no API key needed)
      return await this.searchWithGoogleScrape(keyword);
    }
  }

  /**
   * Google Scraping Fallback - FREE, no API key
   * Scrapes Google search results directly
   */
  async searchWithGoogleScrape(keyword) {
    try {
      logger.info(`Scraping Google for: ${keyword}`);
      
      const encodedQuery = encodeURIComponent(keyword);
      const url = `https://www.google.com/search?q=${encodedQuery}&num=10`;
      
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        },
        timeout: 10000
      });

      const $ = cheerio.load(response.data);
      const results = [];

      $('.g').each((i, element) => {
        if (results.length >= 10) return false;

        const titleEl = $(element).find('h3').first();
        const linkEl = $(element).find('a').first();
        const descEl = $(element).find('.VwiC3b, .yXK7lf').first();

        const title = titleEl.text().trim();
        const url = linkEl.attr('href');
        const description = descEl.text().trim();

        if (title && url && url.startsWith('http')) {
          results.push({
            title,
            url,
            description,
            headings: this.extractHeadings(description || title)
          });
        }
      });

      logger.info(`Google scraping returned ${results.length} results for: ${keyword}`);
      return results;
    } catch (error) {
      logger.error(`Google scraping failed for ${keyword}:`, error.message);
      return [];
    }
  }

  /**
   * Serper.dev API - FREE tier: 2,500 searches/month
   * No credit card required for free tier
   * Get API key: https://serper.dev/
   */
  async searchWithSerper(keyword) {
    try {
      if (!this.serperApiKey) {
        logger.warn('Serper API key not configured, falling back to DuckDuckGo');
        return await this.searchWithDuckDuckGo(keyword);
      }

      logger.info(`Searching Serper for: ${keyword}`);

      const response = await axios.post(
        'https://google.serper.dev/search',
        {
          q: keyword,
          num: 10
        },
        {
          headers: {
            'X-API-KEY': this.serperApiKey,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );

      if (!response.data.organic) {
        return [];
      }

      const results = response.data.organic.map(result => ({
        title: result.title,
        url: result.link,
        description: result.snippet || '',
        headings: this.extractHeadings(result.snippet || result.title)
      }));

      logger.info(`Serper returned ${results.length} results for: ${keyword}`);
      return results;
    } catch (error) {
      logger.error(`Serper API error: ${error.message}`);
      return await this.searchWithDuckDuckGo(keyword);
    }
  }

  /**
   * SerpApi - FREE tier: 100 searches/month
   * No credit card for free tier
   * Get API key: https://serpapi.com/
   */
  async searchWithSerpApi(keyword) {
    try {
      if (!this.serpApiKey) {
        logger.warn('SerpApi key not configured, falling back to DuckDuckGo');
        return await this.searchWithDuckDuckGo(keyword);
      }

      logger.info(`Searching SerpApi for: ${keyword}`);

      const response = await axios.get('https://serpapi.com/search', {
        params: {
          q: keyword,
          api_key: this.serpApiKey,
          engine: 'google',
          num: 10
        },
        timeout: 10000
      });

      if (!response.data.organic_results) {
        return [];
      }

      const results = response.data.organic_results.map(result => ({
        title: result.title,
        url: result.link,
        description: result.snippet || '',
        headings: this.extractHeadings(result.snippet || result.title)
      }));

      logger.info(`SerpApi returned ${results.length} results for: ${keyword}`);
      return results;
    } catch (error) {
      logger.error(`SerpApi error: ${error.message}`);
      return await this.searchWithDuckDuckGo(keyword);
    }
  }

  extractHeadings(text) {
    if (!text) return [];
    
    // Split by common delimiters and extract meaningful phrases
    const sentences = text.split(/[.!?;]+/).filter(s => s.trim().length > 10);
    
    // Also try to extract phrases in quotes or after colons
    const quotedPhrases = text.match(/"([^"]+)"|'([^']+)'|:\s*([^.!?]+)/g) || [];
    
    const allHeadings = [
      ...sentences.slice(0, 3),
      ...quotedPhrases.slice(0, 2).map(p => p.replace(/["':]/g, '').trim())
    ];
    
    return allHeadings
      .map(h => h.trim())
      .filter(h => h.length > 0 && h.length < 150)
      .slice(0, 5);
  }

  async searchCluster(keywords) {
    const allResults = [];
    
    // Search top 3 keywords in cluster
    const topKeywords = keywords.slice(0, 3);
    
    for (const keyword of topKeywords) {
      const results = await this.searchKeyword(keyword);
      allResults.push(...results);
      await sleep(1000); // Longer delay for free scraping services
    }

    // Remove duplicates by URL
    const uniqueResults = allResults.filter((result, index, self) =>
      index === self.findIndex(r => r.url === result.url)
    );

    return uniqueResults.slice(0, 15);
  }
}

module.exports = new SearchService();