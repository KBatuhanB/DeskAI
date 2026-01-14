# SECURITY.md

## Security Policy

### Reporting Security Vulnerabilities

If you discover a security vulnerability in this project, please report it responsibly.

**Do NOT:**
- Open a public GitHub issue
- Share the vulnerability publicly before it's fixed

**Do:**
- Email the maintainers directly with details
- Allow reasonable time for a fix before disclosure

### Security Measures

This project implements several security measures:

#### 1. Input Validation & Sanitization

All user inputs are validated and sanitized using Zod schemas:

- **XSS Prevention**: HTML entities are escaped, dangerous tags stripped
- **SQL Injection Protection**: Using parameterized queries via Supabase client
- **Input Length Limits**: All text inputs have maximum length constraints
- **Type Validation**: Strong TypeScript types with runtime validation

Location: `lib/utils/sanitize.ts`

#### 2. Rate Limiting

API endpoints are protected with rate limiting:

- **Standard endpoints**: 100 requests/minute
- **AI endpoints**: 30 requests/minute  
- **Auth endpoints**: 5 requests/minute
- **Write operations**: 20 requests/minute

Location: `lib/middleware/rate-limit.ts`

#### 3. Security Headers

Next.js is configured with security headers:

- `X-Frame-Options: DENY` - Prevents clickjacking
- `X-Content-Type-Options: nosniff` - Prevents MIME sniffing
- `X-XSS-Protection: 1; mode=block` - XSS filter
- `Content-Security-Policy` - Restricts resource loading
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` - Disables unused browser features

Location: `next.config.ts`

#### 4. Environment Variables

Sensitive configuration is managed securely:

- All secrets stored in `.env.local` (gitignored)
- Environment validation at startup
- Service role keys only used server-side
- Public keys have limited permissions

Location: `lib/config/env.ts`

#### 5. RAGAS Evaluation Security

**⚠️ HIGH-COST FEATURE PROTECTION**

RAGAS evaluation is disabled by default in production due to high API costs:

- **Token Usage**: Each evaluation uses ~5 OpenAI API requests
- **Cost Risk**: 40 test cases = 240 requests = ~$0.016 per run
- **Attack Vector**: Unauthorized users can trigger expensive operations

**Configuration:**

```bash
# .env.local
NEXT_PUBLIC_ENABLE_EVALUATION=false  # Disabled in public deployments
```

**Security Measures:**

- Evaluation features disabled by default
- UI shows warning banner when disabled
- Buttons are non-functional without env flag
- Clear messaging about security reasoning

**Best Practices:**

1. **Development**: Set to `true` for testing
2. **Production (Public)**: Keep `false` to prevent abuse
3. **Production (Private)**: Enable with authentication + rate limiting
4. **Monitoring**: Set up OpenAI usage alerts
5. **Budget**: Configure OpenAI API spending limits

Location: `app/dashboard/evaluation/page.tsx`, `.env.example`

#### 6. Error Handling

Production error messages hide internal details:

- Operational errors show user-friendly messages
- System errors show generic message in production
- Full error details logged server-side only
- Sensitive data redacted from logs

Location: `lib/utils/errors.ts`, `lib/utils/logger.ts`

#### 7. Cost Control & API Budget Protection

Implement safeguards against API cost overruns:

1. **Daily Cost Limits**: Track and limit OpenAI spending
2. **Rate Limiting**: Prevent burst API usage
3. **Feature Flags**: Disable expensive features in production
4. **Usage Monitoring**: Log and alert on unusual patterns
5. **Budget Alerts**: Configure OpenAI dashboard alerts

# Required variables (see .env.example):
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
OPENAI_API_KEY=...

# Feature flags (security-sensitive):
NEXT_PUBLIC_ENABLE_EVALUATION=false  # Keep false in production!

Location: `lib/ai/cost-tracker.ts`, `app/dashboard/evaluation/page.tsx`

### Best Practices

#### Environment Variables

```bash
# Never commit these files:
.env
.env.local
.env.*.local
```

#### API Keys

1. **Rotate keys regularly** - Especially if exposed
2. **Use least privilege** - Anon key for client, service role only server-side
3. **Monitor usage** - Set up alerts for unusual API usage

#### Database

1. **Row Level Security (RLS)** - Enable on all tables
2. **Service role key** - Only for server-side admin operations
3. **Parameterized queries** - Never interpolate user input into SQL

### Dependency Security

Run security audits regularly:
 (check `.env.example`)
- [ ] `.env` files not committed
- [ ] Rate limiting enabled
- [ ] Security headers configured
- [ ] Error messages don't leak info
- [ ] Logging doesn't expose secrets
- [ ] Database RLS enabled
- [ ] API keys have minimum permissions
- [ ] HTTPS enforced
- [ ] Dependencies up to date
- [ ] **RAGAS evaluation disabled** (`NEXT_PUBLIC_ENABLE_EVALUATION=false`)
- [ ] OpenAI API usage alerts configured
- [ ] OpenAI spending limits set
- [ ] Cost tracking enabled and monitoredted
- [ ] Rate limiting enabled
- [ ] Security headers configured
- [ ] Error messages don't leak info
- [ ] Logging doesn't expose secrets
- [ ] Database RLS enabled
- [ ] API keys have minimum permissions
- [ ] HTTPS enforced
- [ ] Dependencies up to date

### Contact

For security concerns, contact the maintainers.
