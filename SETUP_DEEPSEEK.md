# Deepseek API Setup Guide (推荐用于中国用户)

## Step 1: 获取 Deepseek API Key

1. 访问 https://platform.deepseek.com/api_keys
2. 登录或创建账户
3. 点击 "创建 API Key" 或 "Create API Key"
4. 复制你的 API key（通常以 `sk-` 开头）

## Step 2: 配置环境变量

1. 在项目根目录创建 `.env` 文件（从 `env.example` 复制）：
   ```bash
   cp env.example .env
   ```

2. 编辑 `.env` 文件，添加你的 Deepseek API key：
   ```
   DEEPSEEK_API_KEY=sk-your-actual-deepseek-api-key-here
   ```

3. (可选) 指定不同的模型：
   ```
   DEEPSEEK_MODEL=deepseek-chat
   ```
   可用模型：
   - `deepseek-chat` (默认，推荐用于对话)
   - `deepseek-coder` (用于代码相关任务)

## Step 3: 安装依赖

确保所有依赖已安装：
```bash
npm install
```

## Step 4: 运行应用

### 方式 1: 同时运行前端和后端（推荐）
```bash
npm run dev:all
```

### 方式 2: 分别运行

**终端 1 - 后端服务器:**
```bash
npm run dev:server
```

**终端 2 - 前端:**
```bash
npm run dev
```

## Step 5: 验证连接

1. 打开浏览器访问 `http://localhost:5173`（或终端显示的端口）
2. 从下拉菜单选择一个情绪
3. 你应该看到 "🤖 AI is thinking..." 提示，表示正在生成问题
4. AI 生成的问题会出现

## 故障排除

### 后端无法启动？
- 检查端口 3001 是否可用
- 确认 `.env` 文件中设置了 `DEEPSEEK_API_KEY`
- 查看控制台错误信息

### API 错误？
- 确认你的 Deepseek API key 正确
- 检查你的 Deepseek 账户是否有余额/配额
- 查看浏览器控制台和服务器日志获取详细信息
- 如果 API 失败，应用会自动回退到静态问题

### CORS 错误？
- 确保后端运行在端口 3001
- 检查前端 `VITE_API_URL` 是否匹配后端 URL

### 网络连接问题？
- Deepseek API 在中国可访问，无需 VPN
- 如果仍有问题，检查防火墙设置

## 环境变量

- `DEEPSEEK_API_KEY` (必需): 你的 Deepseek API key
- `DEEPSEEK_MODEL` (可选): 使用的模型 (默认: `deepseek-chat`)
- `DEEPSEEK_BASE_URL` (可选): API 基础 URL (默认: `https://api.deepseek.com`)
- `PORT` (可选): 后端服务器端口 (默认: `3001`)

## API 端点

后端提供：
- `POST /api/deep-dialogue` - 生成 AI 问题
- `GET /health` - 健康检查

请求体：
```json
{
  "emotion": "happy",
  "spokenText": "I feel great today",
  "dialogueHistory": [],
  "step": 1
}
```

响应：
```json
{
  "question": "AI生成的问题..."
}
```

## Deepseek vs OpenAI

- ✅ **Deepseek**: 在中国可访问，无需 VPN
- ✅ **Deepseek**: 价格更实惠
- ✅ **Deepseek**: API 格式与 OpenAI 兼容
- ⚠️ **OpenAI**: 在中国需要 VPN 才能访问

## 兼容性说明

代码同时支持 Deepseek 和 OpenAI：
- 优先使用 `DEEPSEEK_API_KEY`
- 如果没有设置，会回退到 `OPENAI_API_KEY`
- 可以通过环境变量切换不同的 API 提供商
