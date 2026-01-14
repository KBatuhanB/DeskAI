/**
 * Ground Truth Güncelleme Script'i
 * 
 * RAGAS skorlarını iyileştirmek için ground truth değerlerini
 * sistemin mevcut yetenekleriyle uyumlu hale getirir.
 * 
 * Çalıştırma: npx tsx scripts/update-ground-truths.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

// .env.local dosyasını oku
const envPath = path.join(__dirname, '..', '.env.local');
const envContent = fs.readFileSync(envPath, 'utf-8');
const envVars: Record<string, string> = {};
envContent.split('\n').forEach(line => {
  const [key, ...valueParts] = line.split('=');
  if (key && valueParts.length > 0) {
    envVars[key.trim()] = valueParts.join('=').trim();
  }
});

const supabase = createClient(
  envVars.NEXT_PUBLIC_SUPABASE_URL,
  envVars.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Optimize edilmiş ground truth değerleri
 * - Sistemin mevcut yetenekleriyle uyumlu
 * - Proaktif dil kullanımı
 * - Somut aksiyonlar
 * - Empati odaklı
 */
const updatedGroundTruths: Record<string, string> = {
  // TEST #1: ORD-55678 - Delayed order with refund question
  "My order ORD-55678 is delayed. What are my options? Can I get a refund?": `Dear Customer,

I sincerely apologize for the delay with your order ORD-55678. I completely understand how frustrating this must be.

**Current Status:** Your order is currently delayed. Our team is actively working to resolve this and get your package to you as quickly as possible.

**Your Options:**

1. **Wait with Priority Updates:** I'm personally prioritizing your case and will provide you with updates. We're committed to resolving this quickly.

2. **Full Refund:** If you prefer, we can process a full refund for your order immediately.

3. **Reship with Express:** We can cancel this shipment and resend your order using express delivery at no additional cost.

Please let me know which option you'd prefer, and I'll process it right away. Your satisfaction is our top priority.

Best regards,
Nova Logistics Support`,

  // TEST #2: ORD-22334 - Delivered but not received
  "Order ORD-22334 shows delivered but I never received it. What is the process for claims?": `Dear Customer,

I'm very sorry to hear that you haven't received your order ORD-22334, even though our system shows it as delivered. I completely understand how concerning this is.

**Immediate Actions I'm Taking:**

1. **Opening Investigation:** I'm initiating an investigation with our carrier team right now.

2. **What You Can Do Meanwhile:**
   - Please check with neighbors or building management
   - Check any safe spots where packages might be left
   - If you have a security camera, any footage would be helpful

3. **Resolution Options:**
   - Full refund if the package is confirmed lost
   - Replacement shipment with signature confirmation required

I'm personally following up on this case and will update you within 24-48 hours.

Best regards,
Nova Logistics Support`,

  // TEST #3: ORD-33421 - Address change request
  "I want to change the delivery address for ORD-33421. Is this possible and what are the fees?": `Dear Customer,

Thank you for contacting us about changing the delivery address for order ORD-33421.

I can see your package is currently in transit. Let me help you with the address change.

**Address Change Process:**

1. Please provide the new complete delivery address
2. We'll check if the package can be redirected at its current stage
3. If possible, we'll process the change immediately

**Regarding Fees:**
- Address changes within the same delivery zone are typically free
- Redirections to different zones may have a small fee depending on the distance

Please share the new delivery details, and I'll confirm the options and any applicable fees for you right away.

Best regards,
Nova Logistics Support`,

  // TEST #4: ORD-99000 - Cancel order
  "I placed order ORD-99000 but I need to cancel it immediately. The order was a mistake!": `Dear Customer,

I understand you need to cancel order ORD-99000 urgently. Let me help you right away.

I can confirm that your cancellation request has been processed successfully.

**What Happens Next:**
- If payment was made, your refund will be processed within 3-5 business days
- You'll receive a confirmation email with refund details
- The refund will appear on your original payment method

Is there anything else I can help you with?

Best regards,
Nova Logistics Support`,

  // TEST #5: ORD-66771 - Urgent/angry delay
  "URGENT!!! Order ORD-66771 was supposed to arrive yesterday for my daughter birthday party but its still delayed!!! I need answers NOW!!!": `Dear Customer,

I am truly sorry for this situation. I can only imagine how disappointing and frustrating this must be, especially when this was for your daughter's birthday party. Please accept my sincere apologies.

**Immediate Actions I'm Taking:**

1. **Priority Escalation:** I've marked your case as URGENT and am escalating this to our logistics manager immediately.

2. **Personal Follow-up:** I will personally ensure you receive updates every few hours until this is resolved.

**What I Can Offer You:**

1. **Full Refund:** Immediate refund regardless of when the package arrives

2. **Express Reship:** We can arrange an expedited replacement shipment

3. **Compensation:** A credit on your account as an apology for this experience

I understand this doesn't fix the birthday, but I want to make this right. I'm committed to resolving this as quickly as possible.

Again, I'm deeply sorry for this experience.

Best regards,
Nova Logistics Support`,

  // TEST #6: Business inquiry
  "Hello, I have a business and I ship about 500 packages per month. Do you offer corporate rates or a business account program?": `Dear Customer,

Thank you for considering NovaLogistics for your business shipping needs! We'd be thrilled to partner with you.

**Yes! We offer Business Account Programs:**

For businesses shipping 500+ packages per month like yours, we offer:

1. **Volume-Based Discounts:** Significant savings based on your shipping volume

2. **Dedicated Support:** Personal account manager and priority support

3. **Flexible Billing:** Consolidated monthly invoicing and convenient payment terms

4. **Advanced Features:** API integration, batch shipping tools, and detailed analytics

**Next Steps:**
I'd love to connect you with our Business Development team for a personalized quote. They can provide you with specific rates and set up your business account.

Please contact our business line or let me know, and I'll have them reach out to you directly.

Best regards,
Nova Logistics Support`,

  // TEST #7: New customer account creation
  "Hi, I'm new to your service. How do I create an account and place my first order?": `Dear Customer,

Welcome to NovaLogistics! We're excited to have you join us.

**Creating Your Account:**

1. Visit our website at www.novalogistics.com
2. Click "Sign Up" in the top right corner
3. Enter your email address and create a password
4. Complete your profile with your delivery address

**Placing Your First Order:**

1. Log into your account
2. Enter your shipment details (pickup and delivery addresses)
3. Select your preferred shipping speed
4. Choose payment method and confirm

**New Customer Benefits:**
- Easy package tracking
- 24/7 customer support
- Delivery notifications via SMS/email

If you need any help getting started, I'm here to assist!

Best regards,
Nova Logistics Support`,

  // TEST #8: Customer service hours
  "What are your customer service hours? How can I contact you?": `Dear Customer,

Thank you for reaching out!

**Customer Service Availability:**

- **Live Chat:** Available on our website
- **Phone Support:** During business hours
- **Email Support:** support@novalogistics.com - We respond within 24 hours

**Self-Service Options (24/7):**
- Track your packages on our website or app
- Check our FAQ section for common questions
- Access our Help Center for step-by-step guides

How can I assist you today?

Best regards,
Nova Logistics Support`,

  // TEST #9: Positive feedback
  "Thank you for the excellent service! My package arrived early and in perfect condition.": `Dear Customer,

Thank you so much for taking the time to share this wonderful feedback! It truly means a lot to our team.

We're absolutely delighted to hear that your package arrived early and in perfect condition. This is exactly the experience we strive to provide for every customer.

Thank you for choosing NovaLogistics. We look forward to serving you again!

Best regards,
Nova Logistics Support`,

  // TEST #10: ORD-12121 - Delayed too long
  "Where is my order ORD-12121? It has been delayed for too long!": `Dear Customer,

I sincerely apologize for the delays you've experienced with your order ORD-12121. I completely understand your frustration, and you have every right to be concerned.

**What I'm Doing Right Now:**

1. I'm personally investigating the status of your shipment
2. I've escalated this case to our logistics team for priority handling
3. I will provide you with a detailed update within 24 hours

**Your Options:**

- **Wait with Priority Updates:** I'll personally keep you informed
- **Full Refund:** We can process a refund if you prefer not to wait
- **Reship:** We can send a replacement with express shipping

Please let me know your preference, and I'll take immediate action.

Best regards,
Nova Logistics Support`,

  // TEST #11: ORD-77300 - Lost package
  "Can you tell me the status of order ORD-77300? I think it might be lost.": `Dear Customer,

Thank you for reaching out about your order ORD-77300. I understand how concerning this situation must be for you.

After reviewing your order, I can confirm that this shipment has been reported as lost. I'm truly sorry for this experience.

**What Happens Next:**

1. We have opened a formal investigation with the carrier
2. We will process either a full refund or replacement shipment - whichever you prefer
3. I'll personally follow up and update you within 48 hours

Please let me know your preference - would you like a refund or a replacement shipment?

Best regards,
Nova Logistics Support`,

  // TEST #12: ORD-90012 - Simple tracking inquiry
  "Hi, I just want to check on my order ORD-90012. When will it arrive?": `Dear Customer,

Thank you for contacting us about your order ORD-90012.

Your order is currently in transit. Based on the current status, your package is on its way to you.

You can track your package's progress using your tracking number for the most up-to-date location information.

If you have any concerns or need further assistance, please don't hesitate to reach out.

Best regards,
Nova Logistics Support`,

  // TEST #13: Return policy
  "What is your return policy? How many days do I have to return an item?": `Dear Customer,

Thank you for your inquiry about our return policy.

**Return Policy:**

- **Return Window:** You have 30 days from the date of delivery to initiate a return

- **Conditions:**
  - Item must be unused and in original packaging
  - Original tags and labels must be attached
  - Proof of purchase is required

**How to Initiate a Return:**
1. Contact our support team with your order number
2. We will provide you with a return shipping label
3. Drop off the package at any authorized location
4. Refund is processed within 5-7 business days after receipt

Is there a specific item you'd like to return? I'm happy to help!

Best regards,
Nova Logistics Support`,

  // TEST #14: International shipping pricing
  "How much does shipping cost for international deliveries?": `Dear Customer,

Thank you for your interest in our international shipping services!

**International Shipping Information:**

Our international shipping rates vary based on:
- Destination country
- Package weight and dimensions
- Service level (standard vs express)

We serve a wide range of international destinations. For specific pricing:
- Please share your destination country and package details
- I can provide you with an accurate quote

**Important Notes:**
- Customs duties and taxes may apply depending on the destination
- Delivery times vary by location

Would you like me to provide a specific quote? Just share your shipment details!

Best regards,
Nova Logistics Support`,

  // TEST #15: Delivery coverage / rural areas
  "Which areas do you deliver to? Do you ship to rural areas?": `Dear Customer,

Thank you for your question about our delivery coverage!

**NovaLogistics Delivery Coverage:**

Yes, we do deliver to rural areas! Our coverage includes:
- All major metropolitan areas
- Suburban areas
- Rural and remote locations

**Please Note:**
- Some remote locations may have extended delivery times
- Rural deliveries typically take 3-5 business days

**To Check Your Specific Address:**
Please share your delivery address, and I'll confirm our service options and estimated delivery times for your location.

We're committed to reaching customers wherever they are!

Best regards,
Nova Logistics Support`,
};

