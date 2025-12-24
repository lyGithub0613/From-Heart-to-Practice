import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import OpenAI from 'openai';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize AI client (支持阿里千问/通义千问、Deepseek、OpenAI)
// 优先使用阿里千问（有免费额度：100万tokens，180天有效期）
// 阿里千问 API endpoint: https://dashscope.aliyuncs.com/compatible-mode/v1
const getApiConfig = () => {
  // 优先使用阿里千问
  if (process.env.QWEN_API_KEY) {
    return {
      apiKey: process.env.QWEN_API_KEY,
      baseURL: process.env.QWEN_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      provider: 'qwen',
    };
  }
  // 其次使用 Deepseek
  if (process.env.DEEPSEEK_API_KEY) {
    return {
      apiKey: process.env.DEEPSEEK_API_KEY,
      baseURL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
      provider: 'deepseek',
    };
  }
  // 最后使用 OpenAI
  if (process.env.OPENAI_API_KEY) {
    return {
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: undefined, // OpenAI uses default baseURL
      provider: 'openai',
    };
  }
  return null;
};

const apiConfig = getApiConfig();
if (!apiConfig) {
  console.warn('⚠️  WARNING: No API key found! Please set QWEN_API_KEY, DEEPSEEK_API_KEY, or OPENAI_API_KEY');
}

const openai = apiConfig ? new OpenAI({
  apiKey: apiConfig.apiKey,
  baseURL: apiConfig.baseURL,
}) : null;

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Provider info endpoint - returns which AI provider is configured
app.get('/api/provider-info', (req, res) => {
  if (!apiConfig) {
    return res.json({
      provider: 'none',
      configured: false,
      message: 'No API key configured',
    });
  }

  const providerInfo = {
    provider: apiConfig.provider,
    configured: true,
    baseURL: apiConfig.baseURL || 'default',
  };

  // Add provider-specific information
  if (apiConfig.provider === 'qwen') {
    providerInfo.name = 'TongYiqianwen (通义千问)';
    providerInfo.service = 'Dashscope (Alibaba Cloud)';
    providerInfo.model = process.env.QWEN_MODEL || 'qwen-turbo';
  } else if (apiConfig.provider === 'deepseek') {
    providerInfo.name = 'Deepseek';
    providerInfo.model = process.env.DEEPSEEK_MODEL || 'deepseek-chat';
  } else if (apiConfig.provider === 'openai') {
    providerInfo.name = 'OpenAI';
    providerInfo.model = process.env.OPENAI_MODEL || 'gpt-3.5-turbo';
  }

  res.json(providerInfo);
});

