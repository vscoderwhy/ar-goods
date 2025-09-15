import * as THREE from 'three'

export interface ItemInfo {
  id: string
  name: string
  category: string
  description: string
  icon: string
}

export interface ItemModel {
  group: THREE.Group
  info: ItemInfo
}

export class ItemLibrary {
  private items = new Map<string, ItemModel>()
  private currentItem = ''

  constructor() {
    this.initializeItems()
  }

  private initializeItems() {
    // 只保留水晶球
    this.createCrystalBall()
  }

  private createCrystalBall() {
    const group = new THREE.Group()
    
    // 水晶球主体 - 恢复原来的紫色水晶
    const crystalGeometry = new THREE.SphereGeometry(0.4, 48, 48)
    const crystalMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x8a2be2,
      metalness: 0.0,
      roughness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.0,
      reflectivity: 1.0,
      transparent: true,
      opacity: 0.7,
      transmission: 0.3,
      thickness: 0.8,
      ior: 1.52,
      specularIntensity: 1.0,
      specularColor: 0xffffff,
      envMapIntensity: 2.0
    })
    const crystal = new THREE.Mesh(crystalGeometry, crystalMaterial)
    crystal.position.y = 0.6
    crystal.castShadow = true
    crystal.receiveShadow = true
    group.add(crystal)

    // 水晶球内部雪花效果 - 恢复原来的25个雪花
    for (let i = 0; i < 25; i++) {
      const snowflakeGeometry = new THREE.SphereGeometry(0.003 + Math.random() * 0.002, 8, 8)
      const snowflakeMaterial = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.8
      })
      const snowflake = new THREE.Mesh(snowflakeGeometry, snowflakeMaterial)
      
      // 雪花位置 - 在水晶球内部
      const radius = 0.3 + Math.random() * 0.1
      const theta = Math.random() * Math.PI * 2
      const phi = Math.random() * Math.PI
      
      snowflake.position.set(
        Math.sin(phi) * Math.cos(theta) * radius,
        Math.cos(phi) * radius + 0.6,
        Math.sin(phi) * Math.sin(theta) * radius
      )
      
      // 雪花动画属性
      snowflake.userData = {
        rotationSpeed: (Math.random() - 0.5) * 0.02,
        fallSpeed: Math.random() * 0.001 + 0.0005,
        swaySpeed: Math.random() * 0.01 + 0.005,
        swayAmount: Math.random() * 0.002 + 0.001,
        minY: snowflake.position.y - 0.8,
        maxY: snowflake.position.y + 0.4
      }
      
      // 确保雪花在水晶球前面渲染
      snowflake.renderOrder = 1
      snowflake.material.depthTest = false
      snowflake.material.depthWrite = false
      
      group.add(snowflake)
    }

    // 水晶球内部核心 - 雪花核心
    const coreGeometry = new THREE.SphereGeometry(0.05, 16, 16)
    const coreMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff
    })
    const core = new THREE.Mesh(coreGeometry, coreMaterial)
    core.position.y = 0.6
    group.add(core)

    // 水晶球底座 - 恢复原来的金色底座
    const baseGeometry = new THREE.CylinderGeometry(0.5, 0.45, 0.1, 32)
    const baseMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffd700,
      metalness: 0.3,
      roughness: 0.2,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
      reflectivity: 0.5,
      envMapIntensity: 1.5
    })
    const base = new THREE.Mesh(baseGeometry, baseMaterial)
    base.position.y = -0.05
    base.castShadow = true
    base.receiveShadow = true
    group.add(base)

    // 水晶球环形装饰 - 金色光环
    const ringGeometry = new THREE.TorusGeometry(0.42, 0.02, 16, 32)
    const ringMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffb347,
      metalness: 0.5,
      roughness: 0.1,
      clearcoat: 0.9,
      clearcoatRoughness: 0.05,
      reflectivity: 0.8,
      envMapIntensity: 2.0
    })
    const ring = new THREE.Mesh(ringGeometry, ringMaterial)
    ring.position.y = 0.6
    ring.castShadow = true
    group.add(ring)

    // 水晶球支柱 - 金色支柱
    const pillarGeometry = new THREE.CylinderGeometry(0.03, 0.05, 0.4, 16)
    const pillarMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffb347,
      metalness: 0.4,
      roughness: 0.1,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
      reflectivity: 0.6,
      envMapIntensity: 1.8
    })
    const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial)
    pillar.position.y = 0.2
    pillar.castShadow = true
    group.add(pillar)

    // 设置阴影
    group.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true
        child.receiveShadow = true
      }
    })

    // 设置动画时间
    group.userData.time = 0
    group.userData.animateSnow = true

    this.items.set('crystal-ball', {
      group,
      info: {
        id: 'crystal-ball',
        name: '水晶球',
        category: '装饰品',
        description: '美丽的紫色水晶球，内部有飘落的雪花',
        icon: '🔮'
      }
    })
  }

  // 公共方法
  getItem(id: string): ItemModel | undefined {
    return this.items.get(id)
  }

  getAllItems(): ItemModel[] {
    return Array.from(this.items.values())
  }

  getCurrentItem(): string {
    return this.currentItem
  }

  setCurrentItem(id: string): void {
    this.currentItem = id
  }

  getItemsByCategory(category: string): ItemModel[] {
    return this.getAllItems().filter(item => item.info.category === category)
  }

  getCategories(): string[] {
    const categories = new Set<string>()
    this.getAllItems().forEach(item => categories.add(item.info.category))
    return Array.from(categories)
  }
}
