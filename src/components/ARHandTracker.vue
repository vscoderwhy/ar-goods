<template>
  <div class="ar-container">
    <!-- 摄像头视频流 -->
    <video 
      ref="videoRef" 
      class="video-stream" 
      autoplay 
      muted 
      playsinline
    />
    
    <!-- 3D渲染画布 -->
    <canvas 
      ref="canvasRef" 
      class="ar-canvas"
    />
    
    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading-overlay">
      <div class="loading-spinner"></div>
      <p>{{ loadingMessage }}</p>
    </div>
    
    <!-- 控制面板 -->
    <div class="control-panel">
      <button @click="toggleCamera" :disabled="isLoading">
        {{ isCameraActive ? '关闭摄像头' : '开启摄像头' }}
      </button>
      <button @click="switchCamera" :disabled="!isCameraActive">
        切换摄像头
      </button>
      <button @click="toggleItemLibrary" :disabled="!renderer">
        物品库
      </button>
      <button @click="resetRotation" :disabled="!renderer">
        重置视角
      </button>
      <button @click="toggleControls" :disabled="!renderer || !currentItemInfo">
        {{ isControlsEnabled ? '禁用360°查看' : '启用360°查看' }}
      </button>
      <button @click="toggleHandTracking" :disabled="!renderer || !currentItemInfo">
        {{ isHandTrackingEnabled ? '禁用手掌跟踪' : '启用手掌跟踪' }}
      </button>
      <div class="fps-counter">FPS: {{ fps }}</div>
    </div>

    <!-- 360度手动控制面板 -->
    <div v-if="isControlsEnabled && currentItemInfo" class="manual-controls">
      <div class="control-section">
        <h4>旋转控制</h4>
        <div class="control-row">
          <button 
            @mousedown="startRotateLeft" 
            @mouseup="stopRotate" 
            @mouseleave="stopRotate"
            @touchstart="startRotateLeft"
            @touchend="stopRotate"
            class="control-btn">← 左转</button>
          <button 
            @mousedown="startRotateRight" 
            @mouseup="stopRotate" 
            @mouseleave="stopRotate"
            @touchstart="startRotateRight"
            @touchend="stopRotate"
            class="control-btn">右转 →</button>
        </div>
        <div class="control-row">
          <button 
            @mousedown="startRotateUp" 
            @mouseup="stopRotate" 
            @mouseleave="stopRotate"
            @touchstart="startRotateUp"
            @touchend="stopRotate"
            class="control-btn">↑ 上转</button>
          <button 
            @mousedown="startRotateDown" 
            @mouseup="stopRotate" 
            @mouseleave="stopRotate"
            @touchstart="startRotateDown"
            @touchend="stopRotate"
            class="control-btn">下转 ↓</button>
        </div>
      </div>
      
      <div class="control-section">
        <h4>缩放控制</h4>
        <div class="control-row">
          <button 
            @mousedown="startZoomIn" 
            @mouseup="stopZoom" 
            @mouseleave="stopZoom"
            @touchstart="startZoomIn"
            @touchend="stopZoom"
            class="control-btn">🔍+ 放大</button>
          <button 
            @mousedown="startZoomOut" 
            @mouseup="stopZoom" 
            @mouseleave="stopZoom"
            @touchstart="startZoomOut"
            @touchend="stopZoom"
            class="control-btn">🔍- 缩小</button>
        </div>
      </div>
    </div>
    
    <!-- 简化的物品库面板 -->
    <div v-if="showItemLibrary" class="item-library-simple">
      <div class="library-header">
        <h3>选择物品</h3>
        <button @click="closeItemLibrary" class="close-btn">×</button>
      </div>
      
      <div class="items-grid-simple">
        <div 
          v-for="item in allItems" 
          :key="item.info.id"
          @click="selectItem(item.info.id)"
          :class="{ active: currentItemInfo?.id === item.info.id }"
          class="item-card-simple"
        >
          <div class="item-icon">{{ item.info.icon }}</div>
          <div class="item-name">{{ item.info.name }}</div>
        </div>
      </div>
    </div>
    

    <!-- 调试信息 -->
    <div class="debug-info">
      <p>摄像头状态: {{ isCameraActive ? '已启动' : '未启动' }}</p>
      <p>3D渲染器: {{ renderer ? '已初始化' : '未初始化' }}</p>
      <p>当前物品: {{ currentItemInfo?.name || '无' }}</p>
      <p>360°查看: {{ isControlsEnabled ? '已启用' : '已禁用' }}</p>
            <p>手掌跟踪: {{ isHandTrackingEnabled ? '已启用' : '已禁用' }}</p>
            <p>手掌检测: {{ isHandDetected ? '检测到' : '未检测到' }}</p>
            <p>手掌位置: X:{{ handPosition.x.toFixed(2) }} Y:{{ handPosition.y.toFixed(2) }} Z:{{ handPosition.z.toFixed(2) }}</p>
            
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { SimpleRenderer } from '../utils/SimpleRenderer'
import { ItemInfo } from '../utils/ItemLibrary'
import VConsole from 'vconsole'

