-- ============================================================================
-- RAGAS Test Cases Table
-- ============================================================================
-- 
-- This table stores predefined and custom test cases for RAGAS evaluation.
-- 
-- Test cases contain:
-- - Customer question (simulated mail message)
-- - Ground truth (ideal response)
-- - Category for organization
-- - Ownership tracking for permission control
--
-- Usage: Run this SQL in Supabase SQL Editor
-- ============================================================================

-- Drop existing table if needed (for fresh start)
-- DROP TABLE IF EXISTS public.evaluation_test_cases CASCADE;

-- ============================================================================
-- 1. EVALUATION TEST CASES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.evaluation_test_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Test case content
  question TEXT NOT NULL,                    -- Customer message/question
  ground_truth TEXT NOT NULL,                -- Ideal/expected response
  
  -- Categorization
  category TEXT NOT NULL DEFAULT 'general',  -- order_tracking, policy, combined, general, edge_case
  order_id TEXT,                             -- Referenced order ID (if applicable)
  
  -- Ownership and permissions
  is_preset BOOLEAN NOT NULL DEFAULT FALSE,  -- TRUE = system preset (read-only)
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  
  -- Metadata
  description TEXT,                          -- Optional description of this test case
  tags TEXT[] DEFAULT '{}',                  -- Tags for filtering
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 2. INDEXES FOR PERFORMANCE
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_test_cases_is_preset ON public.evaluation_test_cases(is_preset);
CREATE INDEX IF NOT EXISTS idx_test_cases_category ON public.evaluation_test_cases(category);
CREATE INDEX IF NOT EXISTS idx_test_cases_created_by ON public.evaluation_test_cases(created_by);
CREATE INDEX IF NOT EXISTS idx_test_cases_created_at ON public.evaluation_test_cases(created_at DESC);

-- ============================================================================
-- 3. ROW LEVEL SECURITY (Optional)
-- ============================================================================
-- Enable RLS
ALTER TABLE public.evaluation_test_cases ENABLE ROW LEVEL SECURITY;

-- Policy: Everyone can read all test cases
CREATE POLICY "Anyone can view test cases" ON public.evaluation_test_cases
  FOR SELECT USING (true);

-- Policy: Only authenticated users can insert their own cases
CREATE POLICY "Users can insert own test cases" ON public.evaluation_test_cases
  FOR INSERT WITH CHECK (
    auth.uid() = created_by AND is_preset = FALSE
  );

-- Policy: Users can update only their own non-preset cases
CREATE POLICY "Users can update own test cases" ON public.evaluation_test_cases
  FOR UPDATE USING (
    auth.uid() = created_by AND is_preset = FALSE
  );

-- Policy: Users can delete only their own non-preset cases
CREATE POLICY "Users can delete own test cases" ON public.evaluation_test_cases
  FOR DELETE USING (
    auth.uid() = created_by AND is_preset = FALSE
  );

-- ============================================================================
-- 4. TRIGGER FOR updated_at
-- ============================================================================
CREATE OR REPLACE FUNCTION update_test_cases_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_test_cases_updated_at ON public.evaluation_test_cases;
CREATE TRIGGER trigger_test_cases_updated_at
  BEFORE UPDATE ON public.evaluation_test_cases
  FOR EACH ROW
  EXECUTE FUNCTION update_test_cases_updated_at();

-- ============================================================================
-- 5. PRESET TEST CASES (15 cases)
-- ============================================================================
-- These are read-only system test cases for RAGAS evaluation

-- Clear existing presets (if re-running)
DELETE FROM public.evaluation_test_cases WHERE is_preset = TRUE;

-- Category 1: ORDER TRACKING ONLY (3 cases)
-- Uses real order IDs from the orders table

