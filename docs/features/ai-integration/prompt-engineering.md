# Prompt Engineering

This page explains how we design prompts to get the best AI responses.

## What is Prompt Engineering?

Prompt engineering is the art of writing instructions for AI models. The better your prompt, the better the AI's response.

## Our Prompt Strategy

### 1. Clear Instructions
Tell AI exactly what to do.

**Bad:**
```
Help the customer.
```

**Good:**
```
You are a customer support agent for Nova Logistics.
Write a helpful response to the customer's question.
Use friendly but professional tone.
Keep response under 150 words.
```

### 2. Provide Context
Give AI all the information it needs.

**Without context:**
```
Customer: "Where is my order?"
AI: "I don't have that information."
```

**With context:**
```
System: Order ORD-12345 is IN_TRANSIT, arriving Dec 20
Customer: "Where is my order?"
AI: "Your order ORD-12345 is in transit and will arrive on December 20."
```

### 3. Set Constraints
Limit what AI can do.

**Constraints we use:**
- Maximum response length
- Tone of voice
- Information to include/exclude
- Format requirements

### 4. Use Examples
Show AI what you want.

**Example in prompt:**
```
Example good response:
"Thank you for contacting us! Your order ORD-12345 is currently
in Ankara and will arrive on December 20. You can track it at..."

Example bad response:
"Your stuff is coming soon."
```

## Prompt Templates

We have different templates for different purposes.

### Sentiment Analysis Prompt

**Purpose:** Determine if customer is happy, neutral, or angry

**Template:**
```
Analyze the sentiment of this customer message.

Message: "{customer_message}"

Return one of: ANGRY, NEUTRAL, SATISFIED, POTENTIAL_CHURN

Consider:
- Tone and word choice
- Presence of complaints
- Urgency indicators
- Overall emotion

Response:
```

**Why it works:**
- Clear options (4 sentiment types)
- Specific things to consider
- Simple output format

### Priority Detection Prompt

**Purpose:** Determine ticket urgency

**Template:**
```
Determine the priority level for this support ticket.

Customer Message: "{customer_message}"

Order Data:
- Status: {order_status}
- Delayed: {is_delayed}
- Days Delayed: {delay_days}

Return one of: low, normal, high, urgent

Priority Rules:
- LOST orders = urgent
- Delayed 7+ days = urgent
- Delayed 3-6 days = high
- Complaints about service = high
- General questions = normal
- Thank you messages = low

Response:
```

**Why it works:**
- Includes order data (RAG)
- Clear priority rules
- Forces AI to follow rules

### Reply Generation Prompt

**Purpose:** Generate helpful customer response

**Template:**
```
You are a helpful customer support agent for Nova Logistics.

═══════════════════════════
📊 VERIFIED ORDER DATA
═══════════════════════════
{system_data_section}

Customer Message:
"{customer_message}"

Write a response that:
1. Acknowledges the customer's concern
2. Uses the verified order data above
3. Provides specific tracking information
4. Offers next steps if needed
5. Maintains friendly but professional tone
6. Stays under 150 words

Response:
```

**Why it works:**
- Clear role definition
- Includes RAG context
- Numbered requirements
- Word limit prevents rambling

## Cost Optimization

### Before Optimization

**Old reply prompt (650 tokens):**
```
You are an advanced AI customer support assistant...
[300 lines of detailed instructions]
...extensive guidelines for every possible scenario...
...detailed examples of good and bad responses...
...comprehensive company policies...
```

**Cost:** ~$0.002 per request

### After Optimization

**New reply prompt (150 tokens):**
```
You are a support agent for Nova Logistics.

ORDER DATA:
{order_info}

Customer: "{message}"

Write a helpful 150-word response using the order data.
```

**Cost:** ~$0.0003 per request

**Savings:** 85% reduction in cost

### What We Removed

1. Redundant instructions
2. Obvious guidelines ("be polite")
3. Multiple examples
4. Generic company info
5. Legal disclaimers

