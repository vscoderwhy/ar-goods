import * as THREE from 'three'

export interface OrbitControlsOptions {
  enableDamping?: boolean
  dampingFactor?: number
  enableZoom?: boolean
  zoomSpeed?: number
  enableRotate?: boolean
  rotateSpeed?: number
  enablePan?: boolean
  panSpeed?: number
  minDistance?: number
  maxDistance?: number
  minPolarAngle?: number
  maxPolarAngle?: number
}

export class OrbitControls extends THREE.EventDispatcher {
  private camera: THREE.Camera
  private domElement: HTMLElement
  private target: THREE.Vector3
  private options: OrbitControlsOptions

  // 内部状态
  private spherical = new THREE.Spherical()
  private sphericalDelta = new THREE.Spherical()
  private scale = 1
  private panOffset = new THREE.Vector3()
  private zoomChanged = false
  private rotateStart = new THREE.Vector2()
  private rotateEnd = new THREE.Vector2()
  private rotateDelta = new THREE.Vector2()
  private panStart = new THREE.Vector2()
  private panEnd = new THREE.Vector2()
  private panDelta = new THREE.Vector2()
  private dollyStart = new THREE.Vector2()
  private dollyEnd = new THREE.Vector2()
  private dollyDelta = new THREE.Vector2()

  // 鼠标/触摸状态
  private state = {
    NONE: -1,
    ROTATE: 0,
    DOLLY: 1,
    PAN: 2,
    TOUCH_ROTATE: 3,
    TOUCH_PAN: 4,
    TOUCH_DOLLY_PAN: 5,
    TOUCH_DOLLY_ROTATE: 6
  }
  private currentState = this.state.NONE

  // 事件监听器引用
  private onMouseDownHandler: (event: MouseEvent) => void
  private onMouseMoveHandler: (event: MouseEvent) => void
  private onMouseUpHandler: (event: MouseEvent) => void
  private onMouseWheelHandler: (event: WheelEvent) => void
  private onTouchStartHandler: (event: TouchEvent) => void
  private onTouchMoveHandler: (event: TouchEvent) => void
  private onTouchEndHandler: (event: TouchEvent) => void
  private onContextMenuHandler: (event: Event) => void

  constructor(camera: THREE.Camera, domElement: HTMLElement, options: OrbitControlsOptions = {}) {
    super()
    this.camera = camera
    this.domElement = domElement
    this.target = new THREE.Vector3()
    
    this.options = {
      enableDamping: true,
      dampingFactor: 0.05,
      enableZoom: true,
      zoomSpeed: 1.0,
      enableRotate: true,
      rotateSpeed: 1.0,
      enablePan: true,
      panSpeed: 1.0,
      minDistance: 1,
      maxDistance: 100,
      minPolarAngle: 0,
      maxPolarAngle: Math.PI,
      ...options
    }

    // 初始化球面坐标
    this.update()
    this.addEventListeners()
  }

  private addEventListeners() {
    // 移除所有触摸和鼠标事件监听，改为手动控制
    console.log('OrbitControls: 已移除触摸和鼠标事件监听，改为手动控制模式')
  }

  private onMouseDown(event: MouseEvent) {
    event.preventDefault()
    
    if (event.button === 0) {
      // 左键 - 旋转
      this.rotateStart.set(event.clientX, event.clientY)
      this.currentState = this.state.ROTATE
    } else if (event.button === 1) {
      // 中键 - 缩放
      this.dollyStart.set(event.clientX, event.clientY)
      this.currentState = this.state.DOLLY
    } else if (event.button === 2) {
      // 右键 - 平移
      this.panStart.set(event.clientX, event.clientY)
      this.currentState = this.state.PAN
    }
  }

  private onMouseMove(event: MouseEvent) {
    if (this.currentState === this.state.NONE) return

    event.preventDefault()

    if (this.currentState === this.state.ROTATE) {
      this.rotateEnd.set(event.clientX, event.clientY)
      this.rotateDelta.subVectors(this.rotateEnd, this.rotateStart).multiplyScalar(this.options.rotateSpeed!)
      
      this.rotateLeft(2 * Math.PI * this.rotateDelta.x / this.domElement.clientHeight)
      this.rotateUp(2 * Math.PI * this.rotateDelta.y / this.domElement.clientHeight)
      
      this.rotateStart.copy(this.rotateEnd)
    } else if (this.currentState === this.state.DOLLY) {
      this.dollyEnd.set(event.clientX, event.clientY)
      this.dollyDelta.subVectors(this.dollyEnd, this.dollyStart)
      
      if (this.dollyDelta.y > 0) {
        this.dollyIn(this.getZoomScale())
      } else if (this.dollyDelta.y < 0) {
        this.dollyOut(this.getZoomScale())
      }
      
      this.dollyStart.copy(this.dollyEnd)
    } else if (this.currentState === this.state.PAN) {
      this.panEnd.set(event.clientX, event.clientY)
      this.panDelta.subVectors(this.panEnd, this.panStart).multiplyScalar(this.options.panSpeed!)
      this.pan(this.panDelta.x, this.panDelta.y)
      this.panStart.copy(this.panEnd)
    }
  }

