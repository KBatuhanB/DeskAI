/**
 * Test Session Creation
 * Tests the full login and session flow
 */

import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

async function testSession() {
  console.log('🔍 Testing session flow...\n');

  // 1. Get user
  const { data: user, error: userError } = await supabase
    .from('users')
    .select('*')
    .eq('email', 'admin@novalojistik.com')
    .single();

  if (userError || !user) {
    console.error('❌ User not found:', userError);
    return;
  }

  console.log('✅ User found:', user.id, user.email, user.role);

  // 2. Test password verification
  const password = 'Admin123!';
  const [salt, hash] = user.password_hash.split(':');
  const testHash = crypto.createHash('sha256').update(password + salt).digest('hex');
  const passwordMatch = testHash === hash;
  console.log('✅ Password match:', passwordMatch);

  if (!passwordMatch) {
    console.error('❌ Password does not match!');
    return;
  }

  // 3. Create a test session
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  console.log('\n📝 Creating session...');
  console.log('Token:', token.substring(0, 20) + '...');
  console.log('Expires:', expiresAt);

  const { data: session, error: sessionError } = await supabase
    .from('sessions')
    .insert({
      token,
      user_id: user.id,
      expires_at: expiresAt,
    })
    .select()
    .single();

  if (sessionError) {
    console.error('❌ Session create error:', sessionError);
    return;
  }

  console.log('✅ Session created:', session.id);

  // 4. Verify session exists
  const { data: sessions, error: listError } = await supabase
    .from('sessions')
    .select('*');

  if (listError) {
    console.error('❌ Error listing sessions:', listError);
    return;
  }

  console.log('\n📊 All sessions in database:', sessions?.length);
  sessions?.forEach(s => {
    console.log(`  - ID: ${s.id}, User: ${s.user_id}, Expires: ${s.expires_at}`);
  });

  // 5. Clean up test session
  await supabase.from('sessions').delete().eq('token', token);
  console.log('\n🧹 Test session cleaned up');

  console.log('\n✅ Session flow test completed successfully!');
}

testSession().catch(console.error);