// 扩展Window接口以支持vConsole
declare global {
  interface Window {
    vConsole?: VConsole
  }
}

// 响应式数据
const videoRef = ref<HTMLVideoElement>()
const canvasRef = ref<HTMLCanvasElement>()
const isLoading = ref(true)
const loadingMessage = ref('正在初始化...')
const isCameraActive = ref(false)
const fps = ref(0)
const currentItemInfo = ref<ItemInfo | null>(null)
const showItemLibrary = ref(false)
const selectedCategory = ref<string>('全部')
const categories = ref<string[]>(['全部'])
const allItems = ref<any[]>([])
const isControlsEnabled = ref(true) // 默认启用360查看
const isHandTrackingEnabled = ref(false)
const handPosition = ref({ x: 0, y: 0, z: 0 })
const isHandDetected = ref(false)

// 实例
let renderer: SimpleRenderer | null = null
let currentCameraMode: 'user' | 'environment' = 'environment'
let handDetectionInterval: number | null = null

// 长按控制
let rotateInterval: number | null = null
let currentRotateDirection: string | null = null
let zoomInterval: number | null = null
let currentZoomDirection: string | null = null

// 计算属性
const filteredItems = computed(() => {
  if (selectedCategory.value === '全部') {
    return allItems.value
  }
  return allItems.value.filter(item => item.info.category === selectedCategory.value)
})

// 初始化
onMounted(async () => {
  // 初始化vConsole（仅在开发环境或移动设备上）
  if (process.env.NODE_ENV === 'development' || /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
    new VConsole({
      theme: 'light',
      defaultPlugins: ['system', 'network', 'element', 'storage'],
      maxLogNumber: 1000,
      onReady: function () {
        console.log('vConsole已启动')
      }
    })
  }

  try {
    await initializeAR()
  } catch (error) {
    console.error('初始化失败:', error)
    loadingMessage.value = '初始化失败，请刷新页面重试'
  }
})

onUnmounted(() => {
  cleanup()
})

// 初始化AR系统
async function initializeAR() {
  loadingMessage.value = '正在初始化3D渲染器...'
  
  // 初始化3D渲染器
  if (canvasRef.value) {
    renderer = new SimpleRenderer(canvasRef.value)
    await renderer.initialize()
    
    // 设置FPS更新回调
    renderer.setFPSUpdateCallback((newFps) => {
      fps.value = newFps
    })
    
    // 获取物品信息
    allItems.value = renderer.getAllItems()
    categories.value = ['全部', ...renderer.getCategories()]
    // 不设置默认物品，让用户主动选择
  }
  
  isLoading.value = false
  
  // 默认启动摄像头
  try {
    await startCamera()
    console.log('摄像头已默认启动')
  } catch (error) {
    console.error('默认启动摄像头失败:', error)
  }
}

// 切换摄像头
async function toggleCamera() {
  if (isCameraActive.value) {
    stopCamera()
  } else {
    await startCamera()
  }
}

// 启动摄像头
async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        facingMode: currentCameraMode
      }
    })
    
    if (videoRef.value) {
      videoRef.value.srcObject = stream
      isCameraActive.value = true
    }
  } catch (error) {
    console.error('无法访问摄像头:', error)
    alert('无法访问摄像头，请检查权限设置')
  }
}