  private onMouseUp() {
    this.currentState = this.state.NONE
  }

  private onMouseWheel(event: WheelEvent) {
    if (!this.options.enableZoom) return
    
    event.preventDefault()
    
    if (event.deltaY < 0) {
      this.dollyOut(this.getZoomScale())
    } else if (event.deltaY > 0) {
      this.dollyIn(this.getZoomScale())
    }
    
    this.update()
  }

  private onTouchStart(event: TouchEvent) {
    console.log('触摸开始:', event.touches.length, '个触摸点', '坐标:', event.touches[0]?.clientX, event.touches[0]?.clientY)
    event.preventDefault()
    event.stopPropagation()
    
    if (event.touches.length === 1) {
      this.rotateStart.set(event.touches[0].clientX, event.touches[0].clientY)
      this.currentState = this.state.TOUCH_ROTATE
      console.log('开始旋转模式，起始坐标:', this.rotateStart.x, this.rotateStart.y)
    } else if (event.touches.length === 2) {
      const dx = event.touches[0].clientX - event.touches[1].clientX
      const dy = event.touches[0].clientY - event.touches[1].clientY
      const distance = Math.sqrt(dx * dx + dy * dy)
      
      this.dollyStart.set(0, distance)
      this.currentState = this.state.TOUCH_DOLLY_PAN
      console.log('开始缩放模式，距离:', distance)
    }
  }

  private onTouchMove(event: TouchEvent) {
    if (this.currentState === this.state.NONE) return
    
    event.preventDefault()
    
    if (this.currentState === this.state.TOUCH_ROTATE) {
      this.rotateEnd.set(event.touches[0].clientX, event.touches[0].clientY)
      this.rotateDelta.subVectors(this.rotateEnd, this.rotateStart).multiplyScalar(this.options.rotateSpeed!)
      
      console.log('触摸移动 - 旋转增量:', this.rotateDelta.x, this.rotateDelta.y, '当前坐标:', this.rotateEnd.x, this.rotateEnd.y)
      
      this.rotateLeft(6 * Math.PI * this.rotateDelta.x / this.domElement.clientHeight)
      this.rotateUp(6 * Math.PI * this.rotateDelta.y / this.domElement.clientHeight)
      
      this.rotateStart.copy(this.rotateEnd)
    } else if (this.currentState === this.state.TOUCH_DOLLY_PAN) {
      const dx = event.touches[0].clientX - event.touches[1].clientX
      const dy = event.touches[0].clientY - event.touches[1].clientY
      const distance = Math.sqrt(dx * dx + dy * dy)
      
      this.dollyEnd.set(0, distance)
      this.dollyDelta.set(0, Math.pow(this.dollyEnd.y / this.dollyStart.y, this.options.zoomSpeed!))
      this.dollyOut(this.dollyDelta.y)
      this.dollyStart.copy(this.dollyEnd)
    }
  }

  private onTouchEnd(event: TouchEvent) {
    if (event.touches.length === 0) {
      // 所有触摸点都离开了
      this.currentState = this.state.NONE
    } else if (event.touches.length === 1) {
      // 从双点触摸变为单点触摸
      this.rotateStart.set(event.touches[0].clientX, event.touches[0].clientY)
      this.currentState = this.state.TOUCH_ROTATE
    }
  }

  private onContextMenu(event: Event) {
    event.preventDefault()
  }

  // 私有方法已移除，使用公共方法

  private panLeft(distance: number, objectMatrix: THREE.Matrix4) {
    const v = new THREE.Vector3()
    v.setFromMatrixColumn(objectMatrix, 0)
    v.multiplyScalar(-distance)
    this.panOffset.add(v)
  }

  private panUp(distance: number, objectMatrix: THREE.Matrix4) {
    const v = new THREE.Vector3()
    v.setFromMatrixColumn(objectMatrix, 1)
    v.multiplyScalar(distance)
    this.panOffset.add(v)
  }

  private pan(deltaX: number, deltaY: number) {
    const element = this.domElement
    
    if (this.camera instanceof THREE.PerspectiveCamera) {
      const position = this.camera.position
      this.spherical.setFromVector3(position)
      const offset = new THREE.Vector3()
      offset.copy(position).sub(this.target)
      let targetDistance = offset.length()
      
      targetDistance *= Math.tan((this.camera.fov / 2) * Math.PI / 180.0)
      
      this.panLeft(2 * deltaX * targetDistance / element.clientHeight, this.camera.matrix)
      this.panUp(2 * deltaY * targetDistance / element.clientHeight, this.camera.matrix)
    } else if (this.camera instanceof THREE.OrthographicCamera) {
      this.panLeft(deltaX * (this.camera.right - this.camera.left) / this.camera.zoom / element.clientWidth, this.camera.matrix)
      this.panUp(deltaY * (this.camera.top - this.camera.bottom) / this.camera.zoom / element.clientHeight, this.camera.matrix)
    }
  }

