const { generateSSLCert } = require('./generate-cert')
const { spawn } = require('child_process')
const path = require('path')

async function startHTTPS() {
  try {
    // 首先生成SSL证书
    console.log('正在生成SSL证书...')
    generateSSLCert()
    
    // 检查证书是否存在
    const certPath = path.join(__dirname, '..', 'certs', 'cert.pem')
    const keyPath = path.join(__dirname, '..', 'certs', 'key.pem')
    
    const fs = require('fs')
    if (!fs.existsSync(certPath) || !fs.existsSync(keyPath)) {
      console.error('SSL证书生成失败，请检查OpenSSL是否已安装')
      process.exit(1)
    }
    
    console.log('正在启动HTTPS开发服务器...')
    
    // 启动Vite开发服务器
    const viteProcess = spawn('npx', ['vite', '--config', 'vite.config.https.ts'], {
      stdio: 'inherit',
      shell: true
    })
    
    viteProcess.on('error', (error) => {
      console.error('启动服务器失败:', error)
    })
    
    viteProcess.on('close', (code) => {
      console.log(`服务器进程退出，代码: ${code}`)
    })
    
    // 处理进程退出
    process.on('SIGINT', () => {
      console.log('\n正在关闭服务器...')
      viteProcess.kill('SIGINT')
      process.exit(0)
    })
    
  } catch (error) {
    console.error('启动HTTPS服务器失败:', error)
    process.exit(1)
  }
}

if (require.main === module) {
  startHTTPS()
}