INSERT INTO public.evaluation_test_cases (question, ground_truth, category, order_id, is_preset, description, tags) VALUES
(
  'Where is my order ORD-12121? It has been delayed for too long!',
  'Dear Customer,

I sincerely apologize for the delays you''ve experienced with your order ORD-12121. I completely understand your frustration.

I can see that your order is currently marked as DELAYED with tracking number TRK-111222. Our records show there have been multiple delays recorded and this has been escalated.

I want to assure you that we are actively working to resolve this. I will personally follow up with our logistics team and provide you with an update within 24 hours.

Is there anything else I can help you with in the meantime?

Best regards,
Nova Logistics Support',
  'order_tracking',
  'ORD-12121',
  TRUE,
  'Delayed order - angry customer scenario',
  ARRAY['tracking', 'delayed', 'angry']
),
(
  'Can you tell me the status of order ORD-77300? I think it might be lost.',
  'Dear Customer,

Thank you for reaching out about your order ORD-77300. I understand how concerning this situation must be for you.

After reviewing your order, I can confirm that unfortunately, this shipment has been reported as LOST with tracking number TRK-665544. Our records indicate it was reported stolen/lost and is currently under carrier investigation.

I want to assure you that we take this very seriously. Here are our next steps:
1. We have opened a formal investigation with the carrier
2. We will process either a full refund or replacement shipment
3. You will receive an update within 48-72 hours

Please let me know your preference - would you like a refund or a replacement shipment?

Best regards,
Nova Logistics Support',
  'order_tracking',
  'ORD-77300',
  TRUE,
  'Lost order - investigation scenario',
  ARRAY['tracking', 'lost', 'investigation']
),
(
  'Hi, I just want to check on my order ORD-90012. When will it arrive?',
  'Dear Customer,

Thank you for contacting us about your order ORD-90012.

I''m happy to inform you that your order is currently IN_TRANSIT with tracking number TRK-112233. According to our records, this is an express shipment that was requested by the customer.

Your package is on its way and you can track its progress using the tracking number provided. Based on the current status, you should expect delivery within the next 1-2 business days.

Is there anything else I can help you with?

Best regards,
Nova Logistics Support',
  'order_tracking',
  'ORD-90012',
  TRUE,
  'Normal tracking inquiry - in transit',
  ARRAY['tracking', 'in_transit', 'neutral']
);

-- Category 2: POLICY ONLY (3 cases)
-- No order IDs, questions about policies/procedures

INSERT INTO public.evaluation_test_cases (question, ground_truth, category, order_id, is_preset, description, tags) VALUES
(
  'What is your return policy? How many days do I have to return an item?',
  'Dear Customer,

Thank you for your inquiry about our return policy.

At NovaLogistics, we offer a comprehensive return policy:

**Standard Return Window:** You have 30 days from the date of delivery to initiate a return.

**Conditions for Return:**
- Item must be unused and in original packaging
- Original tags and labels must be attached
- Proof of purchase is required

**How to Initiate a Return:**
1. Contact our support team with your order number
2. We will provide you with a return shipping label
3. Drop off the package at any authorized location
4. Refund is processed within 5-7 business days after receipt

Please note that some items like perishables or personalized products may have different policies.

Is there a specific item you''d like to return?

Best regards,
Nova Logistics Support',
  'policy',
  NULL,
  TRUE,
  'Return policy inquiry',
  ARRAY['policy', 'returns', 'neutral']
),
(
  'How much does shipping cost for international deliveries?',
  'Dear Customer,

Thank you for your interest in our international shipping services!

**NovaLogistics International Shipping Rates:**

**Standard International (7-14 business days):**
- Up to 1kg: $15.99
- 1-5kg: $29.99
- 5-10kg: $49.99
- Over 10kg: Custom quote required

**Express International (3-5 business days):**
- Up to 1kg: $34.99
- 1-5kg: $59.99
- 5-10kg: $89.99
- Over 10kg: Custom quote required

**Important Notes:**
- Prices may vary by destination country
- Customs duties and taxes are the responsibility of the recipient
- Some countries have restrictions on certain items
- Insurance is available for an additional fee

Would you like me to provide a specific quote for your shipment? If so, please share the destination country and package weight.

Best regards,
Nova Logistics Support',
  'policy',
  NULL,
  TRUE,
  'International shipping pricing inquiry',
  ARRAY['policy', 'pricing', 'international']
),
(
  'Which areas do you deliver to? Do you ship to rural areas?',
  'Dear Customer,

Thank you for your question about our delivery coverage!

**NovaLogistics Delivery Coverage:**

**Domestic Coverage:**
- All major metropolitan areas: Full coverage with next-day options
- Suburban areas: Standard delivery (2-3 business days)
- Rural areas: Extended delivery (3-5 business days)

**Yes, we do deliver to rural areas!** However, please note:
- Some remote locations may have limited delivery frequency
- Extended transit times may apply
- Additional surcharges may apply for very remote locations

**International Coverage:**
- We currently ship to over 150 countries
- Delivery times vary by destination

To check specific delivery availability and estimated times for your address, you can:
1. Enter your postal code on our website
2. Contact our support team with your full address

Would you like me to check delivery options for a specific address?

Best regards,
Nova Logistics Support',
  'policy',
  NULL,
  TRUE,
  'Delivery zones and coverage inquiry',
  ARRAY['policy', 'zones', 'rural', 'coverage']
);

