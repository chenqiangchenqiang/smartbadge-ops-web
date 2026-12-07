import request from './request'

export const fetchTenants = (params) => request.get('/company/tenants', { params })

export const createTenant = (data) => request.post('/company/tenants', data)

export const updateTenant = (id, data) => request.put(`/company/tenants/${id}`, data)

export const removeTenant = (id) => request.delete(`/company/tenants/${id}`)