  private dollyIn(dollyScale: number) {
    if (this.camera instanceof THREE.PerspectiveCamera) {
      this.scale *= dollyScale  // 放大：乘以大于1的值
    } else if (this.camera instanceof THREE.OrthographicCamera) {
      this.camera.zoom = Math.max(this.options.minDistance!, Math.min(this.options.maxDistance!, this.camera.zoom * dollyScale))
      this.camera.updateProjectionMatrix()
      this.zoomChanged = true
    }
  }

  private dollyOut(dollyScale: number) {
    if (this.camera instanceof THREE.PerspectiveCamera) {
      this.scale /= dollyScale  // 缩小：除以大于1的值
    } else if (this.camera instanceof THREE.OrthographicCamera) {
      this.camera.zoom = Math.max(this.options.minDistance!, Math.min(this.options.maxDistance!, this.camera.zoom / dollyScale))
      this.camera.updateProjectionMatrix()
      this.zoomChanged = true
    }
  }

  private getZoomScale() {
    return Math.pow(0.95, this.options.zoomSpeed!)
  }

  public update() {
    const offset = new THREE.Vector3()
    const quat = new THREE.Quaternion().setFromUnitVectors(this.camera.up, new THREE.Vector3(0, 1, 0))
    const quatInverse = quat.clone().invert()

    const lastPosition = new THREE.Vector3()
    const lastQuaternion = new THREE.Quaternion()

    const position = this.camera.position

    offset.copy(position).sub(this.target)

    offset.applyQuaternion(quat)

    this.spherical.setFromVector3(offset)

    if (this.options.enableDamping) {
      this.spherical.theta += this.sphericalDelta.theta * this.options.dampingFactor!
      this.spherical.phi += this.sphericalDelta.phi * this.options.dampingFactor!
    } else {
      this.spherical.theta += this.sphericalDelta.theta
      this.spherical.phi += this.sphericalDelta.phi
    }

    // 移除角度限制，允许无限旋转
    // this.spherical.theta = Math.max(this.options.minPolarAngle!, Math.min(this.options.maxPolarAngle!, this.spherical.theta))
    // this.spherical.makeSafe() // 注释掉makeSafe，它会限制phi角度

    this.spherical.radius *= this.scale

    this.spherical.radius = Math.max(this.options.minDistance!, Math.min(this.options.maxDistance!, this.spherical.radius))

    this.target.add(this.panOffset)

    offset.setFromSpherical(this.spherical)
    offset.applyQuaternion(quatInverse)

    position.copy(this.target).add(offset)

    this.camera.lookAt(this.target)

    if (this.options.enableDamping) {
      this.sphericalDelta.theta *= (1 - this.options.dampingFactor!)
      this.sphericalDelta.phi *= (1 - this.options.dampingFactor!)
    } else {
      this.sphericalDelta.set(0, 0, 0)
    }

    this.scale = 1
    this.panOffset.set(0, 0, 0)

    // 检查是否有变化
    const hasChanged = lastPosition.distanceTo(this.camera.position) > 0 || lastQuaternion.angleTo(this.camera.quaternion) > 0

    lastPosition.copy(this.camera.position)
    lastQuaternion.copy(this.camera.quaternion)
  }

  // 公共方法
  public setTarget(target: THREE.Vector3) {
    this.target.copy(target)
    this.update()
  }

  public getTarget(): THREE.Vector3 {
    return this.target.clone()
  }

  public reset() {
    this.target.set(0, 0, 0)
    this.camera.position.set(0, 0, 5)
    this.spherical.set(5, 0, 0)
    this.update()
  }

  // 启用/禁用控制器
  enable(enabled: boolean): void {
    if (enabled) {
      console.log('OrbitControls 已启用')
    } else {
      console.log('OrbitControls 已禁用')
    }
  }

  // 手动旋转控制
  rotateLeft(angle: number): void {
    this.sphericalDelta.theta -= angle
    this.update()
  }

  rotateRight(angle: number): void {
    this.sphericalDelta.theta += angle
    this.update()
  }

  rotateUp(angle: number): void {
    this.sphericalDelta.phi -= angle
    this.update()
  }

  rotateDown(angle: number): void {
    this.sphericalDelta.phi += angle
    this.update()
  }

  // 手动缩放控制
  zoomIn(factor: number): void {
    this.dollyOut(factor)
    this.update()
  }

  zoomOut(factor: number): void {
    this.dollyIn(factor)
    this.update()
  }

  // 清理资源
  dispose(): void {
    // 由于已移除事件监听器，无需清理
    console.log('OrbitControls: 资源清理完成')
  }

}