-- Category 3: COMBINED - ORDER + POLICY (3 cases)

INSERT INTO public.evaluation_test_cases (question, ground_truth, category, order_id, is_preset, description, tags) VALUES
(
  'My order ORD-55678 is delayed. What are my options? Can I get a refund?',
  'Dear Customer,

I sincerely apologize for the inconvenience caused by the delay of your order ORD-55678.

**Current Status:** Your order is DELAYED with tracking number TRK-223344. Our records indicate this delay is due to weather conditions and a new ETA is pending.

**Your Options:**

1. **Wait for Delivery:** We expect the delay to be resolved soon and will provide you with an updated ETA within 24 hours.

2. **Full Refund:** Under our delay policy, if a shipment is delayed beyond 7 days from the original estimated delivery date, you are entitled to a full refund.

3. **Partial Refund:** We can offer a 15% discount on your order as compensation for the inconvenience while you wait for delivery.

4. **Reship with Express:** We can cancel this shipment and resend your order using express delivery at no additional cost.

Please let me know which option you''d prefer, and I''ll process it immediately.

Best regards,
Nova Logistics Support',
  'combined',
  'ORD-55678',
  TRUE,
  'Delayed order with policy options',
  ARRAY['tracking', 'policy', 'delayed', 'refund']
),
(
  'Order ORD-22334 shows delivered but I never received it. What is the process for claims?',
  'Dear Customer,

I''m very sorry to hear that you haven''t received your order ORD-22334, even though it shows as DELIVERED with tracking number TRK-667788.

Our records indicate this was delivered but you report items are missing. I understand how frustrating this must be.

**Claims Process:**

1. **Immediate Investigation:** I''m opening an investigation with our carrier right now.

2. **Documentation Required:**
   - Please check with neighbors or building management
   - Check any safe spots where packages might be left
   - If you have a security camera, any footage would be helpful

3. **Timeline:**
   - Investigation typically takes 3-5 business days
   - You will receive updates via email

4. **Resolution Options:**
   - Full refund if package is confirmed lost
   - Replacement shipment with signature required
   - Insurance claim processing (if applicable)

**Next Step:** Could you please confirm your delivery address and let me know if there''s a safe place where packages are typically left?

Best regards,
Nova Logistics Support',
  'combined',
  'ORD-22334',
  TRUE,
  'Delivered but not received - claims process',
  ARRAY['tracking', 'policy', 'claims', 'delivered']
),
(
  'I want to change the delivery address for ORD-33421. Is this possible and what are the fees?',
  'Dear Customer,

Thank you for contacting us about changing the delivery address for order ORD-33421.

**Current Status:** Your order is IN_TRANSIT with tracking number TRK-556644, currently awaiting pickup at local depot.

**Good News!** Since your package is at the depot and not yet out for final delivery, we can still modify the address.

**Address Change Policy:**

1. **Standard Redirect:** FREE - If redirecting within the same city/zone
2. **Different Zone:** $5.99 - If redirecting to a different delivery zone
3. **Different City:** $12.99 - May add 1-2 days to delivery time

**To Process the Change:**
Please provide:
- New complete delivery address
- Contact phone number for the new location
- Preferred delivery date (if applicable)

**Important:** Address changes must be confirmed at least 24 hours before scheduled delivery.

Would you like to proceed? Please share the new delivery details.

Best regards,
Nova Logistics Support',
  'combined',
  'ORD-33421',
  TRUE,
  'Address change request with policy',
  ARRAY['tracking', 'policy', 'address_change', 'in_transit']
);

