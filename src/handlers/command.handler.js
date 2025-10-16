const logger = require('../utils/logger');
const slackService = require('../services/slack.service');
const keywordService = require('../services/keyword.service');
const dbService = require('../services/db.service');
const eventHandler = require('./event.handler');

class CommandHandler {
  async handleProcessCommand(command, ack, say) {
    await ack();

    try {
      const text = command.text.trim();

      if (!text) {
        await say('Please provide keywords. Usage: `/process keyword1, keyword2, keyword3`');
        return;
      }

      // Parse keywords from text
      const keywords = keywordService.parseTextList(text);

      if (keywords.length === 0) {
        await say('❌ No valid keywords found');
        return;
      }

      await say(`📝 Processing ${keywords.length} keywords...`);

      await eventHandler.processKeywords(
        keywords,
        command.channel_id,
        command.user_id,
        say
      );
    } catch (error) {
      logger.error('Process command failed', error);
      await say('❌ Command failed. Please try again.');
    }
  }

  async handleHistoryCommand(command, ack, say) {
    await ack();

    try {
      const history = await dbService.getUserHistory(command.user_id, 10);

      if (history.length === 0) {
        await say('📋 No processing history found');
        return;
      }

      const blocks = [
        {
          type: 'header',
          text: {
            type: 'plain_text',
            text: '📋 Your Processing History'
          }
        }
      ];

      history.forEach((batch, idx) => {
        const date = new Date(batch.created_at).toLocaleString();
        const status = batch.status === 'completed' ? '✅' : '⏳';
        
        blocks.push({
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*${idx + 1}.* ${status} ${date}\n_Keywords:_ ${batch.cleaned_keywords.slice(0, 5).join(', ')}${batch.cleaned_keywords.length > 5 ? '...' : ''}\n_Status:_ ${batch.status}`
          }
        });
      });

      await say({ blocks });
    } catch (error) {
      logger.error('History command failed', error);
      await say('❌ Failed to retrieve history');
    }
  }

  async handleHelpCommand(command, ack, say) {
    await ack();

    const helpText = `
*Slackbot Content Pipeline - Help*

*Commands:*
• \`/process \` - Process a list of keywords
  Example: \`/process seo tips, content marketing, blogging\`

• \`/history\` - View your processing history

• \`/help\` - Show this help message

*File Upload:*
Upload a CSV file with keywords to automatically process them.

*Features:*
✅ Automatic keyword clustering
✅ AI-generated content outlines
✅ Post idea generation
✅ Comprehensive PDF reports
✅ Search-based research

*Need help?* Contact your administrator.
    `;

    await say(helpText);
  }
}

module.exports = new CommandHandler();