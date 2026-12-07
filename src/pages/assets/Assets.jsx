import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Button, Card, Checkbox, Form, Input, Modal, Popconfirm, Select, Space, Table,
  Tag, Typography, message,
} from 'antd'
import { PlusOutlined, EditOutlined, ReloadOutlined } from '@ant-design/icons'
import { useSearchParams } from 'react-router-dom'
import {
  fetchDevices, createDevice, assignDevice, recoverDevice, lostDevice, batchAssignDevice,
} from '../../api/device'
import { fetchTenants } from '../../api/tenant'

function stateLabel(d) {
  if (d.is_lost === 1) return <Tag color="orange">已挂失</Tag>
  if (!d.tenant_id) return <Tag>未分配</Tag>
  if (d.bind_user_id > 0) return <Tag color="green">已激活</Tag>
  return <Tag color="blue">待领用</Tag>
}

function fmtTime(v) {
  return v ? v.slice(5, 16) : '—'
}

export default function Assets() {
  const [searchParams] = useSearchParams()
  const [tenants, setTenants] = useState([])
  const [currentId, setCurrentId] = useState(null)
  const [rows, setRows] = useState([])
  const [free, setFree] = useState([])
  const [loading, setLoading] = useState(false)
  const [entryOpen, setEntryOpen] = useState(false) // 单台入库
  const [batchOpen, setBatchOpen] = useState(false) // 批量入库
  const [assignOpen, setAssignOpen] = useState(false) // 批量分配
  const [recovering, setRecovering] = useState(null) // 回收确认目标
  const [selectedSns, setSelectedSns] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [entryForm] = Form.useForm()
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

  const loadDevices = useCallback(async (tid) => {
    if (!tid) return
    setLoading(true)
    try {
      const [tenantDevices, freeDevices] = await Promise.all([
        fetchDevices({ tenant_id: tid, page: 1, page_size: 200 }),
        fetchDevices({ tenant_id: 0, page: 1, page_size: 200 }),
      ])
      setRows(tenantDevices?.list || [])
      setFree(freeDevices?.list || [])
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
    if (currentId) loadDevices(currentId)
  }, [currentId, loadDevices])

  const current = useMemo(() => tenants.find(t => t.id === currentId) || null, [tenants, currentId])

  const openEntry = () => {
    entryForm.resetFields()
    setEntryOpen(true)
  }

  const openBatch = () => {
    batchForm.resetFields()
    setBatchOpen(true)
  }

  const handleEntry = async (values) => {
    setSubmitting(true)
    try {
      await createDevice({ sn: values.sn, model: values.model || '' })
      message.success('入库成功')
      setEntryOpen(false)
      loadDevices(currentId)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setSubmitting(false)
    }
  }

  const handleBatch = async (values) => {
    const sns = values.sns
      .split(/[\n,，\s]+/)
      .map(s => s.trim())
      .filter(Boolean)
    if (!sns.length) {
      message.error('请输入至少一个设备序列号')
      return
    }
    setSubmitting(true)
    try {
      const data = await createDevice({ sn: sns })
      message.success(`批量入库完成，成功 ${data?.imported ?? sns.length} 台`)
      setBatchOpen(false)
      loadDevices(currentId)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setSubmitting(false)
    }
  }

  const handleAssignOne = async (record) => {
    setSubmitting(true)
    try {
      await assignDevice(record.id, currentId)
      message.success(`已分配给 ${current?.name || '当前企业'}`)
      loadDevices(currentId)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setSubmitting(false)
    }
  }

  const handleBatchAssign = async () => {
    if (!selectedSns.length) {
      message.error('请勾选至少一台设备')
      return
    }
    setSubmitting(true)
    try {
      await batchAssignDevice(currentId, selectedSns)
      message.success('批量分配完成')
      setAssignOpen(false)
      setSelectedSns([])
      loadDevices(currentId)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setSubmitting(false)
    }
  }

  const handleLost = async (record, lost) => {
    setSubmitting(true)
    try {
      await lostDevice(record.id, lost)
      message.success(lost ? '设备已挂失' : '已解除挂失')
      loadDevices(currentId)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setSubmitting(false)
    }
  }

  const handleRecover = async () => {
    if (!recovering) return
    setSubmitting(true)
    try {
      await recoverDevice(recovering.id)
      message.success('已回收入库')
      setRecovering(null)
      loadDevices(currentId)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setSubmitting(false)
    }
  }

  const columns = [
    { title: '编号', dataIndex: 'sn', width: 160 },
    { title: '状态', key: 'state', width: 100, render: (_, d) => stateLabel(d) },
    {
      title: '电量 / 心跳',
      key: 'telemetry',
      width: 180,
      render: (_, d) => (
        d.battery_level != null || d.last_heartbeat
          ? `${d.battery_level ?? '—'}% · ${fmtTime(d.last_heartbeat)}`
          : '—'
      ),
    },
    {
      title: '操作',
      render: (_, d) => {
        if (!d.tenant_id) {
          return (
            <Button type="link" size="small" disabled={submitting}
              onClick={() => handleAssignOne(d)}>
              分配至当前企业
            </Button>
          )
        }
        return (
          <Space>
            <Button type="link" size="small" danger={d.is_lost !== 1} disabled={submitting}
              onClick={() => handleLost(d, d.is_lost === 1 ? 0 : 1)}>
              {d.is_lost === 1 ? '解除挂失' : '挂失'}
            </Button>
            <Button type="link" size="small" disabled={submitting}
              onClick={() => setRecovering(d)}>
              办理回收
            </Button>
          </Space>
        )
      },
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
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>资产交付</h2>
          <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
            当前范围 · {current?.name || '—'}（含空闲库存 {free.length} 台）
          </p>
        </div>
        <Select
          style={{ width: 200 }}
          placeholder="运营企业范围"
          showSearch
          optionFilterProp="label"
          value={currentId ?? undefined}
          options={tenants.map(t => ({ value: t.id, label: t.name }))}
          onChange={(id) => { setCurrentId(id); load(id) }}
        />
      </div>

      <Card
        title="设备资产"
        extra={
          <Space>
            <Button onClick={openBatch}>批量入库</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openEntry}>单台入库</Button>
            <Button icon={<ReloadOutlined />} onClick={() => loadDevices(currentId)}>刷新</Button>
          </Space>
        }
      >
        <Table
          dataSource={rows}
          columns={columns}
          rowKey="id"
          loading={loading}
          size="middle"
          pagination={false}
          locale={{ emptyText: '该企业暂无设备' }}
        />
      </Card>

      {free.length > 0 && (
        <Card
          size="small"
          title={
            <Space>
              <span>空闲库存</span>
              <Tag color="default">{free.length} 台待分配</Tag>
            </Space>
          }
          extra={
            <Button icon={<EditOutlined />} onClick={() => { setSelectedSns([]); setAssignOpen(true) }}>
              批量分配
            </Button>
          }
        >
          <Table
            dataSource={free}
            rowKey="id"
            size="middle"
            pagination={false}
            columns={[
              { title: '编号', dataIndex: 'sn', width: 180 },
              {
                title: '型号',
                dataIndex: 'model',
                width: 140,
                render: v => v || '—',
              },
              { title: '状态', render: () => <Tag>待分配</Tag>, width: 100 },
              {
                title: '操作',
                render: (_, d) => (
                  <Popconfirm
                    title={`确认把 ${d.sn} 分配给 ${current?.name || '当前企业'}？`}
                    okText="分配"
                    cancelText="取消"
                    onConfirm={() => handleAssignOne(d)}
                  >
                    <Button type="link" size="small" disabled={submitting}>
                      分配至当前企业
                    </Button>
                  </Popconfirm>
                ),
              },
            ]}
          />
        </Card>
      )}

      <Modal
        title="单台设备入库"
        open={entryOpen}
        onCancel={() => setEntryOpen(false)}
        onOk={() => entryForm.submit()}
        confirmLoading={submitting}
      >
        <Form form={entryForm} layout="vertical" onFinish={handleEntry} style={{ marginTop: 8 }}>
          <Form.Item
            name="sn"
            label="设备序列号"
            rules={[
              { required: true, message: '请输入设备序列号' },
              { pattern: /^[A-Za-z0-9_-]{3,40}$/, message: '只能含字母数字下划线（3-40位）' },
            ]}
          >
            <Input placeholder="如 SN-B010" maxLength={40} />
          </Form.Item>
          <Form.Item name="model" label="型号（选填）">
            <Input placeholder="设备型号" maxLength={32} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="批量设备入库"
        open={batchOpen}
        onCancel={() => setBatchOpen(false)}
        onOk={() => batchForm.submit()}
        confirmLoading={submitting}
      >
        <Form form={batchForm} layout="vertical" onFinish={handleBatch} style={{ marginTop: 8 }}>
          <Form.Item
            name="sns"
            label="设备序列号列表"
            rules={[{ required: true, message: '请输入设备序列号' }]}
            extra="每行一个，或用逗号分隔；单次最多 200 台"
          >
            <Input.TextArea
              rows={6}
              placeholder={'SN-B010\nSN-B011\nSN-B012'}
            />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={`批量分配至 ${current?.name || ''}`}
        open={assignOpen}
        onCancel={() => setAssignOpen(false)}
        onOk={handleBatchAssign}
        confirmLoading={submitting}
        okText="确认分配"
      >
        <div style={{ maxHeight: 320, overflow: 'auto' }}>
          {free.map(d => (
            <div key={d.id} style={{ padding: '6px 0' }}>
              <Checkbox
                checked={selectedSns.includes(d.sn)}
                onChange={(e) => {
                  setSelectedSns(prev =>
                    e.target.checked ? [...prev, d.sn] : prev.filter(s => s !== d.sn)
                  )
                }}
              >
                {d.sn}
              </Checkbox>
            </div>
          ))}
        </div>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          已选 {selectedSns.length} / {free.length} 台
        </Typography.Text>
      </Modal>

      <Modal
        title="回收或换机"
        open={!!recovering}
        onCancel={() => setRecovering(null)}
        onOk={handleRecover}
        confirmLoading={submitting}
        okText="确认回收"
        okButtonProps={{ danger: true }}
      >
        {recovering && (
          <>
            <div style={{
              background: '#fff7e6', border: '1px solid #ffd591', borderRadius: 8,
              padding: '10px 12px', marginBottom: 12, fontSize: 13,
            }}>
              {recovering.bind_user_id > 0
                ? `该设备当前处于领用状态，回收将立即撤销旧设备凭据。`
                : '该设备处于待领用状态。'}
              领用中的设备仍有待核验录音时，录音将保留在原企业待核验队列。
            </div>
            <p style={{ fontSize: 13 }}>
              <Typography.Text strong>{recovering.sn}</Typography.Text> 回收后将释放归属。
            </p>
            <Checkbox
              checked
              disabled
              style={{ fontSize: 13 }}
            >
              已核验待传数据，已清理设备身份和网络凭据
            </Checkbox>
          </>
        )}
      </Modal>
    </Space>
  )
}
