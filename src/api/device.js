import request from './request'

export const fetchDevices = (params) => request.get('/company/devices', { params })

export const createDevice = (data) => request.post('/company/devices', data)

export const assignDevice = (id, tenantId) =>
  request.post(`/company/devices/${id}/assign`, { tenant_id: tenantId })

export const recoverDevice = (id) => request.post(`/company/devices/${id}/recover`)

export const lostDevice = (id, lost) =>
  request.post(`/company/devices/${id}/lost`, { lost })

export const batchAssignDevice = (tenantId, sns) =>
  request.post('/company/devices/batch-assign', { tenant_id: tenantId, sn: sns })
