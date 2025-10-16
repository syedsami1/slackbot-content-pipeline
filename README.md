# Slackbot Content Pipeline

Automated keyword processing bot for content teams. Processes keywords, generates outlines, creates post ideas, and delivers PDF reports via Slack.

## Features

- Process CSV files or text input
- Automatic keyword clustering
- Web content research
- AI-generated outlines
- Post idea generation
- Downloadable PDF reports
- Processing history tracking

## Prerequisites

- Node.js 18+
- Slack workspace (admin access)
- Free accounts: Supabase, Upstash, Groq

## Quick Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Services

**Slack App** (api.slack.com/apps):
- Create app with Socket Mode
- Add scopes: `chat:write`, `files:read`, `commands`, `users:read`
- Install to workspace
- Copy: Bot Token, Signing Secret, App Token

**Supabase** (supabase.com):
- Create project
- Run `migrations/init.sql` in SQL Editor
- Create storage bucket: "reports" (public)
- Copy: Project URL, Anon Key

**Upstash Redis** (upstash.com):
- Create database
- Copy: REST URL, Token

**Groq API** (console.groq.com):
- Sign up
- Create API key

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:
```env
SLACK_BOT_TOKEN=xoxb-your-token
SLACK_SIGNING_SECRET=your-secret
SLACK_APP_TOKEN=xapp-your-token
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-key
UPSTASH_REDIS_URL=https://your-redis.upstash.io
UPSTASH_REDIS_TOKEN=your-token
GROQ_API_KEY=gsk_your-key
SEARCH_PROVIDER=duckduckgo
```

### 4. Run

```bash
node src/index.js
```

Expected output:
```
[INFO] Search service initialized with provider: duckduckgo
[INFO] ⚡️ Slackbot Content Pipeline is running!
[INFO] 🌐 Express server running on port 3000
```

## Usage

### Commands

**Process keywords:**
```
/process seo tips, content marketing, blogging
```

**View history:**
```
/history
```

**Get help:**
```
/help
```

### CSV Upload

Upload a CSV file with keywords:
```csv
keyword
seo optimization
content strategy
email marketing
```

## Architecture

```
Slack → Handlers → Services → Database/Storage
                  ↓
            DuckDuckGo Search
            Groq AI (LLM)
            Redis Cache
```

### Components

**Handlers:**
- Command handler (slash commands)
- Event handler (file uploads, messages)
- File handler (CSV parsing)

**Services:**
- Keyword service (processing, clustering)
- Search service (DuckDuckGo, fallback)
- LLM service (Groq AI integration)
- Outline service (content structure)
- Report service (PDF generation)
- Database service (Supabase)
- Cache service (Redis)

## Project Structure

```
slackbot-content-pipeline/
├── src/
│   ├── index.js              # Entry point
│   ├── config/
│   │   └── environment.js    # Configuration
│   ├── services/             # Business logic
│   ├── handlers/             # Slack interactions
│   └── utils/                # Helpers
├── migrations/
│   └── init.sql              # Database schema
├── Dockerfile                # Container config
├── package.json              # Dependencies
└── .env                      # Environment variables
```

## API Services

| Service | Limit | Required | Purpose |
|---------|-------|----------|---------|
| Groq | 14,400/day | Yes | AI generation |
| DuckDuckGo | Unlimited* | Yes | Web search |
| Supabase | 500MB DB | Yes | Database |
| Upstash | 10K/day | Yes | Caching |
| Serper | 2,500/month | No | Better search |

*Rate-limited to 1 req/sec

## Deployment

### Docker

```bash
docker build -t slackbot .
docker run -p 3000:3000 --env-file .env slackbot
```

### Render.com

1. Push to GitHub
2. New Web Service
3. Environment: Docker
4. Add environment variables
5. Deploy

Health check: `/health`

## Configuration

### Search Provider

**DuckDuckGo (default):**
```env
SEARCH_PROVIDER=duckduckgo
```
No API key needed.

**Serper (optional, better results):**
```env
SEARCH_PROVIDER=serper
SERPER_API_KEY=your-key
```
2,500 free searches/month at serper.dev

**SerpApi (optional, alternative):**
```env
SEARCH_PROVIDER=serpapi
SERPAPI_KEY=your-key
```
100 free searches/month at serpapi.com

### Optional Services

All core features work without these:
- SendGrid (email delivery)
- Serper/SerpApi (better search)

## Troubleshooting

**Bot doesn't respond:**
- Check Socket Mode enabled
- Verify bot in channel
- Review logs

**Search fails:**
- Wait 1 minute
- Check cache working
- Try alternative provider

**PDF fails:**
- Verify /tmp writable
- Check Chromium installed
- Review storage permissions

**Database errors:**
- Confirm migrations ran
- Check connection
- Verify credentials

## Development

```bash
npm install
npm run dev
```

Logs: `logs.txt` or console output

## Testing

```bash
# Health check
curl http://localhost:3000/health

# In Slack
/help
/process test, keywords, here
/history
```

## Limits

- Max 1000 keywords per batch
- PDF generation: ~500KB per report
- Processing time: 30-60s for 10 keywords
- Cache duration: 24 hours

## Performance

- Memory: 200-400 MB
- Cache hit rate: 40-60%
- Concurrent users: 1 (can be extended)

## Security

- Environment variables for secrets
- Input validation
- Rate limiting
- Slack signature verification

## Maintenance

Monitor:
- Groq usage (console.groq.com)
- Redis commands (console.upstash.com)
- Database size (supabase.com)
- Render logs

Cleanup:
- Delete old PDFs after 30 days
- Cache auto-expires (24h)

## Documentation

- Technical details: `DOCUMENTATION.md`
- Setup commands: Provided in artifacts
- API docs: See service files