// Deep Dialogue API endpoint
app.post('/api/deep-dialogue', async (req, res) => {
  try {
    const { emotion, spokenText, dialogueHistory, step } = req.body;

    // Validate input
    if (!emotion) {
      return res.status(400).json({ error: 'Emotion is required' });
    }

    // Validate step - must be a positive integer (supports unlimited questions)
    if (!step || typeof step !== 'number' || step < 1 || !Number.isInteger(step)) {
      return res.status(400).json({ error: `Invalid step. Must be a positive integer (got: ${step}). The dialogue supports unlimited questions.` });
    }

    // Log step number for debugging (supports unlimited questions)
    console.log(`📝 Generating question #${step} for emotion: ${emotion}`);

    // Check if API client is initialized
    if (!openai) {
      return res.status(500).json({ 
        error: 'AI API not configured. Please set QWEN_API_KEY, DEEPSEEK_API_KEY, or OPENAI_API_KEY in .env file' 
      });
    }

    // Build context from dialogue history
    let contextPrompt = '';
    if (dialogueHistory && dialogueHistory.length > 0) {
      contextPrompt = '\n\nPrevious conversation:\n';
      dialogueHistory.forEach((item, index) => {
        contextPrompt += `Q${index + 1}: ${item.question}\nA${index + 1}: ${item.answer}\n\n`;
      });
    }

    // Build the prompt based on step
    // Now supports any step number for continuous dialogue
    let systemPrompt = '';
    let userPrompt = '';

    if (step === 1) {
      // First question: explore the triggering moment
      systemPrompt = `You are a compassionate and insightful AI therapist helping someone explore their emotions. 
Your role is to ask thoughtful, open-ended questions that help the person understand the root causes of their feelings.
Be empathetic, non-judgmental, and focus on helping them gain self-awareness.`;

      const emotionContext = spokenText 
        ? `The person mentioned feeling ${emotion}. They also said: "${spokenText}".`
        : `The person mentioned feeling ${emotion}.`;

      userPrompt = `${emotionContext}

Please generate a thoughtful, empathetic question (in English) that helps explore what specific moment or situation today most strongly triggered this ${emotion} feeling. 
The question should be:
- Warm and supportive
- Open-ended (not yes/no)
- Focused on understanding the root cause
- Maximum 2 sentences

Just return the question text, nothing else.`;
    } else {
      // Subsequent questions: continue exploring based on conversation history
      // This supports unlimited questions - the dialogue continues until user clicks finish
      systemPrompt = `You are a compassionate and insightful AI therapist helping someone explore their emotions deeply through a continuous dialogue. 
Your role is to ask thoughtful, open-ended follow-up questions that help the person gain deeper self-awareness.
Be empathetic, non-judgmental, and build naturally on the previous conversation.
Each question should feel like a natural continuation of the dialogue, showing that you've been listening and understanding their responses.`;

      const questionNumber = step;
      const hasHistory = dialogueHistory && dialogueHistory.length > 0;
      
      // Build a more detailed context from the conversation history
      let detailedContext = '';
      if (hasHistory) {
        detailedContext = '\n\nHere is what has been discussed so far:\n';
        dialogueHistory.forEach((item, index) => {
          detailedContext += `Question ${index + 1}: ${item.question}\n`;
          detailedContext += `Their Answer: ${item.answer}\n\n`;
        });
        detailedContext += 'Based on their responses above, generate a follow-up question that:\n';
        detailedContext += '- References or builds on something specific they mentioned\n';
        detailedContext += '- Goes deeper into an area they touched on\n';
        detailedContext += '- Explores a new angle related to their feelings\n';
      }
      
      userPrompt = `The person has been exploring their ${emotion} feeling through a therapeutic dialogue.${contextPrompt}${detailedContext}

This is question #${questionNumber} in the conversation. Please generate a thoughtful, empathetic follow-up question (in English) that:
- Builds naturally on what they've shared so far
- Goes deeper into understanding their feelings, needs, or situation
- Is warm and supportive
- Is open-ended (not yes/no)
- Helps them gain new insights or perspectives
- Maximum 2 sentences
${hasHistory ? '- Shows you\'ve been listening by referencing or building on their previous answers' : ''}

Just return the question text, nothing else.`;
    }

    // Determine model based on provider
    let modelName;
    if (apiConfig.provider === 'qwen') {
      // 阿里千问模型
      modelName = process.env.QWEN_MODEL || 'qwen-turbo'; // qwen-turbo, qwen-plus, qwen-max, qwen-long
    } else if (apiConfig.provider === 'deepseek') {
      modelName = process.env.DEEPSEEK_MODEL || 'deepseek-chat';
    } else {
      modelName = process.env.OPENAI_MODEL || 'gpt-3.5-turbo';
    }

    // Call AI API (OpenAI-compatible format)
    const completion = await openai.chat.completions.create({
      model: modelName,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 150,
    });

    const question = completion.choices[0]?.message?.content?.trim() || '';

    if (!question) {
      throw new Error('No question generated from AI');
    }

    res.json({ question });
  } catch (error) {
    console.error('Error in /api/deep-dialogue:', error);
    
    // Handle API errors
    if (error instanceof OpenAI.APIError) {
      const providerName = apiConfig?.provider === 'qwen' ? '阿里千问' : 
                          apiConfig?.provider === 'deepseek' ? 'Deepseek' : 'OpenAI';
      return res.status(error.status || 500).json({
        error: `${providerName} API Error: ${error.message}`,
      });
    }

    res.status(500).json({
      error: error.message || 'Internal server error',
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 Deep Dialogue API: http://localhost:${PORT}/api/deep-dialogue`);
  
  if (apiConfig) {
    const providerName = apiConfig.provider === 'qwen' ? '阿里千问 (通义千问)' : 
                        apiConfig.provider === 'deepseek' ? 'Deepseek' : 'OpenAI';
    console.log(`🤖 Using ${providerName} API`);
    console.log(`   Base URL: ${apiConfig.baseURL || 'https://api.openai.com/v1'}`);
    
    if (apiConfig.provider === 'qwen') {
      console.log(`   💰 免费额度: 100万tokens (180天有效期)`);
      console.log(`   📝 获取API Key: https://dashscope.console.aliyun.com/apiKey`);
    }
  } else {
    console.warn('⚠️  WARNING: No API key configured!');
    console.warn('   Please set one of the following in .env:');
    console.warn('   - QWEN_API_KEY (推荐，有免费额度)');
    console.warn('   - DEEPSEEK_API_KEY');
    console.warn('   - OPENAI_API_KEY');
  }
});
