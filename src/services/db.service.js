const { createClient } = require('@supabase/supabase-js');
const config = require('../config/environment');
const logger = require('../utils/logger');

class DatabaseService {
  constructor() {
    this.client = createClient(config.supabase.url, config.supabase.key);
  }

  async createBatch(userId, channelId, rawKeywords, cleanedKeywords) {
    try {
      const { data, error } = await this.client
        .from('keyword_batches')
        .insert({
          user_id: userId,
          channel_id: channelId,
          raw_keywords: rawKeywords,
          cleaned_keywords: cleanedKeywords,
          status: 'processing'
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Failed to create batch', error);
      throw error;
    }
  }

  async createCluster(batchId, clusterName, keywords, embedding = null) {
    try {
      const { data, error } = await this.client
        .from('keyword_clusters')
        .insert({
          batch_id: batchId,
          cluster_name: clusterName,
          keywords: keywords,
          embedding: embedding
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Failed to create cluster', error);
      throw error;
    }
  }

  async createOutline(clusterId, content) {
    try {
      const { data, error } = await this.client
        .from('outlines')
        .insert({
          cluster_id: clusterId,
          content: content
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Failed to create outline', error);
      throw error;
    }
  }

  async createPostIdea(clusterId, title, description) {
    try {
      const { data, error } = await this.client
        .from('post_ideas')
        .insert({
          cluster_id: clusterId,
          title: title,
          description: description
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Failed to create post idea', error);
      throw error;
    }
  }

  async createReport(batchId, pdfUrl, emailed = false) {
    try {
      const { data, error } = await this.client
        .from('reports')
        .insert({
          batch_id: batchId,
          pdf_url: pdfUrl,
          emailed: emailed
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Failed to create report', error);
      throw error;
    }
  }

  async updateBatchStatus(batchId, status) {
    try {
      const { error } = await this.client
        .from('keyword_batches')
        .update({ status })
        .eq('id', batchId);

      if (error) throw error;
    } catch (error) {
      logger.error('Failed to update batch status', error);
      throw error;
    }
  }

  async getBatchWithClusters(batchId) {
    try {
      const { data: batch, error: batchError } = await this.client
        .from('keyword_batches')
        .select('*')
        .eq('id', batchId)
        .single();

      if (batchError) throw batchError;

      const { data: clusters, error: clustersError } = await this.client
        .from('keyword_clusters')
        .select(`
          *,
          outlines (*),
          post_ideas (*)
        `)
        .eq('batch_id', batchId);

      if (clustersError) throw clustersError;

      return { ...batch, clusters };
    } catch (error) {
      logger.error('Failed to get batch with clusters', error);
      throw error;
    }
  }

  async getUserHistory(userId, limit = 10) {
    try {
      const { data, error } = await this.client
        .from('keyword_batches')
        .select('id, created_at, status, cleaned_keywords')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data;
    } catch (error) {
      logger.error('Failed to get user history', error);
      throw error;
    }
  }
}

module.exports = new DatabaseService();