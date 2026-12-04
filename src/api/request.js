import axios from 'axios'
import { message } from 'antd'
import { clearAuth } from '../utils/auth'

const request = axios.create({ timeout: 15000 })

request.interceptors.request.use((config) => {
  const token = localStorage.getItem('sb_ops_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

function handle401() {
  clearAuth()
  message.warning('登录已失效，请重新登录')
  if (!window.location.hash.startsWith('#/login')) {
    window.location.hash = '#/login'
  }
}

request.interceptors.response.use(
  (response) => {
    const res = response.data
    if (res && typeof res.code === 'number') {
      if (res.code === 0) {
        return res.data
      }
      if (res.code === 401) {
        handle401()
        return Promise.reject(new Error(res.msg || '未登录'))
      }
      message.error(res.msg || '请求失败')
      return Promise.reject(new Error(res.msg || '请求失败'))
    }
    return res
  },
  (error) => {
    if (error.response?.status === 401) {
      handle401()
    } else {
      message.error(error.response?.data?.msg || '网络异常，请稍后重试')
    }
    return Promise.reject(error)
  }
)

export default request
