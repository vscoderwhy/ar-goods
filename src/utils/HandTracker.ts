import { Keypoint } from '@tensorflow-models/hand-pose-detection'

export interface HandPosition {
  x: number
  y: number
  z: number
}

export interface HandRotation {
  x: number
  y: number
  z: number
}

export interface HandScale {
  width: number
  height: number
  depth: number
}

export class HandTracker {
  private handData: any = null
  private smoothingFactor = 0.7
  private smoothedPosition: HandPosition = { x: 0, y: 0, z: 0 }
  private smoothedRotation: HandRotation = { x: 0, y: 0, z: 0 }
  private smoothedScale: HandScale = { width: 1, height: 1, depth: 1 }

  updateHandData(hand: any) {
    this.handData = hand
    this.updateSmoothedData()
  }

  private updateSmoothedData() {
    if (!this.handData || !this.handData.keypoints) {
      return
    }

    const keypoints = this.handData.keypoints
    const wrist = keypoints[0] // 手腕关键点
    const thumb = keypoints[4] // 拇指关键点
    const indexFinger = keypoints[5] // 食指关键点
    const middleFinger = keypoints[9] // 中指关键点
    const ringFinger = keypoints[13] // 无名指关键点
    const pinky = keypoints[17] // 小指关键点

    // 计算手腕中心位置（更精确的定位）
    const wristX = wrist.x
    const wristY = wrist.y
    const wristZ = wrist.z || 0

    // 计算手腕宽度（拇指到小指的距离）
    const wristWidth = Math.sqrt(
      Math.pow(thumb.x - pinky.x, 2) + 
      Math.pow(thumb.y - pinky.y, 2)
    )

    // 计算手腕高度（基于手指根部到手腕的距离）
    const fingerBaseY = (indexFinger.y + middleFinger.y + ringFinger.y) / 3
    const wristHeight = Math.abs(fingerBaseY - wristY)

    // 计算手部方向向量（基于手掌平面）
    const palmVector1 = {
      x: middleFinger.x - thumb.x,
      y: middleFinger.y - thumb.y,
      z: (middleFinger.z || 0) - (thumb.z || 0)
    }
    
    const palmVector2 = {
      x: ringFinger.x - indexFinger.x,
      y: ringFinger.y - indexFinger.y,
      z: (ringFinger.z || 0) - (indexFinger.z || 0)
    }

    // 计算手掌法向量（用于确定手镯倾斜角度）
    const normalX = palmVector1.y * palmVector2.z - palmVector1.z * palmVector2.y
    const normalY = palmVector1.z * palmVector2.x - palmVector1.x * palmVector2.z
    const normalZ = palmVector1.x * palmVector2.y - palmVector1.y * palmVector2.x

    // 归一化法向量
    const normalLength = Math.sqrt(normalX * normalX + normalY * normalY + normalZ * normalZ)
    const normalizedNormal = {
      x: normalX / normalLength,
      y: normalY / normalLength,
      z: normalZ / normalLength
    }

    // 计算旋转角度（基于法向量）
    const rotationX = Math.atan2(normalizedNormal.y, Math.sqrt(normalizedNormal.x * normalizedNormal.x + normalizedNormal.z * normalizedNormal.z))
    const rotationY = Math.atan2(normalizedNormal.x, normalizedNormal.z)
    const rotationZ = Math.atan2(palmVector1.y, palmVector1.x)

    // 计算手镯缩放比例（基于手腕大小）
    const baseWristWidth = 100 // 基准手腕宽度（像素）
    const scaleFactor = Math.max(0.5, Math.min(2.0, wristWidth / baseWristWidth))

    // 应用平滑处理
    this.smoothedPosition = {
      x: this.lerp(this.smoothedPosition.x, wristX, this.smoothingFactor),
      y: this.lerp(this.smoothedPosition.y, wristY, this.smoothingFactor),
      z: this.lerp(this.smoothedPosition.z, wristZ, this.smoothingFactor)
    }

    this.smoothedRotation = {
      x: this.lerp(this.smoothedRotation.x, rotationX, this.smoothingFactor),
      y: this.lerp(this.smoothedRotation.y, rotationY, this.smoothingFactor),
      z: this.lerp(this.smoothedRotation.z, rotationZ, this.smoothingFactor)
    }

    this.smoothedScale = {
      width: this.lerp(this.smoothedScale.width, scaleFactor, this.smoothingFactor),
      height: this.lerp(this.smoothedScale.height, scaleFactor, this.smoothingFactor),
      depth: this.lerp(this.smoothedScale.depth, scaleFactor, this.smoothingFactor)
    }

    console.log('手腕数据:', {
      position: this.smoothedPosition,
      rotation: this.smoothedRotation,
      scale: this.smoothedScale,
      wristWidth,
      wristHeight
    })
  }

  private lerp(start: number, end: number, factor: number): number {
    return start + (end - start) * factor
  }

  getHandPosition(): HandPosition {
    return { ...this.smoothedPosition }
  }

  getHandRotation(): HandRotation {
    return { ...this.smoothedRotation }
  }

  getHandScale(): HandScale {
    return { ...this.smoothedScale }
  }

  getHandKeypoints(): Keypoint[] {
    return this.handData?.keypoints || []
  }

  isHandDetected(): boolean {
    return this.handData !== null
  }

  getHandConfidence(): number {
    return this.handData?.score || 0
  }

  // 获取特定关键点
  getWristPosition(): HandPosition {
    if (!this.handData?.keypoints) {
      return { x: 0, y: 0, z: 0 }
    }
    const wrist = this.handData.keypoints[0]
    return {
      x: wrist.x,
      y: wrist.y,
      z: wrist.z || 0
    }
  }

  getPalmCenter(): HandPosition {
    if (!this.handData?.keypoints) {
      return { x: 0, y: 0, z: 0 }
    }
    
    const keypoints = this.handData.keypoints
    // 使用手掌的几个关键点计算中心
    const palmPoints = [0, 5, 9, 13, 17] // 手腕、拇指、食指、中指、无名指根部
    let sumX = 0, sumY = 0, sumZ = 0
    
    palmPoints.forEach(index => {
      const point = keypoints[index]
      sumX += point.x
      sumY += point.y
      sumZ += point.z || 0
    })
    
    return {
      x: sumX / palmPoints.length,
      y: sumY / palmPoints.length,
      z: sumZ / palmPoints.length
    }
  }
}

