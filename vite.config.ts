import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import basicSsl from '@vitejs/plugin-basic-ssl'

export default defineConfig({
  plugins: [vue(),basicSsl()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  server: {
    https: true, // 设置为true启用HTTPS
    host: '0.0.0.0',
    port: 3000
  },
  optimizeDeps: {
    include: ['@tensorflow/tfjs', '@tensorflow-models/hand-pose-detection', 'three']
  }
})

