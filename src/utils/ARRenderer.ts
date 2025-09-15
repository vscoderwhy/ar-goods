import * as THREE from 'three'
import { HandPosition, HandRotation, HandScale } from './HandTracker'

export class ARRenderer {
  private canvas: HTMLCanvasElement
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private renderer: THREE.WebGLRenderer
  private bracelet: THREE.Group | null = null
  private animationId: number | null = null
  private isInitialized = false

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000)
    this.renderer = new THREE.WebGLRenderer({ 
      canvas: this.canvas, 
      alpha: true,
      antialias: true 
    })
    
    this.setupRenderer()
    this.setupScene()
    this.setupCamera()
  }

  private setupRenderer() {
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.setPixelRatio(window.devicePixelRatio)
    this.renderer.setClearColor(0x000000, 0) // 透明背景
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
  }

  private setupScene() {
    // 添加环境光（更柔和）
    const ambientLight = new THREE.AmbientLight(0x404040, 0.4)
    this.scene.add(ambientLight)

    // 添加主方向光
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0)
    directionalLight.position.set(5, 5, 5)
    directionalLight.castShadow = true
    directionalLight.shadow.mapSize.width = 4096
    directionalLight.shadow.mapSize.height = 4096
    directionalLight.shadow.camera.near = 0.1
    directionalLight.shadow.camera.far = 50
    directionalLight.shadow.camera.left = -10
    directionalLight.shadow.camera.right = 10
    directionalLight.shadow.camera.top = 10
    directionalLight.shadow.camera.bottom = -10
    this.scene.add(directionalLight)

    // 添加黄金色点光源
    const goldLight = new THREE.PointLight(0xffd700, 0.8, 50)
    goldLight.position.set(0, 0, 5)
    this.scene.add(goldLight)

    // 添加补光
    const fillLight = new THREE.DirectionalLight(0xfff8dc, 0.3)
    fillLight.position.set(-5, -5, 5)
    this.scene.add(fillLight)

    // 添加边缘光
    const rimLight = new THREE.DirectionalLight(0xffed4e, 0.2)
    rimLight.position.set(0, 0, -5)
    this.scene.add(rimLight)
  }

  private setupCamera() {
    this.camera.position.z = 5
  }

  async initialize(): Promise<void> {
    try {
      await this.createGoldenBracelet()
      this.isInitialized = true
    } catch (error) {
      console.error('初始化3D渲染器失败:', error)
      throw error
    }
  }

  private async createGoldenBracelet(): Promise<void> {
    const braceletGroup = new THREE.Group()
    
    // 创建主手镯环（更精细的几何体）
    const mainGeometry = new THREE.TorusGeometry(0.6, 0.08, 32, 100)
    const mainMaterial = new THREE.MeshPhongMaterial({
      color: 0xffd700, // 金色
      shininess: 120,
      specular: 0xffd700,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide
    })
    
    const mainBracelet = new THREE.Mesh(mainGeometry, mainMaterial)
    mainBracelet.castShadow = true
    mainBracelet.receiveShadow = true
    braceletGroup.add(mainBracelet)

    // 创建内环（增加厚度感）
    const innerGeometry = new THREE.TorusGeometry(0.6, 0.04, 32, 100)
    const innerMaterial = new THREE.MeshPhongMaterial({
      color: 0xffed4e, // 更亮的金色
      shininess: 150,
      specular: 0xffffff
    })
    
    const innerBracelet = new THREE.Mesh(innerGeometry, innerMaterial)
    innerBracelet.position.z = 0.06
    braceletGroup.add(innerBracelet)

    // 创建外环装饰
    const outerGeometry = new THREE.TorusGeometry(0.6, 0.03, 32, 100)
    const outerMaterial = new THREE.MeshPhongMaterial({
      color: 0xffb347, // 橙金色
      shininess: 100
    })
    
    const outerBracelet = new THREE.Mesh(outerGeometry, outerMaterial)
    outerBracelet.position.z = -0.06
    braceletGroup.add(outerBracelet)

    // 添加精细的纹理装饰
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2
      
      // 创建装饰凹槽
      const grooveGeometry = new THREE.TorusGeometry(0.6, 0.02, 16, 50)
      const grooveMaterial = new THREE.MeshPhongMaterial({
        color: 0xd4af37, // 深金色
        shininess: 80
      })
      
      const groove = new THREE.Mesh(grooveGeometry, grooveMaterial)
      groove.position.x = Math.cos(angle) * 0.6
      groove.position.y = Math.sin(angle) * 0.6
      groove.position.z = 0.1
      groove.rotation.z = angle
      braceletGroup.add(groove)
    }

    // 添加宝石装饰（更精细）
    const gemPositions = [0, Math.PI/3, Math.PI*2/3, Math.PI, Math.PI*4/3, Math.PI*5/3]
    
    gemPositions.forEach((angle, index) => {
      // 主宝石
      const gemGeometry = new THREE.SphereGeometry(0.04, 16, 16)
      const gemMaterial = new THREE.MeshPhongMaterial({
        color: index % 2 === 0 ? 0xff6b6b : 0x4ecdc4, // 红蓝宝石交替
        shininess: 300,
        specular: 0xffffff,
        transparent: true,
        opacity: 0.9
      })
      
      const gem = new THREE.Mesh(gemGeometry, gemMaterial)
      gem.position.x = Math.cos(angle) * 0.65
      gem.position.y = Math.sin(angle) * 0.65
      gem.position.z = 0.12
      braceletGroup.add(gem)

      // 宝石底座
      const baseGeometry = new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16)
      const baseMaterial = new THREE.MeshPhongMaterial({
        color: 0xffd700,
        shininess: 100
      })
      
      const base = new THREE.Mesh(baseGeometry, baseMaterial)
      base.position.x = Math.cos(angle) * 0.65
      base.position.y = Math.sin(angle) * 0.65
      base.position.z = 0.08
      base.rotation.z = angle
      braceletGroup.add(base)
    })

    // 添加光泽效果
    const highlightGeometry = new THREE.TorusGeometry(0.6, 0.01, 16, 100)
    const highlightMaterial = new THREE.MeshPhongMaterial({
      color: 0xffffff,
      shininess: 500,
      specular: 0xffffff,
      transparent: true,
      opacity: 0.3
    })
    
    const highlight = new THREE.Mesh(highlightGeometry, highlightMaterial)
    highlight.position.z = 0.15
    braceletGroup.add(highlight)

    // 设置初始位置和旋转
    braceletGroup.position.set(0, 0, -2)
    braceletGroup.scale.set(0.4, 0.4, 0.4) // 稍微增大
    braceletGroup.visible = true
    
    this.bracelet = braceletGroup
    this.scene.add(braceletGroup)

    console.log('精细手镯已创建并添加到场景')

    // 添加动画效果
    this.animateBracelet()
  }

  private animateBracelet() {
    if (!this.bracelet) return

    // 缓慢旋转效果
    this.bracelet.rotation.z += 0.005
    
    // 宝石闪烁效果
    this.bracelet.children.forEach((child, index) => {
      if (child instanceof THREE.Mesh && child.geometry instanceof THREE.SphereGeometry) {
        const material = child.material as THREE.MeshPhongMaterial
        const time = Date.now() * 0.001
        material.emissive.setHex(0xff6b6b).multiplyScalar(Math.sin(time + index) * 0.1 + 0.1)
      }
    })
  }

  render(handPosition: HandPosition, handRotation: HandRotation, handScale?: HandScale) {
    if (!this.isInitialized || !this.bracelet) return

    // 将2D手部位置转换为3D世界坐标
    const worldPosition = this.screenToWorld(handPosition)
    
    console.log('3D世界坐标:', worldPosition)
    
    // 更新手镯位置
    this.bracelet.position.copy(worldPosition)
    
    // 更新手镯旋转（更自然的倾斜效果）
    this.bracelet.rotation.x = handRotation.x * 0.8 + Math.PI * 0.1 // 添加自然倾斜
    this.bracelet.rotation.y = handRotation.y * 0.6
    this.bracelet.rotation.z = handRotation.z * 0.7

    // 更新手镯缩放（根据手腕大小）
    if (handScale) {
      const baseScale = 0.4
      this.bracelet.scale.setScalar(baseScale * handScale.width)
    }

    // 确保手镯可见
    this.bracelet.visible = true

    // 渲染场景
    this.renderer.render(this.scene, this.camera)
  }

  private screenToWorld(screenPos: HandPosition): THREE.Vector3 {
    // 将屏幕坐标转换为3D世界坐标
    // 归一化到 [-1, 1] 范围
    const normalizedX = (screenPos.x / window.innerWidth) * 2 - 1
    const normalizedY = -(screenPos.y / window.innerHeight) * 2 + 1
    
    // 转换为3D世界坐标，调整缩放和位置
    const worldX = normalizedX * 2 // 水平范围 [-2, 2]
    const worldY = normalizedY * 1.5 // 垂直范围 [-1.5, 1.5]
    const worldZ = -2 + screenPos.z * 0.1 // Z轴深度，负值表示朝向摄像头
    
    console.log(`屏幕坐标: (${screenPos.x}, ${screenPos.y}) -> 3D坐标: (${worldX}, ${worldY}, ${worldZ})`)
    
    return new THREE.Vector3(worldX, worldY, worldZ)
  }

  clear() {
    if (this.bracelet) {
      this.bracelet.visible = false
    }
    this.renderer.render(this.scene, this.camera)
  }

  show() {
    if (this.bracelet) {
      this.bracelet.visible = true
    }
  }

  hide() {
    if (this.bracelet) {
      this.bracelet.visible = false
    }
  }

  // 调整手镯大小
  setBraceletScale(scale: number) {
    if (this.bracelet) {
      this.bracelet.scale.setScalar(scale)
    }
  }

  // 更换手镯材质颜色
  setBraceletColor(color: number) {
    if (this.bracelet) {
      this.bracelet.children.forEach(child => {
        if (child instanceof THREE.Mesh) {
          const material = child.material as THREE.MeshPhongMaterial
          if (material.color) {
            material.color.setHex(color)
          }
        }
      })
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
    
    this.scene.clear()
    this.renderer.dispose()
  }
}

