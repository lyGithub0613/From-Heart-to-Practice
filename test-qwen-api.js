import dotenv from 'dotenv';
import OpenAI from 'openai';

// Load environment variables
dotenv.config();

console.log('🧪 Testing 阿里千问 (Qwen) API Connection...\n');

// Check if API key is configured
const apiKey = process.env.QWEN_API_KEY;
if (!apiKey) {
  console.error('❌ ERROR: QWEN_API_KEY not found in .env file!');
  console.log('\nPlease:');
  console.log('1. Create a .env file in the project root');
  console.log('2. Add: QWEN_API_KEY=your_api_key_here');
  console.log('3. Get your API key from: https://dashscope.console.aliyun.com/apiKey');
  process.exit(1);
}

console.log('✅ QWEN_API_KEY found');
console.log(`   Key: ${apiKey.substring(0, 10)}...${apiKey.substring(apiKey.length - 4)}`);

// Initialize OpenAI client with Qwen configuration
const baseURL = process.env.QWEN_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1';
const model = process.env.QWEN_MODEL || 'qwen-turbo';

console.log(`\n📡 API Configuration:`);
console.log(`   Base URL: ${baseURL}`);
console.log(`   Model: ${model}`);

const openai = new OpenAI({
  apiKey: apiKey,
  baseURL: baseURL,
});

// Test API call
async function testQwenAPI() {
  console.log('\n🚀 Testing API call...\n');

  try {
    const testPrompt = 'Say "Hello" in one word only.';
    
    console.log(`📤 Sending request:`);
    console.log(`   Prompt: "${testPrompt}"`);
    console.log(`   Model: ${model}\n`);

    const startTime = Date.now();
    
    const completion = await openai.chat.completions.create({
      model: model,
      messages: [
        { 
          role: 'system', 
          content: 'You are a helpful assistant. Respond concisely.' 
        },
        { 
          role: 'user', 
          content: testPrompt 
        },
      ],
      temperature: 0.7,
      max_tokens: 50,
    });

    const endTime = Date.now();
    const duration = endTime - startTime;

    const response = completion.choices[0]?.message?.content?.trim() || '';

    console.log('✅ API Call Successful!\n');
    console.log('📥 Response:');
    console.log(`   ${response}`);
    console.log(`\n⏱️  Response time: ${duration}ms`);
    
    // Show usage info if available
    if (completion.usage) {
      console.log('\n📊 Token Usage:');
      console.log(`   Prompt tokens: ${completion.usage.prompt_tokens}`);
      console.log(`   Completion tokens: ${completion.usage.completion_tokens}`);
      console.log(`   Total tokens: ${completion.usage.total_tokens}`);
    }

    console.log('\n🎉 阿里千问 API is working correctly!');
    return true;

  } catch (error) {
    console.error('\n❌ API Call Failed!\n');
    console.error('Error details:');
    
    if (error instanceof OpenAI.APIError) {
      console.error(`   Status: ${error.status}`);
      console.error(`   Message: ${error.message}`);
      if (error.code) {
        console.error(`   Code: ${error.code}`);
      }
      if (error.type) {
        console.error(`   Type: ${error.type}`);
      }
    } else {
      console.error(`   ${error.message}`);
      console.error(`   Stack: ${error.stack}`);
    }

    console.log('\n💡 Troubleshooting:');
    console.log('1. Check if your API key is correct');
    console.log('2. Verify you have enabled "百炼" service in Alibaba Cloud');
    console.log('3. Check if you have remaining quota (100万 tokens free for 180 days)');
    console.log('4. Verify network connection');
    console.log('5. Check API endpoint: https://dashscope.aliyuncs.com/compatible-mode/v1');
    
    return false;
  }
}

// Run test
testQwenAPI()
  .then((success) => {
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    console.error('\n❌ Unexpected error:', error);
    process.exit(1);
  });









