import request from './request'

export const fetchFirmwares = (tenantId) =>
  request.get('/company/firmware', { params: { tenant_id: tenantId } })

export const releaseFirmware = (tenantId, deviceId, desired) =>
  request.post('/company/firmware', { tenant_id: tenantId, device_id: deviceId, desired_version: desired })

export const batchReleaseFirmware = (tenantId, deviceIds, desired) =>
  request.post('/company/firmware/batch', { tenant_id: tenantId, device_ids: deviceIds, desired_version: desired })

export const rollbackFirmware = (releaseId) =>
  request.post(`/company/firmware/${releaseId}/rollback`)

export const fetchRuleTemplates = (tenantId) =>
  request.get('/company/rule-templates', { params: { tenant_id: tenantId } })

export const applyRuleTemplate = (tenantId, templateId) =>
  request.post('/company/rule-templates/apply', { tenant_id: tenantId, template_id: templateId })
