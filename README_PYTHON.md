# Python 后端版本使用说明

本项目已从 Node.js/Express 迁移到 Python/Flask，数据库从 SQLite 迁移到 MySQL。

## 环境要求

- Python 3.8+
- MySQL 5.7+ 或 MySQL 8.0+

## 安装步骤

### 1. 安装 Python 依赖

```bash
pip install -r requirements.txt
```

或者使用虚拟环境（推荐）：

```bash
# 创建虚拟环境
python -m venv venv

# 激活虚拟环境
# Windows:
venv\Scripts\activate
# Linux/Mac:
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt
```

### 2. 配置 MySQL 数据库

确保 MySQL 服务已启动，然后创建数据库：

```bash
# 登录 MySQL
mysql -u root -p

# 创建数据库（可选，脚本会自动创建）
CREATE DATABASE IF NOT EXISTS from_heart_practice CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 退出 MySQL
exit;
```

### 3. 配置环境变量

复制 `env.example` 文件为 `.env` 并填写配置：

```bash
cp env.example .env
```

编辑 `.env` 文件，设置以下配置：

```env
# MySQL 数据库配置
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password_here
MYSQL_DATABASE=from_heart_practice

# AI API 配置（选择一个）
QWEN_API_KEY=your_qwen_api_key_here
# 或
DEEPSEEK_API_KEY=your_deepseek_api_key_here
# 或
OPENAI_API_KEY=your_openai_api_key_here

# 服务器端口（默认：3001）
PORT=3001
```

### 4. 初始化数据库

运行数据库初始化脚本（会自动创建表和索引）：

```bash
python init_db.py
```

### 5. 启动服务器

```bash
python app.py
```

服务器将在 `http://localhost:3001` 启动。

## API 端点

与 Node.js 版本完全兼容，API 端点保持不变：

- `GET /health` - 健康检查
- `GET /api/provider-info` - 获取 AI 提供商信息
- `POST /api/deep-dialogue` - 深度对话 API

## 数据库结构

数据库包含以下表：

- `dialogue_sessions` - 对话会话表
- `dialogue_qa` - 问答对表
- `etb_summaries` - ETB 摘要表
- `micro_tasks` - 微任务表

所有表都使用 `utf8mb4` 字符集，支持完整的 Unicode 字符（包括 emoji）。

## 开发说明

### 数据库操作

所有数据库操作都在 `database.py` 中，使用 `mysql-connector-python` 库。

主要方法：
- `create_session()` - 创建新会话
- `add_qa()` - 添加问答对
- `save_etb_summary()` - 保存 ETB 摘要
- `save_micro_tasks()` - 保存微任务
- `get_session_by_id()` - 获取会话详情
- `get_all_sessions()` - 获取所有会话
- `get_statistics()` - 获取统计信息

### 前端兼容性

前端代码无需修改，API 接口完全兼容 Node.js 版本。

## 故障排除

### MySQL 连接错误

如果遇到 MySQL 连接错误，请检查：

1. MySQL 服务是否运行
2. `.env` 文件中的数据库配置是否正确
3. MySQL 用户是否有足够的权限

### 端口占用

如果端口 3001 被占用，可以在 `.env` 文件中修改 `PORT` 配置。

### 依赖安装问题

如果 `mysql-connector-python` 安装失败，可以尝试：

```bash
pip install --upgrade pip
pip install mysql-connector-python
```

## 从 Node.js 版本迁移

如果你之前使用的是 Node.js 版本，需要：

1. 导出 SQLite 数据（如果需要迁移数据）
2. 安装 MySQL 并创建数据库
3. 按照上述步骤配置 Python 环境
4. 导入数据到 MySQL（如果需要）

## 注意事项

- 确保 MySQL 服务在运行
- 定期备份数据库
- 生产环境建议使用环境变量管理敏感信息
- 建议使用虚拟环境隔离依赖

