const Groq = require('groq-sdk');
const config = require('../config/environment');
const logger = require('../utils/logger');

class LLMService {
  constructor() {
    this.groq = new Groq({
      apiKey: config.groq.apiKey
    });
  }

  async generateEmbedding(text) {
    // Simple embedding using character frequency (fallback)
    // In production, use OpenAI embeddings or similar
    const vector = new Array(384).fill(0);
    for (let i = 0; i < text.length && i < 384; i++) {
      vector[i] = text.charCodeAt(i) / 255;
    }
    return vector;
  }

  async generatePostIdea(keywords, searchResults) {
    try {
      const prompt = `Given these keywords: ${keywords.join(', ')}
      
And these top-ranking content topics:
${searchResults.map(r => `- ${r.title}`).join('\n')}

Generate ONE compelling blog post idea that:
1. Targets these keywords naturally
2. Provides unique value beyond existing content
3. Has strong SEO potential

Return ONLY a JSON object with this structure:
{
  "title": "Post title",
  "description": "2-3 sentence description"
}`;

      const completion = await this.groq.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: 'mixtral-8x7b-32768',
        temperature: 0.7,
        max_tokens: 500
      });

      const response = completion.choices[0].message.content.trim();
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return {
        title: `Complete Guide to ${keywords[0]}`,
        description: `Comprehensive guide covering all aspects of ${keywords.join(', ')}`
      };
    } catch (error) {
      logger.error('Failed to generate post idea', error);
      return {
        title: `Ultimate Guide: ${keywords[0]}`,
        description: `In-depth exploration of ${keywords.join(', ')} with actionable insights`
      };
    }
  }

  async generateOutline(keywords, searchResults) {
    try {
      const headings = searchResults
        .flatMap(r => r.headings || [])
        .slice(0, 20);

      const prompt = `Create a comprehensive blog post outline for keywords: ${keywords.join(', ')}

Based on analysis of top-ranking content with these headings:
${headings.join('\n')}

Generate a structured outline with:
- Introduction
- 4-6 main sections with subsections
- Conclusion

Return ONLY a JSON object:
{
  "introduction": "Hook and overview",
  "sections": [
    {
      "title": "Section title",
      "subsections": ["Sub 1", "Sub 2"]
    }
  ],
  "conclusion": "Summary and CTA"
}`;

      const completion = await this.groq.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: 'mixtral-8x7b-32768',
        temperature: 0.6,
        max_tokens: 1500
      });

      const response = completion.choices[0].message.content.trim();
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return this.generateDefaultOutline(keywords, headings);
    } catch (error) {
      logger.error('Failed to generate outline', error);
      return this.generateDefaultOutline(keywords, searchResults.flatMap(r => r.headings || []));
    }
  }

  generateDefaultOutline(keywords, headings) {
    const mainKeyword = keywords[0];
    return {
      introduction: `Introduction to ${mainKeyword} covering key concepts and importance`,
      sections: [
        {
          title: `Understanding ${mainKeyword}`,
          subsections: ['Definition and basics', 'Key components', 'Common misconceptions']
        },
        {
          title: `Benefits and Applications`,
          subsections: ['Primary advantages', 'Use cases', 'Industry applications']
        },
        {
          title: `Best Practices`,
          subsections: ['Getting started', 'Advanced techniques', 'Common pitfalls']
        },
        {
          title: `Tools and Resources`,
          subsections: ['Recommended tools', 'Learning resources', 'Community support']
        }
      ],
      conclusion: `Summary of key takeaways and next steps for ${mainKeyword}`
    };
  }

  async clusterKeywords(keywords) {
    // Simple semantic clustering based on word similarity
    const clusters = [];
    const used = new Set();

    for (const keyword of keywords) {
      if (used.has(keyword)) continue;

      const cluster = [keyword];
      used.add(keyword);

      const keywordWords = new Set(keyword.toLowerCase().split(' '));

      for (const other of keywords) {
        if (used.has(other)) continue;

        const otherWords = new Set(other.toLowerCase().split(' '));
        const intersection = new Set([...keywordWords].filter(x => otherWords.has(x)));
        const union = new Set([...keywordWords, ...otherWords]);
        
        // Jaccard similarity
        const similarity = intersection.size / union.size;

        if (similarity > 0.3 && cluster.length < 10) {
          cluster.push(other);
          used.add(other);
        }
      }

      clusters.push({
        name: keyword,
        keywords: cluster
      });
    }

    return clusters;
  }
}

module.exports = new LLMService();