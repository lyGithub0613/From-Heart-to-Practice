# OpenAI API Setup Guide

## Step 1: Get Your OpenAI API Key

1. Go to https://platform.openai.com/api-keys
2. Sign in or create an account
3. Click "Create new secret key"
4. Copy your API key (it starts with `sk-...`)

## Step 2: Configure Environment Variables

1. Create a `.env` file in the project root (copy from `env.example`):
   ```bash
   cp env.example .env
   ```

2. Open `.env` and add your API key:
   ```
   OPENAI_API_KEY=sk-your-actual-api-key-here
   ```

3. (Optional) Specify a different model:
   ```
   OPENAI_MODEL=gpt-4
   ```

## Step 3: Install Dependencies

Make sure all dependencies are installed:
```bash
npm install
```

## Step 4: Run the Application

### Option 1: Run Both Frontend and Backend Together
```bash
npm run dev:all
```

### Option 2: Run Separately

**Terminal 1 - Backend Server:**
```bash
npm run dev:server
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

## Step 5: Verify Connection

1. Open your browser to `http://localhost:5173` (or the port shown)
2. Select an emotion from the dropdown
3. You should see "🤖 AI is thinking..." while the question is generated
4. The AI-generated question should appear

## Troubleshooting

### Backend not starting?
- Check that port 3001 is available
- Verify `OPENAI_API_KEY` is set in `.env`
- Check console for error messages

### API errors?
- Verify your OpenAI API key is correct
- Check your OpenAI account has credits/quota
- Check browser console and server logs for details
- The app will fallback to static questions if API fails

### CORS errors?
- Make sure backend is running on port 3001
- Check that `VITE_API_URL` in frontend matches backend URL

## Environment Variables

- `OPENAI_API_KEY` (required): Your OpenAI API key
- `OPENAI_MODEL` (optional): Model to use (default: `gpt-3.5-turbo`)
- `PORT` (optional): Backend server port (default: `3001`)

## API Endpoint

The backend exposes:
- `POST /api/deep-dialogue` - Generate AI questions
- `GET /health` - Health check

Request body:
```json
{
  "emotion": "happy",
  "spokenText": "I feel great today",
  "dialogueHistory": [],
  "step": 1
}
```

Response:
```json
{
  "question": "AI-generated question here..."
}
```