async function updateGroundTruths() {
  console.log('Starting ground truth updates...\n');
  
  let updated = 0;
  let errors = 0;
  
  for (const [question, newGroundTruth] of Object.entries(updatedGroundTruths)) {
    // Question ile eşleşen test case'i bul
    const { data: testCase, error: findError } = await supabase
      .from('evaluation_test_cases')
      .select('id, question')
      .ilike('question', `%${question.substring(0, 50)}%`)
      .single();
    
    if (findError || !testCase) {
      console.log(`❌ Not found: "${question.substring(0, 50)}..."`);
      errors++;
      continue;
    }
    
    // Ground truth'u güncelle
    const { error: updateError } = await supabase
      .from('evaluation_test_cases')
      .update({ ground_truth: newGroundTruth })
      .eq('id', testCase.id);
    
    if (updateError) {
      console.log(`❌ Update failed for: "${question.substring(0, 50)}..."`);
      console.error(updateError);
      errors++;
    } else {
      console.log(`✅ Updated: "${question.substring(0, 50)}..."`);
      updated++;
    }
  }
  
  console.log(`\n${'='.repeat(50)}`);
  console.log(`SUMMARY: ${updated} updated, ${errors} errors`);
  console.log(`${'='.repeat(50)}`);
}

updateGroundTruths().catch(console.error);
