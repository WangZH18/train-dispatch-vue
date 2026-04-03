# Git 使用指南

## 当前状态

✅ 已完成：
- 所有更改已提交到本地仓库
- 提交信息：`docs: 添加大创结题报告及项目文档更新`
- 包含文件：大创结题报告.md、railway-data.ts 及其他更新

⏳ 待完成：
- 推送到 GitHub 远程仓库

---

## 一、推送到 GitHub（首次需要身份验证）

### 方法1：使用 GitHub Desktop（推荐新手）

1. 下载安装 GitHub Desktop：https://desktop.github.com/
2. 登录你的 GitHub 账号
3. 添加本地仓库：File → Add Local Repository → 选择项目文件夹
4. 点击右上角 "Push origin" 按钮

### 方法2：命令行推送（需要配置认证）

```bash
# 在项目目录下执行
cd "E:\基于trae的文件夹\train-dispatch-vue"
git push origin master
```

**如果提示需要身份验证**，有两种方式：

#### 方式A：使用 Personal Access Token（推荐）

1. 访问 GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. 点击 "Generate new token (classic)"
3. 勾选 `repo` 权限
4. 生成后复制 token（只显示一次，请保存）
5. 推送时输入：
   - Username: WangZH18
   - Password: 粘贴你的 token

#### 方式B：使用 SSH 密钥

```bash
# 生成 SSH 密钥
ssh-keygen -t ed25519 -C "your_email@example.com"

# 查看公钥
cat ~/.ssh/id_ed25519.pub

# 复制公钥内容，添加到 GitHub → Settings → SSH and GPG keys
```

---

## 二、日常 Git 工作流程

### 1. 查看当前状态
```bash
git status
```

### 2. 添加更改到暂存区
```bash
# 添加所有更改
git add .

# 或添加特定文件
git add 文件名.ts
```

### 3. 提交更改
```bash
git commit -m "提交说明"
```

**提交信息规范**：
- `feat: 新功能`
- `fix: 修复bug`
- `docs: 文档更新`
- `style: 代码格式调整`
- `refactor: 重构代码`
- `test: 测试相关`
- `chore: 构建/工具配置`

### 4. 推送到远程
```bash
git push origin master
```

### 5. 拉取远程更新
```bash
git pull origin master
```

---

## 三、版本回溯（查看历史）

### 查看提交历史
```bash
# 查看详细历史
git log

# 查看简洁历史
git log --oneline

# 查看最近5条
git log -5

# 查看某个文件的历史
git log -- 文件名.ts
```

### 查看某次提交的详细内容
```bash
git show 提交ID
```

### 查看文件的历史版本
```bash
# 查看某个文件在某次提交时的内容
git show 提交ID:文件路径
```

### 回退到历史版本

#### 方法1：创建新分支查看历史版本（安全）
```bash
# 基于历史提交创建新分支
git checkout -b 历史版本分支 提交ID

# 查看完后切回主分支
git checkout master
```

#### 方法2：临时查看历史版本（不修改）
```bash
# 进入"分离头指针"状态查看
git checkout 提交ID

# 查看完后返回
git checkout master
```

#### 方法3：回退并保留更改（可恢复）
```bash
# 回退到某个版本，但保留工作区的更改
git reset --soft 提交ID

# 回退到某个版本，清空暂存区但保留工作区
git reset --mixed 提交ID
```

#### 方法4：完全回退（危险，慎用）
```bash
# ⚠️ 完全回退到某个版本，丢弃所有后续更改
git reset --hard 提交ID
```

---

## 四、常用场景

### 场景1：撤销未提交的更改
```bash
# 撤销某个文件的更改
git restore 文件名.ts

# 撤销所有更改
git restore .
```

### 场景2：修改最后一次提交
```bash
# 修改提交信息
git commit --amend -m "新的提交信息"

# 添加遗漏的文件到上次提交
git add 遗漏的文件.ts
git commit --amend --no-edit
```

### 场景3：查看两个版本之间的差异
```bash
# 查看工作区与暂存区的差异
git diff

# 查看两次提交之间的差异
git diff 提交ID1 提交ID2

# 查看某个文件的差异
git diff 提交ID1 提交ID2 -- 文件名.ts
```

### 场景4：恢复已删除的文件
```bash
# 从最近的提交恢复
git restore 文件名.ts

# 从指定提交恢复
git restore --source=提交ID 文件名.ts
```

---

## 五、分支管理（进阶）

### 创建和切换分支
```bash
# 创建新分支
git branch 新功能分支

# 切换到分支
git checkout 新功能分支

# 创建并切换（合并命令）
git checkout -b 新功能分支
```

### 合并分支
```bash
# 切换到主分支
git checkout master

# 合并其他分支
git merge 新功能分支
```

### 删除分支
```bash
# 删除本地分支
git branch -d 分支名

# 强制删除
git branch -D 分支名
```

---

## 六、快速参考

| 命令 | 说明 |
|------|------|
| `git status` | 查看状态 |
| `git add .` | 添加所有更改 |
| `git commit -m "说明"` | 提交 |
| `git push` | 推送到远程 |
| `git pull` | 拉取远程更新 |
| `git log` | 查看历史 |
| `git diff` | 查看差异 |
| `git restore 文件` | 撤销更改 |
| `git checkout 提交ID` | 查看历史版本 |

---

## 七、你的下一步操作

1. **推送到 GitHub**：
   ```bash
   cd "E:\基于trae的文件夹\train-dispatch-vue"
   git push origin master
   ```
   如果需要身份验证，使用 GitHub Desktop 或配置 Personal Access Token

2. **验证推送成功**：
   访问 https://github.com/WangZH18/train-dispatch-vue
   查看是否有新的提交和"大创结题报告.md"文件

3. **以后的工作流程**：
   - 修改代码
   - `git add .`
   - `git commit -m "说明"`
   - `git push`

---

## 八、注意事项

⚠️ **重要提醒**：
1. 推送前先 `git pull` 拉取远程更新，避免冲突
2. 不要使用 `git reset --hard` 除非确定要丢弃更改
3. 重要更改前先创建分支测试
4. 定期推送到 GitHub 备份代码
5. 提交信息要清晰描述做了什么

✅ **良好习惯**：
- 每完成一个小功能就提交一次
- 提交信息使用中文或英文，保持一致
- 每天结束工作前推送到 GitHub
- 重要版本打 tag 标记：`git tag v1.0.0`
