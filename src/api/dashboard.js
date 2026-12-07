import request from './request'

export function fetchDashboardOverview() {
  return request.get('/company/dashboard/overview')
}
