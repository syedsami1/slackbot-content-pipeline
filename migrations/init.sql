-- Enable pgvector extension for semantic search
CREATE EXTENSION IF NOT EXISTS vector;

-- Keyword batches table
CREATE TABLE keyword_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    raw_keywords TEXT[] NOT NULL,
    cleaned_keywords TEXT[] NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    status TEXT DEFAULT 'processing'
);

-- Keyword clusters table
CREATE TABLE keyword_clusters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID REFERENCES keyword_batches(id) ON DELETE CASCADE,
    cluster_name TEXT NOT NULL,
    keywords TEXT[] NOT NULL,
    embedding vector(1536),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Outlines table
CREATE TABLE outlines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cluster_id UUID REFERENCES keyword_clusters(id) ON DELETE CASCADE,
    content JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Post ideas table
CREATE TABLE post_ideas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cluster_id UUID REFERENCES keyword_clusters(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Reports table
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    batch_id UUID REFERENCES keyword_batches(id) ON DELETE CASCADE,
    pdf_url TEXT,
    emailed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_batches_user ON keyword_batches(user_id);
CREATE INDEX idx_batches_created ON keyword_batches(created_at DESC);
CREATE INDEX idx_clusters_batch ON keyword_clusters(batch_id);
CREATE INDEX idx_outlines_cluster ON outlines(cluster_id);
CREATE INDEX idx_ideas_cluster ON post_ideas(cluster_id);