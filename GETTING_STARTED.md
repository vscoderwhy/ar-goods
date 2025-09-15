# 快速启动指南

## 环境要求

- Node.js 16+ 
- npm 或 yarn
- 现代浏览器（Chrome/Firefox/Safari/Edge）
- 摄像头设备

## 安装步骤

### 1. 克隆项目
```bash
git clone <your-repo-url>
cd ar-goods
```

### 2. 安装依赖
```bash
npm install
```

### 3. 启动应用

#### 方式一：HTTP模式（快速测试）
```bash
npm run dev
```
访问：http://localhost:3000

#### 方式二：HTTPS模式（推荐，支持摄像头）
```bash
npm run dev:https
```
访问：https://localhost:3000

## 首次使用

1. **允许摄像头权限**：浏览器会请求摄像头权限，点击"允许"
2. **点击"开启摄像头"**：启动摄像头预览
3. **点击"开始手部追踪"**：开始AR手部检测
4. **伸出手部**：将手伸到摄像头前，3D黄金手镯会自动出现
5. **移动手部**：手镯会跟随手部移动和旋转

## 常见问题

### Q: 摄像头无法启动？
A: 确保使用HTTPS协议，检查浏览器权限设置

### Q: 手部检测不准确？
A: 确保光线充足，手部与摄像头保持30-50cm距离

### Q: 性能卡顿？
A: 关闭其他占用摄像头的应用，使用Chrome浏览器

### Q: SSL证书警告？
A: 点击"高级"→"继续访问"（自签名证书是安全的）

## 开发调试

### 查看控制台日志
按F12打开开发者工具，查看Console面板的调试信息

### 调整检测参数
在 `src/utils/HandTracker.ts` 中修改 `smoothingFactor` 参数

### 修改3D模型
在 `src/utils/ARRenderer.ts` 中修改 `createGoldenBracelet()` 方法

## 下一步

- 尝试添加更多3D商品模型
- 实现手势识别功能
- 添加商品切换界面
- 优化移动端体验

