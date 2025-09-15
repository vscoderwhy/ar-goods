const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

// 生成自签名SSL证书的脚本
function generateSSLCert() {
  const certDir = path.join(__dirname, '..', 'certs')
  
  // 创建certs目录
  if (!fs.existsSync(certDir)) {
    fs.mkdirSync(certDir, { recursive: true })
  }
  
  const keyPath = path.join(certDir, 'key.pem')
  const certPath = path.join(certDir, 'cert.pem')
  
  // 检查证书是否已存在
  if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
    console.log('SSL证书已存在')
    return
  }
  
  try {
    // 生成私钥
    execSync(`openssl genrsa -out "${keyPath}" 2048`, { stdio: 'inherit' })
    
    // 生成证书
    execSync(`openssl req -new -x509 -key "${keyPath}" -out "${certPath}" -days 365 -subj "/C=CN/ST=Beijing/L=Beijing/O=AR-Goods/OU=IT/CN=localhost"`, { stdio: 'inherit' })
    
    console.log('SSL证书生成成功')
    console.log(`私钥: ${keyPath}`)
    console.log(`证书: ${certPath}`)
  } catch (error) {
    console.error('生成SSL证书失败:', error.message)
    console.log('请确保已安装OpenSSL')
    console.log('Windows用户可以从 https://slproweb.com/products/Win32OpenSSL.html 下载')
  }
}

if (require.main === module) {
  generateSSLCert()
}

module.exports = { generateSSLCert }

