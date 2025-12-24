# From Heart to Practice

A React application for emotion selection with AI-powered deep dialogue.

## Features

- 🎤 Voice input for emotion selection
- 🧠 AI Deep Dialogue - Guided Q&A sessions powered by OpenAI
- 📝 Emotion logging and reflection
- 🎨 Beautiful gradient UI

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Set Up AI API (Required for AI Deep Dialogue)

**推荐使用阿里千问（有免费额度，100万tokens/180天）:**

1. Create a `.env` file in the project root:
   ```bash
   cp env.example .env
   ```

2. Add your 阿里千问 API key to `.env`:
   ```
   QWEN_API_KEY=your_qwen_api_key_here
   ```

   Get your API key from: https://dashscope.console.aliyun.com/apiKey

**备选方案：**

- **Deepseek** (需要付费):
   ```
   DEEPSEEK_API_KEY=sk-your-deepseek-api-key-here
   ```

- **OpenAI** (需要 VPN):
   ```
   OPENAI_API_KEY=sk-your-openai-api-key-here
   ```

### 3. Run the Application

**Option A: Run everything together (recommended):**
```bash
npm run dev:all
```

**Option B: Run separately:**

Terminal 1 - Backend:
```bash
npm run dev:server
```

Terminal 2 - Frontend:
```bash
npm run dev
```

### 4. Open Your Browser

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3001`

## Available Scripts

- `npm run dev` - Start frontend development server only
- `npm run dev:server` - Start backend API server only
- `npm run dev:all` - Start both frontend and backend together
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## API Configuration

The backend server runs on port 3001 by default and provides:
- `POST /api/deep-dialogue` - Generate AI questions
- `GET /health` - Health check

See `SETUP_OPENAI.md` for detailed OpenAI setup instructions.

## Troubleshooting

- **Backend not connecting?** Make sure `.env` file exists with `QWEN_API_KEY` (or `DEEPSEEK_API_KEY` / `OPENAI_API_KEY`)
- **API errors?** Check your API account has credits/quota and the API key is valid
- **CORS issues?** Ensure backend is running on port 3001
- **Want free API?** Use 阿里千问 (QWEN_API_KEY) - 100万tokens免费额度

See `SETUP_QWEN.md` for detailed 阿里千问 setup instructions (推荐，有免费额度).









