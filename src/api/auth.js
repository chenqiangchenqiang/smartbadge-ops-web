import request from './request'

export const sendSmsCode = (phone) => request.post('/api/sms/code', { phone })

export const login = (phone, code) => request.post('/api/auth/login', { phone, code })