// 切换摄像头
async function switchCamera() {
  if (!isCameraActive.value) return
  
  // 停止当前摄像头
  stopCamera()
  
  // 切换摄像头模式
  currentCameraMode = currentCameraMode === 'user' ? 'environment' : 'user'
  
  // 重新启动摄像头
  await startCamera()
}

// 停止摄像头
function stopCamera() {
  if (videoRef.value && videoRef.value.srcObject) {
    const stream = videoRef.value.srcObject as MediaStream
    stream.getTracks().forEach(track => track.stop())
    videoRef.value.srcObject = null
    isCameraActive.value = false
  }
}

// 切换物品库显示
function toggleItemLibrary() {
  showItemLibrary.value = !showItemLibrary.value
}

// 关闭物品库
function closeItemLibrary() {
  showItemLibrary.value = false
}

// 选择物品
function selectItem(itemId: string) {
  if (renderer && renderer.switchItem(itemId)) {
    currentItemInfo.value = renderer.getCurrentItemInfo()
    closeItemLibrary()
  }
}

// 重置旋转
function resetRotation() {
  if (renderer) {
    renderer.resetRotation()
  }
}

// 切换手掌跟踪
async function toggleHandTracking() {
  isHandTrackingEnabled.value = !isHandTrackingEnabled.value
  if (renderer) {
    await renderer.enableHandTracking(isHandTrackingEnabled.value, (pos, detected) => {
      handPosition.value = pos
      isHandDetected.value = detected
    })
    
    if (isHandTrackingEnabled.value) {
      // 启用手掌检测循环
      startHandDetection()
    } else {
      // 停止手掌检测循环
      stopHandDetection()
    }
  }
}

// 移除vConsole手动控制，因为已经默认启用

// 启用手掌检测循环
function startHandDetection() {
  if (handDetectionInterval) {
    clearInterval(handDetectionInterval)
  }
  
  handDetectionInterval = setInterval(async () => {
    if (renderer && videoRef.value && isHandTrackingEnabled.value) {
      await renderer.detectHands(videoRef.value)
    }
  }, 100) // 每100ms检测一次
}

// 停止手掌检测循环
function stopHandDetection() {
  if (handDetectionInterval) {
    clearInterval(handDetectionInterval)
    handDetectionInterval = null
  }
}

// 切换360度查看控制
function toggleControls() {
  if (renderer) {
    isControlsEnabled.value = !isControlsEnabled.value
    renderer.enableControls(isControlsEnabled.value)
    console.log('360度查看已', isControlsEnabled.value ? '启用' : '禁用')
  }
}

// 手动旋转控制 - 长按支持
function startRotateLeft() {
  currentRotateDirection = 'left'
  startContinuousRotate()
}

function startRotateRight() {
  currentRotateDirection = 'right'
  startContinuousRotate()
}

function startRotateUp() {
  currentRotateDirection = 'up'
  startContinuousRotate()
}

function startRotateDown() {
  currentRotateDirection = 'down'
  startContinuousRotate()
}

function startContinuousRotate() {
  if (rotateInterval) {
    clearInterval(rotateInterval)
  }
  
  // 立即执行一次
  executeRotate()
  
  // 然后每50ms执行一次
  rotateInterval = setInterval(executeRotate, 50)
}

function executeRotate() {
  if (!renderer || !currentRotateDirection) return
  
  switch (currentRotateDirection) {
    case 'left':
      renderer.rotateLeft()
      break
    case 'right':
      renderer.rotateRight()
      break
    case 'up':
      renderer.rotateUp()
      break
    case 'down':
      renderer.rotateDown()
      break
  }
}

function stopRotate() {
  if (rotateInterval) {
    clearInterval(rotateInterval)
    rotateInterval = null
  }
  currentRotateDirection = null
}

// 手动缩放控制 - 长按支持
function startZoomIn() {
  currentZoomDirection = 'in'
  startContinuousZoom()
}

function startZoomOut() {
  currentZoomDirection = 'out'
  startContinuousZoom()
}

