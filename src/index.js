const express = require('express');
const config = require('./config/environment');
const logger = require('./utils/logger');
const slackService = require('./services/slack.service');
const commandHandler = require('./handlers/command.handler');
const eventHandler = require('./handlers/event.handler');

// Initialize Express for health checks
const expressApp = express();

expressApp.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
});

expressApp.get('/', (req, res) => {
  res.status(200).json({ 
    message: 'Slackbot Content Pipeline',
    version: '1.0.0',
    status: 'running'
  });
});

// Get Slack app instance
const app = slackService.getApp();

// Command handlers
app.command('/process', async ({ command, ack, say }) => {
  await commandHandler.handleProcessCommand(command, ack, say);
});

app.command('/history', async ({ command, ack, say }) => {
  await commandHandler.handleHistoryCommand(command, ack, say);
});

app.command('/help', async ({ command, ack, say }) => {
  await commandHandler.handleHelpCommand(command, ack, say);
});

// Event handlers
app.event('file_shared', async ({ event, say }) => {
  await eventHandler.handleFileShare(event, say);
});

app.event('message', async ({ event, say }) => {
  // Ignore bot messages and threaded messages
  if (event.subtype || event.thread_ts) {
    return;
  }

  // Check if message contains keywords to process
  if (event.text && event.text.toLowerCase().includes('process keywords:')) {
    const keywordsText = event.text.replace(/process keywords:/i, '').trim();
    const keywordService = require('./services/keyword.service');
    const keywords = keywordService.parseTextList(keywordsText);

    if (keywords.length > 0) {
      await say(`📝 Processing ${keywords.length} keywords from your message...`);
      await eventHandler.processKeywords(keywords, event.channel, event.user, say);
    }
  }
});

// Error handling
app.error(async (error) => {
  logger.error('Slack app error', error);
});

// Start the app
(async () => {
  try {
    await app.start();
    logger.info('⚡️ Slackbot Content Pipeline is running!');
    
    expressApp.listen(config.app.port, () => {
      logger.info(`🌐 Express server running on port ${config.app.port}`);
    });
  } catch (error) {
    logger.error('Failed to start application', error);
    process.exit(1);
  }
})();

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await app.stop();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  await app.stop();
  process.exit(0);
});