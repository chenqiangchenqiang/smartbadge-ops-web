import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// 开发代理目标：宝塔上的 smartbadge-api
// 改地址只需编辑 .env.development 的 VITE_API_TARGET
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.VITE_API_TARGET || 'http://127.0.0.1:8080'

  return {
    plugins: [
      react(),
      // 临时调试：mock 运营总览数据（线上接口未部署，仅本地预览用，校验后删除）
      {
        name: 'mock-dashboard-overview',
        configureServer(server) {
          server.middlewares.use('/company/dashboard/overview', (req, res) => {
            if (req.method !== 'GET') return
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify({
              code: 0,
              msg: 'ok',
              data: {
                tenant_count: 2,
                active_tenant_count: 2,
                device_total: 6,
                device_online: 3,
                device_bound: 2,
                device_free: 1,
                device_assigned: 3,
                open_ticket_count: 0,
                tenants: [
                  { id: 1, name: '星辰科技', status: 1, device_count: 3, device_bound_count: 1, device_online_count: 2, device_quota: 100, minutes_quota: 3000, used_minutes: 1260, employee_count: 4, expire_time: '2099-12-31 23:59:59' },
                  { id: 2, name: '云海物流', status: 1, device_count: 2, device_bound_count: 1, device_online_count: 1, device_quota: 50, minutes_quota: 1000, used_minutes: 320, employee_count: 2, expire_time: '2027-06-30 23:59:59' },
                ],
              },
            }))
          })
        },
      },
      // 临时调试：mock 设备资产接口（线上未部署，校验后删除）
      {
        name: 'mock-devices',
        configureServer(server) {
          const respond = (res, body) => {
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify(body))
          }
          const DEVICES = [
            { id: 1, sn: 'SN-A001', tenant_id: 1, status: 2, is_lost: 1, bind_user_id: 10, battery_level: 86, last_heartbeat: '2026-12-04 09:12:00', is_online: 0 },
            { id: 2, sn: 'SN-A002', tenant_id: 1, status: 2, is_lost: 0, bind_user_id: 11, battery_level: 92, last_heartbeat: '2026-12-04 10:44:30', is_online: 1 },
            { id: 3, sn: 'SN-A003', tenant_id: 1, status: 1, is_lost: 0, bind_user_id: 0, battery_level: 78, last_heartbeat: '2026-12-03 18:20:11', is_online: 0 },
            { id: 4, sn: 'SN-B001', tenant_id: 2, status: 2, is_lost: 0, bind_user_id: 20, battery_level: 64, last_heartbeat: '2026-12-04 10:40:02', is_online: 1 },
            { id: 5, sn: 'SN-B002', tenant_id: 2, status: 1, is_lost: 0, bind_user_id: 0, battery_level: 90, last_heartbeat: '2026-12-03 21:05:44', is_online: 0 },
            { id: 6, sn: 'SN-F001', tenant_id: null, status: 0, is_lost: 0, bind_user_id: 0, battery_level: 95, last_heartbeat: null, is_online: 0 },
            { id: 7, sn: 'SN-F002', tenant_id: null, status: 0, is_lost: 0, bind_user_id: 0, battery_level: 88, last_heartbeat: null, is_online: 0 },
          ]
          server.middlewares.use('/company/devices', (req, res) => {
            if (req.method === 'GET') {
              const tid = new URL(req.url, 'http://x').searchParams.get('tenant_id')
              const list = tid === '0'
                ? DEVICES.filter(d => d.tenant_id === null)
                : DEVICES.filter(d => String(d.tenant_id) === String(tid))
              return respond(res, { code: 0, msg: 'ok', data: { list, total: list.length, page: 1, page_size: 200 } })
            }
            if (req.url.startsWith('/batch-assign') && req.method === 'POST') {
              return respond(res, { code: 0, msg: 'ok', data: null })
            }
            const id = (req.url.match(/^\/(\d+)\//) || [])[1]
            if (id && req.method === 'POST') {
              return respond(res, { code: 0, msg: 'ok', data: null })
            }
            if (req.method === 'POST') {
              return respond(res, { code: 0, msg: 'ok', data: { imported: 1, errors: [] } })
            }
          })
        },
      },
      // 临时调试：mock 租户列表/服务权益接口（线上未部署，校验后删除）
      {
        name: 'mock-tenants',
        configureServer(server) {
          const respond = (res, body) => {
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify(body))
          }
          const TENANTS = [
            { id: 1, name: '星辰科技', code: 'xingchen', status: 1, contact_name: '张总', contact_phone: '13800001111', device_count: 3, device_online_count: 2, device_bound_count: 1, device_quota: 100, minutes_quota: 3000, used_minutes: 1260, employee_count: 4, admin_count: 1, expire_time: '2099-12-31 23:59:59' },
            { id: 2, name: '云海物流', code: 'yunhai', status: 1, contact_name: '李经理', contact_phone: '13800002222', device_count: 2, device_online_count: 1, device_bound_count: 1, device_quota: 50, minutes_quota: 1000, used_minutes: 320, employee_count: 2, admin_count: 1, expire_time: '2027-06-30 23:59:59' },
          ]
          server.middlewares.use('/company/tenants', (req, res) => {
            if (req.method === 'GET') {
              return respond(res, { code: 0, msg: 'ok', data: { list: TENANTS, total: TENANTS.length, page: 1, page_size: 20 } })
            }
            if (req.method === 'POST') {
              return respond(res, { code: 0, msg: 'ok', data: { id: 99 } })
            }
            const id = (req.url.match(/^\/(\d+)/) || [])[1]
            if (req.method === 'PUT' && id) {
              return respond(res, { code: 0, msg: 'ok', data: null })
            }
          })
        },
      },
      // 临时调试：mock 工单接口（线上未部署，校验后删除）
      {
        name: 'mock-tickets',
        configureServer(server) {
          const respond = (res, body) => {
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify(body))
          }
          const TICKETS = [
            { id: 1, tenant_id: 1, target: 'SN-A001', summary: '设备挂失，疑似遗失', owner: '王运维', status: 1, result: '', create_time: '2026-12-03 15:20:00' },
            { id: 2, tenant_id: 1, target: 'SN-A003', summary: '设备长时间离线', owner: '王运维', status: 2, result: '现场重置网络后恢复', create_time: '2026-12-02 09:00:00' },
          ]
          server.middlewares.use('/company/tickets', (req, res) => {
            if (req.url.startsWith('/abnormal') && req.method === 'GET') {
              const tid = Number(new URL(req.url, 'http://x').searchParams.get('tenant_id'))
              return respond(res, { code: 0, msg: 'ok', data: tid === 1
                ? { devices: [{ sn: 'SN-A001', reason: '设备挂失' }, { sn: 'SN-A002', reason: '设备离线' }], failures: 2 }
                : { devices: [], failures: 0 } })
            }
            const resolveId = (req.url.match(/^\/(\d+)\/resolve/) || [])[1]
            if (resolveId && req.method === 'PUT') {
              return respond(res, { code: 0, msg: 'ok', data: null })
            }
            if (req.method === 'GET') {
              const tid = Number(new URL(req.url, 'http://x').searchParams.get('tenant_id'))
              const list = TICKETS.filter(t => t.tenant_id === tid)
              return respond(res, { code: 0, msg: 'ok', data: { list, total: list.length, page: 1, page_size: 100 } })
            }
            if (req.method === 'POST') {
              return respond(res, { code: 0, msg: 'ok', data: { id: 99 } })
            }
          })
        },
      },
      // 临时调试：mock 模板与固件接口（线上未部署，校验后删除）
      {
        name: 'mock-releases',
        configureServer(server) {
          const respond = (res, body) => {
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify(body))
          }
          server.middlewares.use('/company/rule-templates', (req, res) => {
            if (req.url.startsWith('/apply') && req.method === 'POST') {
              return respond(res, { code: 0, msg: 'ok', data: { industry: '政企接待', version: 'v2' } })
            }
            if (req.method === 'GET') {
              const tid = Number(new URL(req.url, 'http://x').searchParams.get('tenant_id'))
              return respond(res, { code: 0, msg: 'ok', data: {
                templates: [
                  { id: 2, industry: '通用', version: 'v1' },
                  { id: 3, industry: '政企接待', version: 'v1' },
                  { id: 4, industry: '连锁零售', version: 'v1' },
                ],
                current: tid === 1 ? { id: 10, industry: '通用', version: 'v1' } : null,
              } })
            }
          })
          server.middlewares.use('/company/firmware', (req, res) => {
            const rollbackId = (req.url.match(/^\/(\d+)\/rollback/) || [])[1]
            if (rollbackId && req.method === 'POST') {
              return respond(res, { code: 0, msg: 'ok', data: null })
            }
            if (req.url.startsWith('/batch') && req.method === 'POST') {
              return respond(res, { code: 0, msg: 'ok', data: null })
            }
            if (req.method === 'GET') {
              const tid = Number(new URL(req.url, 'http://x').searchParams.get('tenant_id'))
              const list = tid === 1 ? [
                { device_id: 1, sn: 'SN-A001', model: 'BadgePro', actual_version: '1.0', desired_version: '1.1.0', previous_version: '1.0', status: 1, status_text: '已下发待升级', release_id: 11 },
                { device_id: 2, sn: 'SN-A002', model: 'BadgePro', actual_version: '1.1.0', desired_version: '—', previous_version: '', status: 2, status_text: '升级完成', release_id: 12 },
                { device_id: 3, sn: 'SN-A003', model: 'BadgeLite', actual_version: '1.0', desired_version: '—', previous_version: '', status: null, status_text: '待发布', release_id: null },
              ] : []
              return respond(res, { code: 0, msg: 'ok', data: { list, total: list.length } })
            }
            if (req.method === 'POST') {
              return respond(res, { code: 0, msg: 'ok', data: { id: 98 } })
            }
          })
        },
      },
      // 临时调试：mock 用量与审计接口（线上未部署，校验后删除）
      {
        name: 'mock-usage',
        configureServer(server) {
          const respond = (res, body) => {
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify(body))
          }
          const LOGS = [
            { id: 3, tenant_id: 1, user_phone: '13800139000', action: '下发模板', target: '政企接待 v1', create_time: '2026-12-04 11:32:00' },
            { id: 2, tenant_id: 1, user_phone: '13800139000', action: '固件发布', target: 'SN-A001 → 1.1.0', create_time: '2026-12-04 10:15:00' },
            { id: 1, tenant_id: 1, user_phone: '13800139000', action: '创建工单', target: 'SN-A001', create_time: '2026-12-03 15:20:00' },
          ]
          server.middlewares.use('/company/usage', (req, res) => {
            if (req.url.startsWith('/audit-logs') && req.method === 'GET') {
              const tid = Number(new URL(req.url, 'http://x').searchParams.get('tenant_id'))
              const list = LOGS.filter(l => l.tenant_id === tid)
              return respond(res, { code: 0, msg: 'ok', data: { list, total: list.length, page: 1, page_size: 20 } })
            }
            if (req.url.startsWith('/summary') && req.method === 'GET') {
              const tid = Number(new URL(req.url, 'http://x').searchParams.get('tenant_id'))
              return respond(res, { code: 0, msg: 'ok', data: tid === 1
                ? { device_count: 3, minutes_quota: 3000, used_minutes: 1260, audio_count: 18, failures: 2, open_tickets: 1 }
                : { device_count: 2, minutes_quota: 1000, used_minutes: 320, audio_count: 6, failures: 0, open_tickets: 0 } })
            }
          })
        },
      },
    ],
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