function startContinuousZoom() {
  if (zoomInterval) {
    clearInterval(zoomInterval)
  }
  
  // 立即执行一次
  executeZoom()
  
  // 然后每100ms执行一次（比旋转慢一些，避免缩放过快）
  zoomInterval = setInterval(executeZoom, 100)
}

function executeZoom() {
  if (!renderer || !currentZoomDirection) return
  
  switch (currentZoomDirection) {
    case 'in':
      renderer.zoomIn()
      break
    case 'out':
      renderer.zoomOut()
      break
  }
}

function stopZoom() {
  if (zoomInterval) {
    clearInterval(zoomInterval)
    zoomInterval = null
  }
  currentZoomDirection = null
}

// 测试触摸控制

// 清理资源
function cleanup() {
  // 停止手掌检测
  stopHandDetection()
  
  // 清理长按控制
  if (rotateInterval) {
    clearInterval(rotateInterval)
  }
  if (zoomInterval) {
    clearInterval(zoomInterval)
  }
  
  stopCamera()
  
  if (renderer) {
    // renderer.dispose()
  }
}
</script>

<style scoped>
.ar-container {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}

.video-stream {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  /* 移除镜像翻转，保持自然方向 */
}

.ar-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.loading-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: white;
  z-index: 1000;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 3px solid rgba(255, 255, 255, 0.3);
  border-top: 3px solid white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 20px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.control-panel {
  position: absolute;
  top: 20px;
  left: 20px;
  z-index: 100;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.control-panel button {
  padding: 10px 15px;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.3s;
}

.control-panel button:hover:not(:disabled) {
  background: rgba(0, 0, 0, 0.9);
}

.control-panel button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.fps-counter {
  color: white;
  background: rgba(0, 0, 0, 0.7);
  padding: 5px 10px;
  border-radius: 5px;
  font-size: 12px;
}

.debug-btn {
  background: rgba(255, 165, 0, 0.8);
  color: white;
  border: none;
  border-radius: 5px;
  padding: 10px 15px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.3s;
}

.debug-btn:hover {
  background: rgba(255, 165, 0, 1.0);
}

/* 手动控制面板样式 */
.manual-controls {
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(0, 0, 0, 0.8);
  border-radius: 10px;
  padding: 15px;
  color: white;
  z-index: 1000;
  min-width: 200px;
}

.control-section {
  margin-bottom: 15px;
}

.control-section h4 {
  margin: 0 0 10px 0;
  font-size: 14px;
  color: #87ceeb;
}

.control-row {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.control-btn {
  flex: 1;
  padding: 8px 12px;
  background: rgba(135, 206, 235, 0.8);
  color: white;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 12px;
  transition: background 0.3s;
}

.control-btn:hover {
  background: rgba(135, 206, 235, 1.0);
}

.control-btn:active {
  background: rgba(135, 206, 235, 0.6);
}

/* 简化的物品库样式 */
.item-library-simple {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(0, 0, 0, 0.95);
  color: white;
  border-radius: 12px;
  padding: 20px;
  z-index: 1000;
  max-width: 90vw;
  max-height: 80vh;
  overflow-y: auto;
  backdrop-filter: blur(10px);
}

.library-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.library-header h3 {
  margin: 0;
  font-size: 18px;
}

.close-btn {
  background: none;
  border: none;
  color: white;
  font-size: 24px;
  cursor: pointer;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  transition: background 0.3s;
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.1);
}

.items-grid-simple {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 15px;
}

.item-card-simple {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 15px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  border: 2px solid transparent;
}

.item-card-simple:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: translateY(-2px);
}

.item-card-simple.active {
  border-color: #007bff;
  background: rgba(0, 123, 255, 0.2);
}

.item-icon {
  font-size: 28px;
  margin-bottom: 8px;
}

.item-name {
  font-size: 12px;
  font-weight: bold;
}


.debug-info {
  position: absolute;
  bottom: 20px;
  left: 20px;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 10px;
  border-radius: 5px;
  font-size: 12px;
  z-index: 100;
}

.debug-info p {
  margin: 0 0 5px 0;
}


</style>

