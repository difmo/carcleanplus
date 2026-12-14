import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Brave Shields blocks dev-server URLs that contain ad-like words such as
// "Admin" or "Banner", which stops the whole page from loading. Serve those
// files under neutral names and map the requests back to the real files.
const toPublicUrl = (value) => value
  .replaceAll('/src/Components/Admin/', '/src/Components/Office/')
  .replace(/\/Admin([A-Z][A-Za-z0-9]*)\.jsx/g, '/Office$1.jsx')
  .replaceAll('WaterElectricityPromoBanner.jsx', 'WaterElectricityOffer.jsx')

const toRealUrl = (value) => value
  .replaceAll('WaterElectricityOffer.jsx', 'WaterElectricityPromoBanner.jsx')
  .replace(/\/Office([A-Z][A-Za-z0-9]*)\.jsx/g, '/Admin$1.jsx')
  .replaceAll('/src/Components/Office/', '/src/Components/Admin/')

const braveDevPaths = () => ({
  name: 'brave-dev-paths',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url) {
        const queryAt = req.url.indexOf('?')
        const path = queryAt === -1 ? req.url : req.url.slice(0, queryAt)
        const query = queryAt === -1 ? '' : req.url.slice(queryAt)
        const realPath = toRealUrl(path)
        if (realPath !== path) req.url = realPath + query
      }

      const path = (req.url || '').split('?')[0]
      const rewriteBody = /\.(jsx?|mjs|css)(\?|$)/.test(req.url || '')
        || path.startsWith('/@')
        || path.includes('/.vite/')
      if (!rewriteBody) {
        next()
        return
      }

      const chunks = []
      const origEnd = res.end.bind(res)
      res.write = (chunk, encoding, callback) => {
        if (typeof encoding === 'function') {
          callback = encoding
          encoding = undefined
        }
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding))
        if (typeof callback === 'function') callback()
        return true
      }
      res.end = (chunk, encoding, callback) => {
        if (typeof chunk === 'function') {
          callback = chunk
          chunk = undefined
          encoding = undefined
        } else if (typeof encoding === 'function') {
          callback = encoding
          encoding = undefined
        }
        if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding))
        let body = Buffer.concat(chunks)
        const type = String(res.getHeader('Content-Type') || '')
        if (type.includes('javascript') || type.includes('ecmascript') || type.includes('css')) {
          const nextBody = Buffer.from(toPublicUrl(body.toString('utf8')))
          if (!nextBody.equals(body)) {
            body = nextBody
            res.setHeader('Content-Length', body.length)
          }
        }
        return origEnd(body, callback)
      }
      next()
    })
  },
})

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [braveDevPaths(), react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
      }
    }
  }
})
