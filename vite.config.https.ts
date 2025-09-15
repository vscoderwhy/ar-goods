import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import fs from 'fs'

// HTTPS配置
const httpsConfig = {
  key: fs.readFileSync(resolve(__dirname, 'certs/key.pem')),
  cert: fs.readFileSync(resolve(__dirname, 'certs/cert.pem'))
}

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  server: {
    https: httpsConfig,
    host: '0.0.0.0',
    port: 3000
  },
  optimizeDeps: {
    include: ['@tensorflow/tfjs', '@tensorflow-models/hand-pose-detection', 'three']
  }
})

