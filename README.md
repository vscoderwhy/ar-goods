# AR商品展示应用

基于Vue 3 + Three.js的AR商品展示应用，支持在摄像头画面中显示3D电子产品模型，并提供物品库供用户选择切换。

## 功能特性

- 🎨 **3D商品展示**: 基于Three.js的高质量3D电子产品渲染
- 📦 **物品库系统**: 提供多种电子产品供用户选择
- 🔄 **实时切换**: 支持在物品库中快速切换不同商品
- 👆 **触摸控制**: 支持手指滑动旋转商品，查看不同角度
- 🎯 **惯性旋转**: 滑动后具有自然的惯性效果
- 📱 **响应式设计**: 适配不同屏幕尺寸和设备
- 🔒 **HTTPS支持**: 本地HTTPS开发环境，支持摄像头权限
- ⚡ **性能优化**: 流畅的3D渲染和动画效果

## 技术栈

- **前端框架**: Vue 3 + TypeScript
- **构建工具**: Vite
- **3D渲染**: Three.js
- **开发服务器**: Vite Dev Server (支持HTTPS)

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 启动开发服务器

#### HTTP模式（推荐用于测试）
```bash
npm run dev
```

#### HTTPS模式（推荐用于摄像头权限）
```bash
npm run dev:https
```

### 3. 访问应用

- HTTP: http://localhost:3000
- HTTPS: https://localhost:3000

## 使用说明

1. **启动摄像头**: 点击"开启摄像头"按钮，允许浏览器访问摄像头
2. **打开物品库**: 点击"物品库"按钮，浏览可用的3D商品
3. **选择商品**: 在物品库中点击任意商品进行切换
4. **查看商品**: 3D商品会显示在摄像头画面中，并自动旋转展示
5. **触摸控制**: 用手指在屏幕上滑动来旋转商品，查看不同角度
6. **重置视角**: 点击"重置视角"按钮恢复商品的初始角度

## 产品库

应用包含6款苹果风格的产品：

- **AirPods Pro** 🎵 - 主动降噪无线耳机
- **Apple Watch** ⌚ - 智能手表
- **iPhone** 📱 - 智能手机
- **MacBook** 💻 - 笔记本电脑
- **iPad** 📱 - 平板电脑
- **Magic Mouse** 🖱️ - 无线鼠标

## 项目结构

```
ar-goods/
├── src/
│   ├── components/
│   │   └── ARHandTracker.vue    # 主AR组件
│   ├── utils/
│   │   ├── SimpleRenderer.ts    # 简化3D渲染器
│   │   └── ItemLibrary.ts       # 物品库管理器
│   ├── App.vue                  # 根组件
│   └── main.ts                  # 入口文件
├── scripts/
│   ├── generate-cert.js         # SSL证书生成脚本
│   └── start-https.js           # HTTPS启动脚本
├── certs/                       # SSL证书目录
├── vite.config.ts              # Vite配置（HTTP）
├── vite.config.https.ts        # Vite配置（HTTPS）
└── package.json
```

## HTTPS配置

### 自动生成证书（推荐）

应用会自动生成自签名SSL证书：

```bash
npm run generate-cert
```

### 手动配置

如果需要使用自己的证书，请将证书文件放在 `certs/` 目录下：
- `cert.pem` - SSL证书
- `key.pem` - 私钥

## 性能优化

- **帧率控制**: 自动调整检测频率以保持流畅体验
- **平滑处理**: 手部位置和旋转的平滑插值
- **资源管理**: 自动清理和释放资源
- **响应式渲染**: 根据设备性能调整渲染质量

## 浏览器兼容性

- Chrome 80+ ✅
- Firefox 75+ ✅
- Safari 13+ ✅
- Edge 80+ ✅

## 故障排除

### 摄像头权限问题
- 确保使用HTTPS协议
- 检查浏览器摄像头权限设置
- 尝试刷新页面重新授权

### 手部检测不准确
- 确保光线充足
- 手部与摄像头保持适当距离
- 避免复杂背景干扰

### 性能问题
- 关闭其他占用摄像头的应用
- 降低浏览器硬件加速设置
- 使用性能更好的设备

## 开发说明

### 添加新的3D模型

1. 在 `ARRenderer.ts` 中修改 `createGoldenBracelet()` 方法
2. 支持 `.gltf` 和 `.glb` 格式的3D模型
3. 调整材质和光照设置

### 自定义手部追踪

1. 在 `HandTracker.ts` 中修改关键点映射
2. 调整平滑参数和坐标转换
3. 添加手势识别功能

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request！