### What We Kept

1. Clear role
2. Order data (RAG)
3. Word limit
4. Core instruction

## Token Management

### Understanding Tokens

Tokens are chunks of text that AI processes.

**Examples:**
- "Hello" = 1 token
- "customer" = 1 token
- "123-456" = 3 tokens (123, -, 456)
- Average English word ≈ 1.3 tokens

### Token Costs

**GPT-4o-mini pricing:**
- Input: $0.15 per 1M tokens
- Output: $0.60 per 1M tokens

**Example calculation:**
```
Prompt: 150 tokens × $0.15/1M = $0.0000225
Response: 100 tokens × $0.60/1M = $0.00006
Total: $0.0000825 per request
```

### Reducing Token Usage

1. **Shorter instructions**
   - Remove filler words
   - Use bullet points
   - Skip obvious things

2. **Limit output length**
   ```typescript
   {
     max_tokens: 150  // Limit AI response length
   }
   ```

3. **Remove examples**
   - GPT-4o-mini is smart enough without them
   - Only add if really needed

4. **Compress data**
   - Send only necessary order fields
   - Use abbreviations in system context

## Dynamic Prompts

We adjust prompts based on situation.

### Basic Ticket (No Order Data)
```
You are a support agent.

Customer: "{message}"

Write a helpful response.
```

### Ticket with Order Data (RAG)
```
You are a support agent.

ORDER: ORD-12345
STATUS: IN_TRANSIT
LOCATION: Ankara

Customer: "{message}"

Write a response using the order data.
```

### Urgent Ticket
```
You are a support agent.

⚠️ HIGH PRIORITY

ORDER: ORD-12345 (LOST)

Customer: "{message}"

Write an apologetic response. Offer compensation.
```

## Response Format Control

### JSON Output

When we need structured data:

```
Analyze this ticket and return JSON:

{
  "sentiment": "ANGRY",
  "priority": "urgent",
  "confidence": 0.95,
  "reasoning": "Customer mentions lost package"
}
```

### Plain Text Output

For customer replies:

```
Write a response to the customer.
Just the response text, no JSON.
```

## Testing Prompts

We test prompts before using them in production.

### Test Cases

1. **Happy customer**
   - Should be friendly and brief
   - Should thank customer

2. **Angry customer**
   - Should be apologetic
   - Should offer solution

3. **Order inquiry**
   - Should use order data
   - Should be specific

4. **Policy question**
   - Should cite policy
   - Should be clear

### Metrics We Track

- **Accuracy** - Does AI follow instructions?
- **Relevance** - Does response answer question?
- **Tone** - Is it appropriately friendly/formal?
- **Length** - Does it stay under word limit?
- **Cost** - How many tokens used?

## Common Pitfalls

### 1. Too Verbose
**Problem:** Long prompts cost more and confuse AI

**Solution:** Keep it simple and direct

### 2. Ambiguous Instructions
**Problem:** AI doesn't know what you want

**Solution:** Be specific about output format

### 3. No Constraints
**Problem:** AI gives 500-word responses

**Solution:** Set max_tokens limit

### 4. Missing Context
**Problem:** AI can't give specific answers

**Solution:** Use RAG to inject data

### 5. No Examples
**Problem:** AI doesn't match your style (when needed)

**Solution:** Add 1-2 examples if format is complex

## Best Practices

1. **Start simple** - Begin with minimal prompt, add only if needed
2. **Test iterations** - Try different versions, measure results
3. **Use data** - Always inject RAG context when available
4. **Set limits** - Control output length and format
5. **Monitor costs** - Track token usage per prompt type
6. **Iterate** - Improve prompts based on real results

## Next Steps

- See [RAG Pipeline](./rag-pipeline.md) for context injection
- Check [AI Integration Overview](./overview.md) for full system
- Explore [Hybrid RAG](../hybrid-rag/overview.md) for advanced context
