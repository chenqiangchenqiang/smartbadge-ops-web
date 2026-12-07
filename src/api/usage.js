import request from './request'

export const fetchUsageSummary = (tenantId) =>
  request.get('/company/usage/summary', { params: { tenant_id: tenantId } })

export const fetchAuditLogs = (tenantId, page = 1) =>
  request.get('/company/usage/audit-logs', { params: { tenant_id: tenantId, page, page_size: 20 } })
