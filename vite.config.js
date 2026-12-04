import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// 开发代理目标：宝塔上的 smartbadge-api
// 改地址只需编辑 .env.development 的 VITE_API_TARGET
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.VITE_API_TARGET || 'http://127.0.0.1:8080'

  return {
    plugins: [react()],
    // 生产部署在 API 站点子路径：http://host:8081/company-web/（ThinkPHP public 下）
    // 开发/预览仍从根路径访问，保持本地习惯不变
    base: mode === 'production' ? '/company-web/' : '/',
    server: {
      port: 5174,
      proxy: {
        // ^开头=正则精确匹配，避免 /company 误伤 /company-web 静态资源
        '^/api/': { target, changeOrigin: true },
        '^/company/': { target, changeOrigin: true },
      },
    },
  }
})
