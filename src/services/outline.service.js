const logger = require('../utils/logger');
const searchService = require('./search.service');
const llmService = require('./llm.service');

class OutlineService {
  async generateOutlineForCluster(cluster) {
    try {
      logger.info(`Generating outline for cluster: ${cluster.name}`);

      // Search for top-ranking content
      const searchResults = await searchService.searchCluster(cluster.keywords);

      if (searchResults.length === 0) {
        logger.warn(`No search results for cluster: ${cluster.name}`);
        return this.generateDefaultOutline(cluster);
      }

      // Generate outline using LLM
      const outline = await llmService.generateOutline(cluster.keywords, searchResults);

      return {
        cluster: cluster.name,
        keywords: cluster.keywords,
        outline: outline,
        sources: searchResults.slice(0, 5).map(r => ({
          title: r.title,
          url: r.url
        }))
      };
    } catch (error) {
      logger.error('Outline generation failed', error);
      return this.generateDefaultOutline(cluster);
    }
  }

  generateDefaultOutline(cluster) {
    return {
      cluster: cluster.name,
      keywords: cluster.keywords,
      outline: {
        introduction: `Overview of ${cluster.name} and its importance`,
        sections: [
          {
            title: 'Fundamentals',
            subsections: ['Key concepts', 'Basic principles']
          },
          {
            title: 'Practical Applications',
            subsections: ['Use cases', 'Examples']
          },
          {
            title: 'Best Practices',
            subsections: ['Tips and tricks', 'Common mistakes']
          }
        ],
        conclusion: 'Summary and next steps'
      },
      sources: []
    };
  }

  formatOutlineForDisplay(outlineData) {
    const lines = [];
    
    lines.push(`*Cluster:* ${outlineData.cluster}`);
    lines.push(`*Keywords:* ${outlineData.keywords.join(', ')}`);
    lines.push('');
    lines.push('*Outline:*');
    lines.push(`Introduction: ${outlineData.outline.introduction}`);
    lines.push('');
    
    outlineData.outline.sections.forEach((section, idx) => {
      lines.push(`${idx + 1}. ${section.title}`);
      section.subsections.forEach(sub => {
        lines.push(`   • ${sub}`);
      });
    });
    
    lines.push('');
    lines.push(`Conclusion: ${outlineData.outline.conclusion}`);
    
    if (outlineData.sources.length > 0) {
      lines.push('');
      lines.push('*Top Sources:*');
      outlineData.sources.forEach((source, idx) => {
        lines.push(`${idx + 1}. <${source.url}|${source.title}>`);
      });
    }
    
    return lines.join('\n');
  }
}

module.exports = new OutlineService();