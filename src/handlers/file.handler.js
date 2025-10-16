const logger = require('../utils/logger');
const slackService = require('../services/slack.service');
const keywordService = require('../services/keyword.service');

class FileHandler {
  async handleFileUpload(event) {
    try {
      const file = event.files[0];
      
      if (!file.name.endsWith('.csv')) {
        await slackService.sendEphemeral(
          event.channel,
          event.user,
          '❌ Please upload a CSV file'
        );
        return null;
      }

      // Download file
      const fileContent = await slackService.downloadFile(file.url_private);
      
      // Parse CSV
      const keywords = await keywordService.parseCSV(fileContent.toString());
      
      logger.info(`Parsed ${keywords.length} keywords from CSV`);
      
      return keywords;
    } catch (error) {
      logger.error('File upload handling failed', error);
      throw error;
    }
  }
}

module.exports = new FileHandler();