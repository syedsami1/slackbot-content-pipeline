const logger = require('../utils/logger');
const slackService = require('../services/slack.service');
const fileHandler = require('./file.handler');
const keywordService = require('../services/keyword.service');
const llmService = require('../services/llm.service');
const outlineService = require('../services/outline.service');
const reportService = require('../services/report.service');
const emailService = require('../services/email.service');
const dbService = require('../services/db.service');
const { createClient } = require('@supabase/supabase-js');
const config = require('../config/environment');

class EventHandler {
  async handleFileShare(event, say) {
    try {
      logger.info('File share event received');

      await say('📥 Processing your keyword file...');

      const keywords = await fileHandler.handleFileUpload(event);
      
      if (!keywords || keywords.length === 0) {
        await say('❌ No keywords found in the file');
        return;
      }

      await this.processKeywords(keywords, event.channel, event.user, say);
    } catch (error) {
      logger.error('File share handling failed', error);
      await say('❌ Failed to process file. Please try again.');
    }
  }

  async processKeywords(rawKeywords, channel, userId, say) {
    const startTime = Date.now();

    try {
      // Step 1: Clean and validate keywords
      await say('🧹 Cleaning and validating keywords...');
      const processed = await keywordService.processKeywords(rawKeywords);
      
      const validation = keywordService.validateKeywordBatch(processed.cleaned);
      if (!validation.valid) {
        await say(`❌ Validation failed:\n${validation.errors.join('\n')}`);
        return;
      }

      // Step 2: Create batch in database
      const batch = await dbService.createBatch(
        userId,
        channel,
        processed.raw,
        processed.cleaned
      );

      // Step 3: Cluster keywords
      await say(`📊 Clustering ${processed.cleaned.length} keywords...`);
      const clusters = await llmService.clusterKeywords(processed.cleaned);
      logger.info(`Created ${clusters.length} clusters`);

      // Step 4: Process each cluster
      await say(`🔍 Analyzing ${clusters.length} clusters...`);
      
      const results = [];

      for (let i = 0; i < clusters.length; i++) {
        const cluster = clusters[i];
        
        await say(`Processing cluster ${i + 1}/${clusters.length}: ${cluster.name}`);

        // Save cluster to database
        const clusterDb = await dbService.createCluster(
          batch.id,
          cluster.name,
          cluster.keywords
        );

        // Generate outline
        const outlineData = await outlineService.generateOutlineForCluster(cluster);
        const outlineDb = await dbService.createOutline(clusterDb.id, outlineData.outline);

        // Generate post idea
        const postIdea = await llmService.generatePostIdea(
          cluster.keywords,
          outlineData.sources
        );
        const postIdeaDb = await dbService.createPostIdea(
          clusterDb.id,
          postIdea.title,
          postIdea.description
        );

        results.push({
          cluster: clusterDb,
          outline: outlineDb,
          postIdea: postIdeaDb,
          outlineData
        });

        // Send cluster results to Slack
        const blocks = slackService.createClusterBlock(clusterDb, postIdeaDb, outlineDb);
        await slackService.sendMessage(channel, '', blocks);
      }

      // Step 5: Generate report
      await say('📄 Generating PDF report...');
      
      const reportData = {
        batchId: batch.id,
        totalKeywords: processed.cleaned.length,
        rawKeywords: processed.raw,
        cleanedKeywords: processed.cleaned,
        clusters: results.map(r => ({
          name: r.cluster.cluster_name,
          keywords: r.cluster.keywords,
          postIdea: r.postIdea,
          outline: r.outlineData.outline
        }))
      };

      const { filepath, filename } = await reportService.generatePDF(reportData);

      // Upload to Supabase
      const supabaseClient = createClient(config.supabase.url, config.supabase.key);
      const pdfUrl = await reportService.uploadToSupabase(filepath, filename, supabaseClient);

      // Save report to database
      await dbService.createReport(batch.id, pdfUrl, false);
      await dbService.updateBatchStatus(batch.id, 'completed');

      // Step 6: Send completion message
      const processingTime = ((Date.now() - startTime) / 1000).toFixed(2);
      
      const summary = {
        totalKeywords: processed.cleaned.length,
        clustersCount: clusters.length,
        postIdeasCount: clusters.length,
        processingTime: `${processingTime}s`
      };

      const summaryBlocks = slackService.createResultBlocks(summary);
      summaryBlocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*📥 Download Report:*\n<${pdfUrl}|Click here to download PDF>`
        }
      });

      await slackService.sendMessage(channel, '', summaryBlocks);

      // Optional: Send email
      // Uncomment if you want to enable email functionality
      // const userEmail = await this.getUserEmail(userId);
      // if (userEmail) {
      //   await emailService.sendReportEmail(userEmail, pdfUrl, null);
      //   await dbService.updateReport(reportDb.id, true);
      // }

    } catch (error) {
      logger.error('Keyword processing failed', error);
      await say('❌ Processing failed. Please try again or contact support.');
      
      if (batch) {
        await dbService.updateBatchStatus(batch.id, 'failed');
      }
    }
  }

  async getUserEmail(userId) {
    try {
      const result = await slackService.getApp().client.users.info({
        user: userId
      });
      return result.user.profile.email;
    } catch (error) {
      logger.error('Failed to get user email', error);
      return null;
    }
  }
}

module.exports = new EventHandler();