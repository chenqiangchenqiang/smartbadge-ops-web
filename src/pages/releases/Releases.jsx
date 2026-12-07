import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Button, Card, Checkbox, Form, Input, Modal, Select, Space, Table,
  Tag, Typography, message, Popconfirm,
} from 'antd'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { useSearchParams } from 'react-router-dom'
import {
  fetchFirmwares, releaseFirmware, batchReleaseFirmware, rollbackFirmware,
  fetchRuleTemplates, applyRuleTemplate,
} from '../../api/firmware'
import { fetchTenants } from '../../api/tenant'

const STATUS_COLOR = { 0: 'default', 1: 'blue', 2: 'green', 3: 'red' }

export default function Releases() {
  const [searchParams] = useSearchParams()
  const [tenants, setTenants] = useState([])
  const [currentId, setCurrentId] = useState(null)
  const [firmwares, setFirmwares] = useState([])
  const [templates, setTemplates] = useState([])
  const [currentRule, setCurrentRule] = useState(null)
  const [loading, setLoading] = useState(false)
  const [releaseOpen, setReleaseOpen] = useState(false) // 单台发布
  const [releasing, setReleasing] = useState(null)
  const [batchOpen, setBatchOpen] = useState(false) // 灰度发布
  const [selectedIds, setSelectedIds] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [releaseForm] = Form.useForm()
  const [batchForm] = Form.useForm()

  const loadTenants = useCallback(async () => {
    try {
      const data = await fetchTenants({ page: 1, page_size: 100 })
      const list = data?.list || []
      setTenants(list)
      setCurrentId((prev) => {
        if (prev && list.some(t => t.id === prev)) return prev
        const fromUrl = Number(searchParams.get('tenant_id')) || null
        if (fromUrl && list.some(t => t.id === fromUrl)) return fromUrl
        return list[0]?.id ?? null
      })
    } catch (e) {
      // 拦截器已提示
    }
  }, [searchParams])

  const loadData = useCallback(async (tid) => {
    if (!tid) return
    setLoading(true)
    try {
      const [fw, rules] = await Promise.all([
        fetchFirmwares(tid),
        fetchRuleTemplates(tid),
      ])
      setFirmwares(fw?.list || [])
      setTemplates(rules?.templates || [])
      setCurrentRule(rules?.current || null)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadTenants()
  }, [loadTenants])

  useEffect(() => {
    if (currentId) loadData(currentId)
  }, [currentId, loadData])

  const current = useMemo(() => tenants.find(t => t.id === currentId) || null, [tenants, currentId])

  const openRelease = (record) => {
    releaseForm.resetFields()
    setReleasing(record)
    setReleaseOpen(true)
  }

  const handleRelease = async (values) => {
    setSubmitting(true)
    try {
      await releaseFirmware(currentId, releasing.device_id, values.desired_version)
      message.success('发布任务已下发')
      setReleaseOpen(false)
      loadData(currentId)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setSubmitting(false)
    }
  }

  const handleBatch = async (values) => {
    if (!selectedIds.length) {
      message.error('请勾选至少一台设备')
      return
    }
    setSubmitting(true)
    try {
      await batchReleaseFirmware(currentId, selectedIds, values.desired_version)
      message.success('灰度发布完成')
      setBatchOpen(false)
      setSelectedIds([])
      loadData(currentId)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setSubmitting(false)
    }
  }

  const handleRollback = async (record) => {
    setSubmitting(true)
    try {
      await rollbackFirmware(record.release_id)
      message.success('回退任务已下发')
      loadData(currentId)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setSubmitting(false)
    }
  }

  const handleApplyTemplate = async (template) => {
    setSubmitting(true)
    try {
      await applyRuleTemplate(currentId, template.id)
      message.success(`已下发「${template.industry}」模板`)
      loadData(currentId)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setSubmitting(false)
    }
  }

  const columns = [
    { title: '设备', dataIndex: 'sn', width: 150 },
    { title: '目标版本', dataIndex: 'desired_version', width: 110 },
    { title: '实装版本', dataIndex: 'actual_version', width: 110 },
    {
      title: '状态',
      dataIndex: 'status_text',
      width: 120,
      render: (t, r) => (
        r.status === null ? <Tag>待发布</Tag> : <Tag color={STATUS_COLOR[r.status]}>{t}</Tag>
      ),
    },
    {
      title: '操作',
      render: (_, r) => (
        <Space>
          <Button type="link" size="small" disabled={submitting} onClick={() => openRelease(r)}>
            发布
          </Button>
          {r.release_id && r.previous_version && (
            <Popconfirm title={`确认回退到 ${r.previous_version}？`} onConfirm={() => handleRollback(r)}>
              <Button type="link" size="small" disabled={submitting}>回退</Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ]

  if (!tenants.length) {
    return (
      <Card>
        <Typography.Text type="secondary">暂无关联企业，请先在「关联租户」页开通企业。</Typography.Text>
      </Card>
    )
  }

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>模板与固件</h2>
          <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
            当前范围 · {current?.name || '—'}
          </p>
        </div>
        <Select
          style={{ width: 200 }}
          placeholder="运营企业范围"
          showSearch
          optionFilterProp="label"
          value={currentId ?? undefined}
          options={tenants.map(t => ({ value: t.id, label: t.name }))}
          onChange={(id) => setCurrentId(id)}
        />
      </div>

      <Card
        title="行业模板"
        extra={
          <Space>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              当前生效：
            </Typography.Text>
            {currentRule ? (
              <Tag color="green">{currentRule.industry} {currentRule.version}</Tag>
            ) : (
              <Tag>未设置</Tag>
            )}
            <Button icon={<ReloadOutlined />} onClick={() => loadData(currentId)}>刷新</Button>
          </Space>
        }
      >
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {templates.map(t => (
            <Button key={t.id} onClick={() => handleApplyTemplate(t)} disabled={submitting}>
              {t.industry} 模板（{t.version}）
            </Button>
          ))}
          {!templates.length && (
            <Typography.Text type="secondary">暂无可用模板</Typography.Text>
          )}
        </div>
        <Typography.Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 12 }}>
          点击模板即向当前企业下发该行业的服务分析规则，企业后台可继续微调。
        </Typography.Text>
      </Card>

      <Card
        title="固件批次"
        extra={
          <Space>
            <Button
              icon={<PlusOutlined />}
              onClick={() => { setSelectedIds([]); batchForm.resetFields(); setBatchOpen(true) }}
              disabled={!firmwares.length}
            >
              灰度发布
            </Button>
          </Space>
        }
      >
        <Table
          dataSource={firmwares}
          columns={columns}
          rowKey="device_id"
          loading={loading}
          size="middle"
          pagination={false}
          locale={{ emptyText: '该企业暂无设备' }}
        />
      </Card>

      <Modal
        title={`发布固件 · ${releasing?.sn || ''}`}
        open={releaseOpen}
        onCancel={() => setReleaseOpen(false)}
        onOk={() => releaseForm.submit()}
        confirmLoading={submitting}
      >
        <Form form={releaseForm} layout="vertical" onFinish={handleRelease} style={{ marginTop: 8 }}>
          <Form.Item
            name="desired_version"
            label="目标固件版本"
            rules={[
              { required: true, message: '请输入目标版本' },
              { pattern: /^[A-Za-z0-9._-]{1,16}$/, message: '字母数字点下划线，≤16位' },
            ]}
          >
            <Input placeholder="如 1.2.0" maxLength={16} />
          </Form.Item>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            设备在空闲且电量充足时接收版本任务并回执升级结果。
          </Typography.Text>
        </Form>
      </Modal>

      <Modal
        title="灰度固件发布"
        open={batchOpen}
        onCancel={() => setBatchOpen(false)}
        onOk={() => batchForm.submit()}
        confirmLoading={submitting}
      >
        <Form form={batchForm} layout="vertical" onFinish={handleBatch} style={{ marginTop: 8 }}>
          <Form.Item
            name="desired_version"
            label="目标版本"
            rules={[
              { required: true, message: '请输入目标版本' },
              { pattern: /^[A-Za-z0-9._-]{1,16}$/, message: '字母数字点下划线，≤16位' },
            ]}
          >
            <Input placeholder="如 1.2.0" maxLength={16} />
          </Form.Item>
          <Form.Item label="本批设备">
            <div style={{ maxHeight: 240, overflow: 'auto' }}>
              {firmwares.map(f => (
                <div key={f.device_id} style={{ padding: '4px 0' }}>
                  <Checkbox
                    checked={selectedIds.includes(f.device_id)}
                    onChange={(e) => {
                      setSelectedIds(prev =>
                        e.target.checked
                          ? [...prev, f.device_id]
                          : prev.filter(id => id !== f.device_id)
                      )
                    }}
                  >
                    {f.sn}（实装 {f.actual_version}）
                  </Checkbox>
                </div>
              ))}
            </div>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              已选 {selectedIds.length} / {firmwares.length} 台
            </Typography.Text>
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  )
}
