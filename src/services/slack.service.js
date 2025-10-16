const { App } = require('@slack/bolt');
const config = require('../config/environment');
const logger = require('../utils/logger');

class SlackService {
  constructor() {
    this.app = new App({
      token: config.slack.botToken,
      signingSecret: config.slack.signingSecret,
      socketMode: true,
      appToken: config.slack.appToken
    });
  }

  async sendMessage(channel, text, blocks = null) {
    try {
      const payload = {
        channel,
        text
      };

      if (blocks) {
        payload.blocks = blocks;
      }

      await this.app.client.chat.postMessage(payload);
    } catch (error) {
      logger.error('Failed to send Slack message', error);
      throw error;
    }
  }

  async sendEphemeral(channel, user, text) {
    try {
      await this.app.client.chat.postEphemeral({
        channel,
        user,
        text
      });
    } catch (error) {
      logger.error('Failed to send ephemeral message', error);
    }
  }

  async uploadFile(channel, filepath, filename, title) {
    try {
      const fs = require('fs');
      const fileContent = fs.readFileSync(filepath);

      await this.app.client.files.uploadV2({
        channel_id: channel,
        file: fileContent,
        filename: filename,
        title: title
      });

      logger.info(`File uploaded to Slack: ${filename}`);
    } catch (error) {
      logger.error('Failed to upload file to Slack', error);
      throw error;
    }
  }

  async downloadFile(fileUrl) {
    try {
      const axios = require('axios');
      const response = await axios.get(fileUrl, {
        headers: {
          'Authorization': `Bearer ${config.slack.botToken}`
        },
        responseType: 'arraybuffer'
      });

      return Buffer.from(response.data);
    } catch (error) {
      logger.error('Failed to download file from Slack', error);
      throw error;
    }
  }

  createProgressBlocks(message) {
    return [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `⚙️ *Processing Keywords*\n${message}`
        }
      }
    ];
  }

  createResultBlocks(summary) {
    return [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: '✅ Content Pipeline Complete'
        }
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Total Keywords:*\n${summary.totalKeywords}`
          },
          {
            type: 'mrkdwn',
            text: `*Clusters Created:*\n${summary.clustersCount}`
          },
          {
            type: 'mrkdwn',
            text: `*Post Ideas:*\n${summary.postIdeasCount}`
          },
          {
            type: 'mrkdwn',
            text: `*Processing Time:*\n${summary.processingTime}`
          }
        ]
      },
      {
        type: 'divider'
      }
    ];
  }

  createClusterBlock(cluster, postIdea, outline) {
    const blocks = [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*📊 Cluster: ${cluster.cluster_name}*\n_Keywords:_ ${cluster.keywords.join(', ')}`
        }
      }
    ];

    if (postIdea) {
      blocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*💡 Post Idea:* ${postIdea.title}\n${postIdea.description}`
        }
      });
    }

    if (outline) {
      const outlineText = this.formatOutlineText(outline.content);
      blocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*📝 Outline:*\n${outlineText}`
        }
      });
    }

    blocks.push({ type: 'divider' });

    return blocks;
  }

  formatOutlineText(outline) {
    let text = `_Introduction:_ ${outline.introduction}\n\n`;
    
    outline.sections.forEach((section, idx) => {
      text += `*${idx + 1}. ${section.title}*\n`;
      section.subsections.forEach(sub => {
        text += `   • ${sub}\n`;
      });
      text += '\n';
    });

    text += `_Conclusion:_ ${outline.conclusion}`;
    
    return text.substring(0, 2900); // Slack limit
  }

  getApp() {
    return this.app;
  }
}

module.exports = new SlackService();