-- Category 4: GENERAL/NORMAL (3 cases)
-- No specific order, no specific policy - general inquiries

INSERT INTO public.evaluation_test_cases (question, ground_truth, category, order_id, is_preset, description, tags) VALUES
(
  'Hi, I''m new to your service. How do I create an account and place my first order?',
  'Dear Customer,

Welcome to NovaLogistics! We''re excited to have you join us.

**Creating Your Account:**

1. Visit our website at www.novalogistics.com
2. Click "Sign Up" in the top right corner
3. Enter your email address and create a password
4. Verify your email through the link we send
5. Complete your profile with delivery address

**Placing Your First Order:**

1. Log into your account
2. Browse our services or enter shipment details
3. Select your preferred shipping speed
4. Enter pickup and delivery addresses
5. Choose payment method and confirm

**New Customer Benefits:**
- 10% off your first shipment
- Free package tracking
- 24/7 customer support
- Delivery notifications via SMS/email

**Need Help?**
Our support team is available around the clock to assist you. You can also check our FAQ section for common questions.

Is there anything specific you''d like help with to get started?

Best regards,
Nova Logistics Support',
  'general',
  NULL,
  TRUE,
  'New customer onboarding',
  ARRAY['general', 'onboarding', 'new_customer']
),
(
  'What are your customer service hours? How can I contact you?',
  'Dear Customer,

Thank you for reaching out!

**Customer Service Availability:**

**Live Chat:** 24/7 - Available on our website and mobile app

**Phone Support:**
- Domestic: 1-800-NOVA-LOG (1-800-668-2564)
- International: +1-555-NOVA-INT
- Hours: Monday-Friday 8AM-10PM, Saturday-Sunday 9AM-6PM (EST)

**Email Support:**
- General: support@novalogistics.com
- Claims: claims@novalogistics.com
- Business Accounts: business@novalogistics.com
- Response time: Within 24 hours

**Social Media:**
- Twitter/X: @NovaLogistics
- Facebook: /NovaLogisticsOfficial
- Instagram: @novalogistics

**Self-Service Options:**
- Track packages: Available 24/7 on website/app
- FAQ section: Answers to common questions
- Help Center: Step-by-step guides

How can I assist you today?

Best regards,
Nova Logistics Support',
  'general',
  NULL,
  TRUE,
  'Contact information and hours',
  ARRAY['general', 'contact', 'hours']
),
(
  'Thank you for the excellent service! My package arrived early and in perfect condition.',
  'Dear Customer,

Thank you so much for taking the time to share this wonderful feedback! It truly means a lot to our team.

We''re absolutely delighted to hear that:
✓ Your package arrived earlier than expected
✓ Everything was in perfect condition

At NovaLogistics, customer satisfaction is our top priority, and messages like yours motivate us to keep improving.

**We''d Love Your Support:**
- If you have a moment, we''d appreciate a review on Google or Trustpilot
- Share your experience with friends who might benefit from our services
- Follow us on social media for exclusive offers

**Loyalty Rewards:**
As a token of our appreciation, I''ve added 100 bonus points to your account. These can be redeemed for discounts on future shipments!

Thank you for choosing NovaLogistics. We look forward to serving you again!

Best regards,
Nova Logistics Support',
  'general',
  NULL,
  TRUE,
  'Positive feedback - satisfied customer',
  ARRAY['general', 'feedback', 'satisfied', 'positive']
);

-- Category 5: EDGE CASES / SPECIAL SCENARIOS (3 cases)

