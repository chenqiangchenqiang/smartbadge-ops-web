import request from './request'

export const fetchTickets = (params) => request.get('/company/tickets', { params })

export const fetchAbnormal = (tenantId) =>
  request.get('/company/tickets/abnormal', { params: { tenant_id: tenantId } })

export const createTicket = (data) => request.post('/company/tickets', data)

export const resolveTicket = (id, result) =>
  request.put(`/company/tickets/${id}/resolve`, { result })
