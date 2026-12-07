import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Button, Card, Form, Input, Modal, Select, Space, Table, Tag, Typography, message,
} from 'antd'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { useSearchParams } from 'react-router-dom'
import { fetchTickets, fetchAbnormal, createTicket, resolveTicket } from '../../api/ticket'
import { fetchTenants } from '../../api/tenant'

const STATUS_COLOR = { 1: 'orange', 2: 'green' }
const STATUS_TEXT = { 1: '处理中', 2: '已闭环' }

export default function Jobs() {
  const [searchParams] = useSearchParams()
  const [tenants, setTenants] = useState([])
  const [currentId, setCurrentId] = useState(null)
  const [abnormalDevices, setAbnormalDevices] = useState([])
  const [failures, setFailures] = useState(0)
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(null) // { target } 预填
  const [resolving, setResolving] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [createForm] = Form.useForm()
  const [resolveForm] = Form.useForm()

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
      const [abnormal, ticketList] = await Promise.all([
        fetchAbnormal(tid),
        fetchTickets({ tenant_id: tid, page: 1, page_size: 100 }),
      ])
      setAbnormalDevices(abnormal?.devices || [])
      setFailures(abnormal?.failures || 0)
      setTickets(ticketList?.list || [])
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

  const openCreate = (target = '') => {
    createForm.resetFields()
    createForm.setFieldsValue({ target })
    setCreating({ target })
    setCreateOpen(true)
  }

  const handleCreate = async (values) => {
    setSubmitting(true)
    try {
      await createTicket({
        tenant_id: currentId,
        target: values.target,
        summary: values.summary,
        owner: values.owner,
      })
      message.success('工单已创建')
      setCreateOpen(false)
      loadData(currentId)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setSubmitting(false)
    }
  }

  const openResolve = (record) => {
    resolveForm.resetFields()
    setResolving(record)
  }

  const handleResolve = async (values) => {
    setSubmitting(true)
    try {
      await resolveTicket(resolving.id, values.result)
      message.success('工单已闭环')
      setResolving(null)
      loadData(currentId)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setSubmitting(false)
    }
  }

  const abnormalColumns = [
    { title: '对象', dataIndex: 'sn', width: 160 },
    { title: '原因', dataIndex: 'reason', width: 140 },
    {
      title: '处理',
      render: (_, r) => (
        <Button type="link" size="small" onClick={() => openCreate(r.sn)}>
          派单
        </Button>
      ),
    },
  ]

  const ticketColumns = [
    { title: '对象', dataIndex: 'target', width: 150 },
    { title: '故障', dataIndex: 'summary' },
    { title: '责任人', dataIndex: 'owner', width: 110 },
    {
      title: '结果',
      dataIndex: 'result',
      width: 200,
      render: (v) => v || '—',
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (s) => <Tag color={STATUS_COLOR[s]}>{STATUS_TEXT[s] || s}</Tag>,
    },
    {
      title: '操作',
      width: 120,
      render: (_, r) =>
        r.status === 1 ? (
          <Button type="link" size="small" onClick={() => openResolve(r)}>
            登记处理结果
          </Button>
        ) : (
          '—'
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
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>告警与工单</h2>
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
        title={`待排查异常（${abnormalDevices.length} 台设备${failures > 0 ? ` · ${failures} 个失败任务` : ''}）`}
      >
        <Table
          dataSource={abnormalDevices}
          columns={abnormalColumns}
          rowKey="sn"
          loading={loading}
          size="middle"
          pagination={false}
          locale={{ emptyText: '当前无待排查异常' }}
        />
        {failures > 0 && (
          <div style={{ marginTop: 12 }}>
            <Button type="link" size="small" onClick={() => openCreate('分析服务')}>
              派单排查 {failures} 个录音转写失败任务 →
            </Button>
          </div>
        )}
      </Card>

      <Card
        title="服务工单"
        extra={
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => loadData(currentId)}>刷新</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => openCreate('')}>
              新建工单
            </Button>
          </Space>
        }
      >
        <Table
          dataSource={tickets}
          columns={ticketColumns}
          rowKey="id"
          loading={loading}
          size="middle"
          pagination={tickets.length > 10 ? { pageSize: 10 } : false}
          locale={{ emptyText: '暂无工单' }}
        />
      </Card>

      <Modal
        title="派发工单"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={() => createForm.submit()}
        confirmLoading={submitting}
      >
        <Form form={createForm} layout="vertical" onFinish={handleCreate} style={{ marginTop: 8 }}>
          <Form.Item
            name="target"
            label="设备或任务"
            rules={[{ required: true, message: '请输入目标对象' }]}
          >
            <Input placeholder="设备SN或任务名" maxLength={64} />
          </Form.Item>
          <Form.Item
            name="summary"
            label="故障描述"
            rules={[{ required: true, message: '请输入故障描述' }]}
          >
            <Input.TextArea rows={3} placeholder="问题描述" maxLength={255} />
          </Form.Item>
          <Form.Item
            name="owner"
            label="责任人"
            rules={[{ required: true, message: '请输入责任人' }]}
          >
            <Input placeholder="跟进责任人" maxLength={32} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={`关闭工单 · ${resolving?.target || ''}`}
        open={!!resolving}
        onCancel={() => setResolving(null)}
        onOk={() => resolveForm.submit()}
        confirmLoading={submitting}
        okText="确认闭环"
      >
        <Form form={resolveForm} layout="vertical" onFinish={handleResolve} style={{ marginTop: 8 }}>
          <Form.Item
            name="result"
            label="处理结果"
            rules={[{ required: true, message: '请输入处理结果' }]}
          >
            <Input.TextArea rows={3} placeholder="处理结果与结论" maxLength={255} />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  )
}
