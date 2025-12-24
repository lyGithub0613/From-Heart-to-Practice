# GitHub Configuration Guide for Cursor

## Step 1: Install Git (if not already installed)

### Windows:
1. Download Git from: https://git-scm.com/download/win
2. Run the installer and follow the setup wizard
3. Use default options (recommended)

### Verify Installation:
Open PowerShell or Command Prompt and run:
```bash
git --version
```

## Step 2: Configure Git User Information

Set your Git username and email (use your GitHub account email):

```bash
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

Verify configuration:
```bash
git config --global --list
```

## Step 3: Set Up GitHub Authentication

### Option A: Using GitHub CLI (Recommended)

1. Install GitHub CLI:
   - Download from: https://cli.github.com/
   - Or use: `winget install GitHub.cli`

2. Authenticate:
```bash
gh auth login
```
Follow the prompts to authenticate with GitHub.

### Option B: Using Personal Access Token (PAT)

1. Go to GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Generate new token with `repo` scope
3. Copy the token
4. When pushing, use the token as password:
   - Username: your GitHub username
   - Password: your personal access token

### Option C: Using SSH Keys (Most Secure)

1. Generate SSH key:
```bash
ssh-keygen -t ed25519 -C "your.email@example.com"
```
Press Enter to accept default file location.

2. Start SSH agent:
```bash
eval "$(ssh-agent -s)"
```

3. Add SSH key to agent:
```bash
ssh-add ~/.ssh/id_ed25519
```

4. Copy public key:
```bash
cat ~/.ssh/id_ed25519.pub
```

5. Add to GitHub:
   - Go to GitHub → Settings → SSH and GPG keys
   - Click "New SSH key"
   - Paste your public key
   - Save

6. Test connection:
```bash
ssh -T git@github.com
```

## Step 4: Initialize Git Repository

In your project directory:

```bash
# Initialize Git repository
git init

# Add all files
git add .

# Create initial commit
git commit -m "Initial commit"

# Add remote repository (replace with your repo URL)
git remote add origin https://github.com/yourusername/your-repo-name.git

# Or if using SSH:
git remote add origin git@github.com:yourusername/your-repo-name.git

# Push to GitHub
git branch -M main
git push -u origin main
```

## Step 5: Create GitHub Repository

1. Go to https://github.com/new
2. Repository name: `from-heart-to-practice` (or your preferred name)
3. Description: "A web application for emotional dialogue and self-reflection"
4. Choose Public or Private
5. **Don't** initialize with README, .gitignore, or license (we already have these)
6. Click "Create repository"

## Quick Commands Reference

```bash
# Check status
git status

# Add files
git add .
git add specific-file.js

# Commit changes
git commit -m "Your commit message"

# Push to GitHub
git push

# Pull from GitHub
git pull

# View remote repositories
git remote -v

# View commit history
git log --oneline
```

## Troubleshooting

### If Git commands don't work:
- Make sure Git is installed and added to PATH
- Restart Cursor/terminal after installation
- Check: `where git` (Windows) or `which git` (Mac/Linux)

### If authentication fails:
- For HTTPS: Use Personal Access Token instead of password
- For SSH: Make sure SSH key is added to GitHub
- Check: `gh auth status` (if using GitHub CLI)

### If push is rejected:
- Pull first: `git pull origin main --rebase`
- Then push: `git push origin main`

## Next Steps

After setup:
1. Make regular commits
2. Push changes frequently
3. Create branches for features: `git checkout -b feature-name`
4. Use pull requests for code review



