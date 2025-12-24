# GitHub 访问问题解决方案

## 问题诊断

你的情况：**网络连接正常（ping 成功），但浏览器无法访问 GitHub**

这通常是因为：
- HTTPS/HTTP 端口（443/80）被限制，但 ICMP（ping）仍可用
- 需要 VPN 或代理才能访问 GitHub 网站
- 浏览器代理设置问题

## 解决方案

### 方案 1: 使用 VPN（推荐）

1. **安装 VPN 软件**（选择一个可用的）：
   - 免费选项：ProtonVPN、Windscribe（有限制）
   - 付费选项：ExpressVPN、NordVPN、Surfshark 等

2. **连接 VPN 后**：
   - 重新打开浏览器
   - 访问 https://github.com
   - 完成 GitHub 登录和授权

### 方案 2: 配置系统代理

如果你有代理服务器：

1. **Windows 代理设置**：
   - 设置 → 网络和 Internet → 代理
   - 配置代理服务器地址和端口

2. **Git 代理配置**（如果使用 HTTPS）：
   ```bash
   # 设置 HTTP 代理
   git config --global http.proxy http://proxy-server:port
   git config --global https.proxy https://proxy-server:port
   
   # 取消代理（如果不需要时）
   git config --global --unset http.proxy
   git config --global --unset https.proxy
   ```

### 方案 3: 使用 SSH 方式（无需访问网站）

即使无法访问 GitHub 网站，也可以通过 SSH 密钥授权：

#### 步骤 1: 生成 SSH 密钥

```bash
ssh-keygen -t ed25519 -C "your.email@example.com"
```

按 Enter 使用默认位置，可以设置密码（可选）。

#### 步骤 2: 查看公钥

```bash
cat ~/.ssh/id_ed25519.pub
```

复制输出的公钥内容（以 `ssh-ed25519` 开头）。

#### 步骤 3: 添加 SSH 密钥到 GitHub

**方法 A: 如果稍后能访问 GitHub**
- 访问：https://github.com/settings/keys
- 点击 "New SSH key"
- 粘贴公钥并保存

**方法 B: 使用 GitHub API（如果 API 可访问）**

```bash
# 设置你的 GitHub token（需要先创建 Personal Access Token）
$token = "your_github_token"
$key = Get-Content ~/.ssh/id_ed25519.pub -Raw

# 使用 curl 添加密钥（需要先获取 token）
```

#### 步骤 4: 测试 SSH 连接

```bash
ssh -T git@github.com
```

如果看到 "Hi username! You've successfully authenticated..." 说明成功。

#### 步骤 5: 使用 SSH URL 克隆/推送

```bash
# 使用 SSH 而不是 HTTPS
git remote set-url origin git@github.com:username/repo-name.git
```

### 方案 4: 使用 GitHub CLI（gh）通过代理

1. **安装 GitHub CLI**：
   ```bash
   winget install GitHub.cli
   ```

2. **配置代理**（如果有）：
   ```bash
   $env:HTTP_PROXY = "http://proxy:port"
   $env:HTTPS_PROXY = "http://proxy:port"
   ```

3. **登录**：
   ```bash
   gh auth login
   ```

### 方案 5: 使用镜像站点（仅查看代码）

如果只需要查看代码，可以使用镜像：
- https://hub.fastgit.xyz/（可能不稳定）
- https://github.com.cnpmjs.org/（仅查看）

**注意**：镜像站点不能用于推送代码。

## 快速检查清单

- [ ] 尝试连接 VPN
- [ ] 检查浏览器代理设置
- [ ] 尝试使用其他浏览器
- [ ] 检查防火墙设置
- [ ] 尝试使用移动热点（排除网络限制）
- [ ] 使用 SSH 方式（无需访问网站）

## 推荐流程

1. **立即方案**：使用 VPN 访问 GitHub 网站完成授权
2. **长期方案**：设置 SSH 密钥，之后无需访问网站即可推送代码

## 验证授权是否成功

```bash
# 检查 Git 配置
git config --global --list

# 测试 GitHub 连接（SSH）
ssh -T git@github.com

# 测试 GitHub 连接（HTTPS，需要 token）
git ls-remote https://github.com/username/repo.git
```

## 常见错误解决

### 错误：`Permission denied (publickey)`
- 检查 SSH 密钥是否添加到 GitHub
- 确认使用正确的密钥：`ssh-add ~/.ssh/id_ed25519`

### 错误：`fatal: unable to access 'https://github.com/...': Failed to connect`
- 需要配置代理或使用 VPN
- 或改用 SSH 方式

### 错误：`remote: Support for password authentication was removed`
- 必须使用 Personal Access Token 或 SSH 密钥
- 不能使用账户密码

## 需要帮助？

如果以上方案都不行，可以：
1. 使用手机热点测试（排除网络限制）
2. 联系网络管理员检查防火墙设置
3. 使用 GitHub Desktop 客户端（可能内置代理支持）

