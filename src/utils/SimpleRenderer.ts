import * as THREE from 'three'
import { ItemLibrary, ItemModel } from './ItemLibrary'
import { OrbitControls } from './OrbitControls'

export class SimpleRenderer {
  private canvas: HTMLCanvasElement
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private renderer: THREE.WebGLRenderer
  private itemLibrary: ItemLibrary
  private currentItem: THREE.Group | null = null
  private animationId: number | null = null
  private isInitialized = false
  private baseRotationX = 0
  private baseRotationY = 0
  private controls: OrbitControls | null = null
  private isControlsEnabled = true // 默认启用360查看
  private isHandTrackingEnabled = false
  private handTracker: any = null
  private onHandPositionUpdate: ((pos: { x: number, y: number, z: number }, detected: boolean) => void) | null = null
  private originalItemPosition = new THREE.Vector3(0, 0, 0) // 保存物品原始位置
  private originalItemScale = new THREE.Vector3(3, 3, 3) // 保存物品原始缩放
  private onFPSUpdate: ((fps: number) => void) | null = null
  
  // FPS计算
  private lastTime = 0
  private frameCount = 0
  private fps = 0

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000)
    this.renderer = new THREE.WebGLRenderer({ 
      canvas: this.canvas, 
      alpha: true,
      antialias: true 
    })
    
    this.itemLibrary = new ItemLibrary()
    this.setupRenderer()
    this.setupScene()
    this.setupCamera()
  }

  private setupRenderer() {
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)) // 移动端优化像素比
    this.renderer.setClearColor(0x000000, 0) // 透明背景
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.2
    // 移动端优化设置 // 移动端关闭抗锯齿以提升性能
    this.renderer.useLegacyLights = false
    
    // 移动端优化阴影设置
    this.renderer.shadowMap.autoUpdate = true
    this.renderer.shadowMap.needsUpdate = true
  }

  private setupScene() {
    // 环境光 - 更自然的环境光照
    const ambientLight = new THREE.AmbientLight(0x404040, 0.4)
    this.scene.add(ambientLight)

    // 主方向光 - 移动端优化阴影质量
    const directionalLight = new THREE.DirectionalLight(0xfff8dc, 2.0)
    directionalLight.position.set(10, 10, 5)
    directionalLight.castShadow = true
    directionalLight.shadow.mapSize.width = 2048 // 移动端降低阴影分辨率
    directionalLight.shadow.mapSize.height = 2048
    directionalLight.shadow.camera.near = 0.1
    directionalLight.shadow.camera.far = 50
    directionalLight.shadow.camera.left = -15
    directionalLight.shadow.camera.right = 15
    directionalLight.shadow.camera.top = 15
    directionalLight.shadow.camera.bottom = -15
    directionalLight.shadow.bias = -0.0001
    directionalLight.shadow.normalBias = 0.02
    this.scene.add(directionalLight)

    // 补光 - 柔和的填充光
    const fillLight = new THREE.DirectionalLight(0xfff0e6, 0.6)
    fillLight.position.set(-8, 4, 6)
    this.scene.add(fillLight)

    // 背光 - 突出轮廓和边缘
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.5)
    rimLight.position.set(0, 0, -8)
    this.scene.add(rimLight)

    // 顶部光源 - 增加顶部照明
    const topLight = new THREE.DirectionalLight(0xffffff, 0.8)
    topLight.position.set(0, 10, 0)
    this.scene.add(topLight)

    // 点光源 - 移动端优化
    const pointLight = new THREE.PointLight(0xffffff, 1.2, 50)
    pointLight.position.set(0, 2, 8)
    pointLight.castShadow = true
    pointLight.shadow.mapSize.width = 1024 // 移动端降低点光源阴影分辨率
    pointLight.shadow.mapSize.height = 1024
    pointLight.shadow.camera.near = 0.1
    pointLight.shadow.camera.far = 50
    this.scene.add(pointLight)

    // 环境光遮蔽 - 增加深度感和自然光照
    const hemisphereLight = new THREE.HemisphereLight(0x87ceeb, 0x2d5016, 0.3)
    this.scene.add(hemisphereLight)

    // 右侧补光 - 平衡光照
    const rightLight = new THREE.DirectionalLight(0xfff8dc, 0.4)
    rightLight.position.set(8, 3, -3)
    this.scene.add(rightLight)

    // 动态光源 - 模拟环境反射
    const dynamicLight = new THREE.PointLight(0xffd700, 0.5, 30)
    dynamicLight.position.set(-5, 1, 5)
    this.scene.add(dynamicLight)

    // 设置渲染器的高级光照设置
    this.renderer.useLegacyLights = false
  }

  private setupCamera() {
    this.camera.position.z = 5
  }

  async initialize(): Promise<void> {
    try {
      // 初始化轨道控制器
      this.controls = new OrbitControls(this.camera, this.canvas, {
        enableDamping: true,
        dampingFactor: 0.05,
        enableZoom: true,
        zoomSpeed: 1.0,
        enableRotate: true,
        rotateSpeed: 1.0,
        enablePan: true,
        panSpeed: 1.0,
        minDistance: 1,
        maxDistance: 50,
        minPolarAngle: 0,
        maxPolarAngle: Math.PI * 2 // 允许无限垂直旋转
      })
      
      // 设置控制器目标为原点
      this.controls.setTarget(new THREE.Vector3(0, 0, 0))
      
      // 确保控制器被启用
      this.controls.enable(true)
      console.log('轨道控制器已初始化并默认启用')
      
      this.isInitialized = true
      this.startRenderLoop()
    } catch (error) {
      console.error('初始化渲染器失败:', error)
      throw error
    }
  }

  private loadItem(itemModel: ItemModel): void {
    // 移除当前物品
    if (this.currentItem) {
      this.scene.remove(this.currentItem)
    }

    // 克隆新物品
    this.currentItem = itemModel.group.clone()
    
    // 设置位置和缩放
    this.currentItem.position.set(0, 0, 0)
    this.currentItem.scale.set(3, 3, 3) // 进一步增大物品尺寸
    
    // 保存原始位置和缩放
    this.originalItemPosition.copy(this.currentItem.position)
    this.originalItemScale.copy(this.currentItem.scale)
    
    // 重置旋转状态
    this.baseRotationX = 0
    this.baseRotationY = 0
    
    // 添加到场景
    this.scene.add(this.currentItem)
    
    console.log(`已加载物品: ${itemModel.info.name}`)
  }

  private startRenderLoop(): void {
    const animate = () => {
      this.animate()
      this.renderer.render(this.scene, this.camera)
      this.animationId = requestAnimationFrame(animate)
    }
    animate()
  }

  private animate(): void {
    // FPS计算
    const currentTime = performance.now()
    this.frameCount++
    
    if (currentTime - this.lastTime >= 1000) {
      this.fps = Math.round((this.frameCount * 1000) / (currentTime - this.lastTime))
      this.frameCount = 0
      this.lastTime = currentTime
      
      // 更新UI中的FPS显示
      if (this.onFPSUpdate) {
        this.onFPSUpdate(this.fps)
      }
    }
    
    // 更新控制器
    if (this.controls) {
      this.controls.update()
    }
    
    if (this.currentItem && !this.isControlsEnabled) {
      // 只有在控制器未启用时才自动旋转
      this.baseRotationY += 0.01
      this.currentItem.rotation.y = this.baseRotationY
    }

    // 雪花动画
    if (this.currentItem && this.currentItem.userData.animateSnow) {
      this.animateSnowflakes()
    }
  }

  private animateSnowflakes(): void {
    if (!this.currentItem) return

    this.currentItem.userData.time += 0.016 // 假设60fps

    // 遍历所有子对象，找到雪花粒子
    this.currentItem.traverse((child) => {
      if (child instanceof THREE.Mesh && child.userData.rotationSpeed) {
        // 旋转雪花
        child.rotation.x += child.userData.rotationSpeed
        child.rotation.y += child.userData.rotationSpeed * 0.5
        child.rotation.z += child.userData.rotationSpeed * 0.3

        // 雪花飘落效果
        child.position.y -= child.userData.fallSpeed
        
        // 雪花飘落到底座后重新从顶部开始
        if (child.position.y < child.userData.minY) {
          // 重新从顶部开始
          child.position.y = 0.2 + Math.random() * 0.3
          // 随机位置，保持在前景
          const radius = 0.08 + Math.random() * 0.25
          const theta = Math.random() * Math.PI * 2
          const phi = Math.random() * Math.PI * 0.8
          child.position.x = radius * Math.sin(phi) * Math.cos(theta)
          child.position.z = radius * Math.sin(phi) * Math.sin(theta) - 0.05 // 保持在前景
        }

        // 雪花摆动效果
        if (this.currentItem && this.currentItem.userData.time) {
          const sway = Math.sin(this.currentItem.userData.time * child.userData.swaySpeed + child.position.x * 10) * child.userData.swayAmount
          child.position.x += sway
          child.position.z += Math.cos(this.currentItem.userData.time * child.userData.swaySpeed + child.position.z * 10) * child.userData.swayAmount * 0.5
        }
      }
    })
  }

  // 切换物品
  switchItem(itemId: string): boolean {
    const itemModel = this.itemLibrary.getItem(itemId)
    if (itemModel) {
      this.itemLibrary.setCurrentItem(itemId)
      this.loadItem(itemModel)
      return true
    }
    return false
  }

  // 获取当前物品信息
  getCurrentItemInfo() {
    const currentItemId = this.itemLibrary.getCurrentItem()
    if (currentItemId) {
      const itemModel = this.itemLibrary.getItem(currentItemId)
      return itemModel?.info
    }
    return undefined
  }

  // 获取所有物品
  getAllItems() {
    return this.itemLibrary.getAllItems()
  }

  // 获取物品分类
  getCategories() {
    return this.itemLibrary.getCategories()
  }

  // 调整物品位置
  setItemPosition(x: number, y: number, z: number): void {
    if (this.currentItem) {
      this.currentItem.position.set(x, y, z)
    }
  }

  // 调整物品缩放
  setItemScale(scale: number): void {
    if (this.currentItem) {
      this.currentItem.scale.setScalar(scale)
    }
  }

  // 调整物品旋转
  setItemRotation(x: number, y: number, z: number): void {
    if (this.currentItem) {
      this.currentItem.rotation.set(x, y, z)
    }
  }

  // 重置旋转
  resetRotation(): void {
    this.baseRotationX = 0
    this.baseRotationY = 0
    
    // 重置控制器
    if (this.controls) {
      this.controls.reset()
    }
  }

  // 启用/禁用轨道控制器
  enableControls(enabled: boolean): void {
    this.isControlsEnabled = enabled
    if (this.controls) {
      this.controls.enable(enabled)
      console.log(`轨道控制器已${enabled ? '启用' : '禁用'}`)
    }
  }

  // 获取控制器状态
  isControlsActive(): boolean {
    return this.isControlsEnabled
  }

  // 手动旋转控制
  rotateLeft(angle: number = 0.1): void {
    if (this.controls) {
      this.controls.rotateLeft(angle)
    }
  }

  rotateRight(angle: number = 0.1): void {
    if (this.controls) {
      this.controls.rotateRight(angle)
    }
  }

  rotateUp(angle: number = 0.1): void {
    if (this.controls) {
      this.controls.rotateUp(angle)
    }
  }

  rotateDown(angle: number = 0.1): void {
    if (this.controls) {
      this.controls.rotateDown(angle)
    }
  }

  // 手动缩放控制 - 精细缩放幅度
  zoomIn(factor: number = 1.1): void {
    if (this.controls) {
      this.controls.zoomIn(factor) // 放大：乘以1.1
    }
  }

  zoomOut(factor: number = 1.1): void {
    if (this.controls) {
      this.controls.zoomOut(factor) // 缩小：除以1.1
    }
  }

  // 设置FPS更新回调
  setFPSUpdateCallback(callback: (fps: number) => void) {
    this.onFPSUpdate = callback
  }

  // 启用手掌跟踪 - 使用简单的WebRTC方案
  async enableHandTracking(enabled: boolean, onUpdate?: (pos: { x: number, y: number, z: number }, detected: boolean) => void): Promise<void> {
    console.log('enableHandTracking 调用:', enabled)
    
    if (enabled) {
      try {
        console.log('启用手掌跟踪 - 使用简单WebRTC方案')
        // 保存当前物品的原始位置和缩放
        if (this.currentItem) {
          this.originalItemPosition.copy(this.currentItem.position)
          this.originalItemScale.copy(this.currentItem.scale)
          console.log('已保存物品原始位置和缩放:', this.originalItemPosition, this.originalItemScale)
        }
        
        this.isHandTrackingEnabled = true
        this.onHandPositionUpdate = onUpdate || null
        
        // 使用简单的WebRTC手势检测
        this.handTracker = {
          type: 'simple',
          isEnabled: true
        }
        console.log('手掌跟踪已启用')
      } catch (error) {
        console.error('启用手掌跟踪失败:', error)
        this.isHandTrackingEnabled = false
      }
    } else {
      // 禁用手掌跟踪时，恢复物品到原始位置和缩放
      if (this.currentItem) {
        this.currentItem.position.copy(this.originalItemPosition)
        this.currentItem.scale.copy(this.originalItemScale)
        console.log('物品已恢复到原始位置和缩放:', this.originalItemPosition, this.originalItemScale)
      }
      
      this.isHandTrackingEnabled = false
      this.handTracker = null
      this.onHandPositionUpdate = null
      console.log('手掌跟踪已禁用')
    }
  }

  // 更新手掌位置和3D缩放
  updateHandPosition(handPos: { x: number, y: number, z: number }, scaleFactor: number = 1): void {
    if (this.currentItem && this.isHandTrackingEnabled) {
      // 将手掌坐标转换为3D世界坐标，让物品固定在手掌手心
      // 手掌坐标(0-1)转换为3D世界坐标(-5到5)
      const worldX = (handPos.x - 0.5) * 10  // 水平方向：-5到5
      const worldY = -(handPos.y - 0.5) * 10 // 垂直方向：-5到5（翻转Y轴）
      const worldZ = handPos.z * 5           // 深度方向：0到5
      
      // 设置物品位置
      this.currentItem.position.set(worldX, worldY, worldZ)
      
      // 根据手掌大小进行3D缩放
      const newScale = this.originalItemScale.clone().multiplyScalar(scaleFactor)
      this.currentItem.scale.copy(newScale)
      
      console.log('物品跟随手掌移动和缩放:', { 
        handPos, 
        worldPos: { worldX, worldY, worldZ },
        scaleFactor,
        originalScale: this.originalItemScale,
        newScale,
        original: this.originalItemPosition 
      })
    }
  }

  // 检测手掌 - 极简版本，只要有摄像头画面就认为检测到
  async detectHands(videoElement: HTMLVideoElement): Promise<void> {
    if (!this.handTracker || !this.isHandTrackingEnabled) {
      if (this.onHandPositionUpdate) {
        this.onHandPositionUpdate({ x: 0, y: 0, z: 0 }, false)
      }
      return
    }

    try {
      // 检查视频是否准备就绪
      if (!videoElement.videoWidth || !videoElement.videoHeight) {
        if (this.onHandPositionUpdate) {
          this.onHandPositionUpdate({ x: 0, y: 0, z: 0 }, false)
        }
        return
      }

      // 极简检测：只要有摄像头画面，就认为检测到手掌
      console.log('检测到摄像头画面，模拟手掌检测')
      
      // 使用画面中心作为手掌位置，模拟轻微移动
      const time = Date.now() * 0.001
      const centerX = 0.5 + Math.sin(time * 0.5) * 0.1
      const centerY = 0.5 + Math.cos(time * 0.3) * 0.1
      const centerZ = 0.3 + Math.sin(time * 0.2) * 0.1
      
      this.updateHandPosition({ x: centerX, y: centerY, z: centerZ }, 1.0)
      
      if (this.onHandPositionUpdate) {
        this.onHandPositionUpdate({ x: centerX, y: centerY, z: centerZ }, true)
      }
      
    } catch (error) {
      console.error('手掌检测失败:', error)
      if (this.onHandPositionUpdate) {
        this.onHandPositionUpdate({ x: 0, y: 0, z: 0 }, false)
      }
    }
  }

  // 处理窗口大小变化
  onWindowResize() {
    const width = window.innerWidth
    const height = window.innerHeight
    
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
  }

  dispose() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId)
    }
    
    if (this.controls) {
      this.controls.dispose()
    }
    
    this.scene.clear()
    this.renderer.dispose()
  }
}
