# 阿里千问（通义千问）API 设置指南

## 免费额度说明

✅ **阿里千问提供免费额度：**
- **100万 tokens** 免费额度
- **有效期：180天**（从开通百炼服务开始计算）
- 适用于所有模型（qwen-turbo, qwen-plus, qwen-max, qwen-long）

## Step 1: 获取阿里千问 API Key

1. 访问 https://dashscope.console.aliyun.com/apiKey
2. 登录阿里云账号（如果没有，需要先注册）
3. 开通"百炼"服务（如果还未开通）
4. 创建新的 API Key
5. 复制你的 API key

## Step 2: 配置环境变量

1. 在项目根目录创建 `.env` 文件（从 `env.example` 复制）：
   ```bash
   cp env.example .env
   ```

2. 编辑 `.env` 文件，添加你的阿里千问 API key：
   ```
   QWEN_API_KEY=your_qwen_api_key_here
   ```

3. (可选) 指定不同的模型：
   ```
   QWEN_MODEL=qwen-turbo
   ```
   
   可用模型：
   - `qwen-turbo` (默认，速度快，适合对话)
   - `qwen-plus` (平衡性能和效果)
   - `qwen-max` (最强性能)
   - `qwen-long` (支持超长文本，最高1000万tokens)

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
- 确认 `.env` 文件中设置了 `QWEN_API_KEY`
- 查看控制台错误信息

### API 错误？
- 确认你的阿里千问 API key 正确
- 检查是否已开通"百炼"服务
- 查看浏览器控制台和服务器日志获取详细信息
- 如果 API 失败，应用会自动回退到静态问题

### CORS 错误？
- 确保后端运行在端口 3001
- 检查前端 `VITE_API_URL` 是否匹配后端 URL

### 免费额度用完了？
- 免费额度用完后，需要充值才能继续使用
- 价格非常便宜：qwen-turbo 输入 0.0003元/千tokens，输出 0.0006元/千tokens
- 或者可以切换到 Deepseek 或 OpenAI

## 环境变量优先级

代码会按以下优先级选择 API：
1. **QWEN_API_KEY** (优先，推荐 - 有免费额度)
2. DEEPSEEK_API_KEY
3. OPENAI_API_KEY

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

## 价格对比

### 阿里千问（通义千问）
- ✅ **免费额度**: 100万 tokens (180天)
- 💰 **qwen-turbo**: 输入 0.0003元/千tokens，输出 0.0006元/千tokens
- 💰 **qwen-plus**: 输入 0.0008元/千tokens，输出 0.002元/千tokens
- 💰 **qwen-max**: 输入 0.02元/千tokens，输出 0.06元/千tokens

### Deepseek
- ⚠️ 需要付费，无免费额度

### OpenAI
- ⚠️ 需要付费，在中国需要 VPN

## 推荐配置

对于中国用户，推荐使用：
1. **阿里千问** - 有免费额度，价格便宜，无需 VPN
2. Deepseek - 备选方案
3. OpenAI - 需要 VPN，不推荐
