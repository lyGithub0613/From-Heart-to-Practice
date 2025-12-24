# Git 国内下载指南

## 方法 1：腾讯软件中心（推荐，速度快）

1. 访问：https://pc.qq.com/detail/13/detail_22813.html
2. 点击"立即下载"
3. 下载完成后运行安装程序
4. 安装时选择默认选项即可

## 方法 2：华为云镜像

1. 访问：https://mirrors.huaweicloud.com/git-for-windows/
2. 下载最新版本的 `.exe` 文件（例如：Git-2.xx.x-64-bit.exe）
3. 运行安装程序

## 方法 3：官方下载（如果网络允许）

1. 访问：https://git-scm.com/download/win
2. 下载会自动开始
3. 如果下载慢，可以使用下载工具（如迅雷、IDM）

## 安装步骤

1. 运行下载的 `.exe` 安装程序
2. 点击 "Next" 使用默认设置
3. 重要选项：
   - ✅ 选择 "Git from the command line and also from 3rd-party software"
   - ✅ 选择 "Use bundled OpenSSH"
   - ✅ 选择 "Use the OpenSSL library"
   - ✅ 选择 "Checkout Windows-style, commit Unix-style line endings"
   - ✅ 选择 "Use MinTTY"
4. 完成安装

## 验证安装

安装完成后：
1. **关闭并重新打开 Cursor 终端**
2. 运行：`git --version`
3. 应该显示类似：`git version 2.xx.x`

## 如果安装后仍然无法识别

1. 检查环境变量：
   - 按 `Win + R`，输入 `sysdm.cpl`
   - 点击"高级" → "环境变量"
   - 在"系统变量"中找到 `Path`
   - 确认包含：`C:\Program Files\Git\cmd`

2. 如果不存在，手动添加：
   - 点击"编辑"
   - 添加：`C:\Program Files\Git\cmd`
   - 确定保存

3. 重启 Cursor