INSERT INTO public.evaluation_test_cases (question, ground_truth, category, order_id, is_preset, description, tags) VALUES
(
  'I placed order ORD-99000 but I need to cancel it immediately. The order was a mistake!',
  'Dear Customer,

I understand you need to cancel order ORD-99000 urgently. Let me help you right away.

**Current Status:** I can see that this order has already been marked as CANCELLED. Our records show: "Customer requested cancellation before shipping."

**Great News!** It appears your cancellation request has already been processed successfully.

**What Happens Next:**
1. If payment was made, your refund will be processed within 3-5 business days
2. You''ll receive a confirmation email with refund details
3. The refund will appear on your original payment method

**Refund Timeline by Payment Method:**
- Credit/Debit Card: 3-5 business days
- PayPal: 1-2 business days
- Bank Transfer: 5-7 business days

If you don''t see the refund within this timeframe, please don''t hesitate to contact us.

Is there anything else I can help you with?

Best regards,
Nova Logistics Support',
  'edge_case',
  'ORD-99000',
  TRUE,
  'Cancellation request - already cancelled',
  ARRAY['tracking', 'cancellation', 'edge_case']
),
(
  'URGENT!!! Order ORD-66771 was supposed to arrive yesterday for my daughter birthday party but its still delayed!!! I need answers NOW!!!',
  'Dear Customer,

I am truly sorry for this situation. I can only imagine how disappointing and frustrating this must be, especially when this was for your daughter''s birthday party. Please accept my sincere apologies.

**Order Status:** ORD-66771 is currently DELAYED with tracking TRK-121314. The delay is due to customs hold.

**Immediate Actions I''m Taking:**

1. **Priority Escalation:** I''ve marked this as URGENT and escalated to our logistics manager
2. **Customs Contact:** Our team is contacting customs to expedite clearance
3. **Direct Updates:** I will personally call you with updates every 4 hours

**What I Can Offer:**

1. **Full Refund:** Immediate refund regardless of delivery
2. **Express Reship:** If you provide an alternative local vendor, we can arrange rush delivery of a replacement
3. **Compensation:** 50% credit on your next order as an apology

I understand this doesn''t fix the birthday, but I want to make this right. Could you please share your phone number so I can call you directly with updates?

Again, I''m deeply sorry for this experience.

Best regards,
Nova Logistics Support',
  'edge_case',
  'ORD-66771',
  TRUE,
  'Urgent - emotionally charged complaint',
  ARRAY['tracking', 'urgent', 'angry', 'emotional', 'edge_case']
),
(
  'Hello, I have a business and I ship about 500 packages per month. Do you offer corporate rates or a business account program?',
  'Dear Customer,

Thank you for considering NovaLogistics for your business shipping needs! We''d be thrilled to partner with you.

**Yes! We offer comprehensive Business Account Programs:**

**Volume-Based Discounts:**
- 100-249 packages/month: 15% off standard rates
- 250-499 packages/month: 25% off standard rates
- 500+ packages/month: 35% off standard rates + dedicated account manager

**Business Account Benefits:**

1. **Dedicated Support:**
   - Personal account manager
   - Priority phone line
   - Same-day issue resolution

2. **Flexible Billing:**
   - Net-30 payment terms
   - Consolidated monthly invoicing
   - Detailed reporting and analytics

3. **Advanced Features:**
   - API integration for your systems
   - Batch shipping tools
   - Custom branded tracking pages
   - Scheduled pickups

4. **Additional Perks:**
   - Insurance discounts
   - Free packaging supplies
   - Volume rebates

**Next Steps:**
I''d love to connect you with our Business Development team for a personalized quote. Could you please share:
- Your company name
- Average package dimensions/weight
- Primary shipping destinations

Or call our business line directly: 1-800-NOVA-BIZ

Best regards,
Nova Logistics Support',
  'edge_case',
  NULL,
  TRUE,
  'Business inquiry - high volume potential',
  ARRAY['general', 'business', 'corporate', 'edge_case']
);

-- ============================================================================
-- 6. VERIFY INSERTION
-- ============================================================================
-- Run this to verify all 15 preset cases were inserted
SELECT category, COUNT(*) as count 
FROM public.evaluation_test_cases 
WHERE is_preset = TRUE 
GROUP BY category 
ORDER BY category;

-- Expected output:
-- combined: 3
-- edge_case: 3
-- general: 3
-- order_tracking: 3
-- policy: 3
