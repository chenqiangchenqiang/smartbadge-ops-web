import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Alert, Button, Card, Col, Drawer, Form, Input, List, Modal, Popconfirm,
  Row, Select, Space, Statistic, Table, Tabs, Tag, Typography, message,
} from 'antd'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { fetchDevices, createDevice, assignDevice, recoverDevice } from '../../api/device'
import { fetchTenants } from '../../api/tenant'

const STATUS_TEXT = { 0: '在库', 1: '已分配', 2: '已领用' }
const STATUS_COLOR = { 0: 'default', 1: 'blue', 2: 'green' }

export default function Devices() {
  const [list, setList] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [tenantId, setTenantId] = useState(() => {
    const fromUrl = Number(new URLSearchParams(window.location.hash.split('?')[1] || '').get('tenant_id'))
    return fromUrl > 0 ? fromUrl : -1
  })
  const [status, setStatus] = useState(null)
  const [stats, setStats] = useState({ total: 0, inStock: 0, assigned: 0, bound: 0 })

  const [tenantOptions, setTenantOptions] = useState([])

  const [entryOpen, setEntryOpen] = useState(false)
  const [entryTab, setEntryTab] = useState('single')
  const [entryResult, setEntryResult] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [singleForm] = Form.useForm()
  const [batchForm] = Form.useForm()

  const [assignOpen, setAssignOpen] = useState(false)
  const [assigning, setAssigning] = useState(null)
  const [assignTenantId, setAssignTenantId] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, page_size: pageSize }
      if (keyword) params.keyword = keyword
      if (tenantId >= 0) params.tenant_id = tenantId
      if (status !== null) params.status = status
      const data = await fetchDevices(params)
      setList(data?.list || [])
      setTotal(data?.total || 0)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, keyword, tenantId, status])

  const loadStats = useCallback(async () => {
    try {
      const [all, inStock, assigned, bound] = await Promise.all([
        fetchDevices({ page: 1, page_size: 1 }),
        fetchDevices({ page: 1, page_size: 1, status: 0 }),
        fetchDevices({ page: 1, page_size: 1, status: 1 }),
        fetchDevices({ page: 1, page_size: 1, status: 2 }),
      ])
      setStats({
        total: all?.total || 0,
        inStock: inStock?.total || 0,
        assigned: assigned?.total || 0,
        bound: bound?.total || 0,
      })
    } catch (e) {
      // 拦截器已提示
    }
  }, [])

  const loadTenantOptions = useCallback(async () => {
    try {
      const data = await fetchTenants({ page: 1, page_size: 100 })
      setTenantOptions((data?.list || []).map((t) => ({ value: t.id, label: t.name })))
    } catch (e) {
      // 拦截器已提示
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    loadStats()
    loadTenantOptions()
  }, [loadStats, loadTenantOptions])

  const activeTenantOptions = useMemo(
    () =>
      tenantOptions.map((t) => ({
        ...t,
      })),
    [tenantOptions]
  )

  const handleSearch = (value) => {
    setKeyword(value)
    setPage(1)
  }

  const handleTenantChange = (value) => {
    setTenantId(value ?? -1)
    setPage(1)
  }

  const handleStatusChange = (value) => {
    setStatus(value ?? null)
    setPage(1)
  }

  const openEntry = () => {
    setEntryResult(null)
    singleForm.resetFields()
    batchForm.resetFields()
    setEntryOpen(true)
  }

  const handleEntry = async (values) => {
    setSubmitting(true)
    try {
      if (entryTab === 'single') {
        await createDevice({ sn: values.sn, model: values.model || '' })
        message.success('入库成功')
        setEntryOpen(false)
      } else {
        const sns = (values.sns || '')
          .split(/[\n,，;；\s]+/)
          .map((s) => s.trim())
          .filter(Boolean)
        if (sns.length === 0) {
          message.warning('请输入至少一个设备序列号')
          return
        }
        if (sns.length > 200) {
          message.warning('单次最多批量入库 200 台')
          return
        }
        const data = await createDevice({ sn: sns, model: values.model || '' })
        setEntryResult({ imported: data?.imported ?? 0, errors: data?.errors || [] })
        message.success(`批量入库完成，成功 ${data?.imported ?? 0} 台`)
      }
      load()
      loadStats()
    } catch (e) {
      // 拦截器已提示（重复入库等业务报错）
    } finally {
      setSubmitting(false)
    }
  }

  const openAssign = (record) => {
    setAssigning(record)
    setAssignTenantId(null)
    setAssignOpen(true)
  }

  const handleAssign = async () => {
    if (!assignTenantId) {
      message.warning('请选择目标租户')
      return
    }
    setActionLoading(true)
    try {
      await assignDevice(assigning.id, assignTenantId)
      message.success('分配成功')
      setAssignOpen(false)
      setAssigning(null)
      setAssignTenantId(null)
      load()
      loadStats()
    } catch (e) {
      // 拦截器已提示（额度不足 / 租户停用等业务报错）
    } finally {
      setActionLoading(false)
    }
  }

  const handleRecover = async (record) => {
    setActionLoading(true)
    try {
      await recoverDevice(record.id)
      message.success('已回收入库')
      load()
      loadStats()
    } catch (e) {
      // 拦截器已提示（领用中无法回收等业务报错）
    } finally {
      setActionLoading(false)
    }
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    {
      title: '序列号',
      dataIndex: 'sn',
      render: (v) => <Typography.Text copyable={{ text: v }}>{v}</Typography.Text>,
    },
    { title: '型号', dataIndex: 'model', width: 100, render: (v) => v || '-' },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (s) => <Tag color={STATUS_COLOR[s]}>{STATUS_TEXT[s]}</Tag>,
    },
    {
      title: '归属企业',
      dataIndex: 'tenant_name',
      width: 150,
      render: (v, r) =>
        r.tenant_id === null ? (
          <Tag>未分配</Tag>
        ) : (
          v || `#${r.tenant_id}`
        ),
    },
    {
      title: '在线',
      dataIndex: 'is_online',
      width: 80,
      render: (v) => (v ? <Tag color="green">在线</Tag> : <Tag>离线</Tag>),
    },
    { title: '固件版本', dataIndex: 'firmware_version', width: 100, render: (v) => v || '-' },
    { title: '入库时间', dataIndex: 'create_time', width: 165 },
    {
      title: '操作',
      width: 140,
      fixed: 'right',
      render: (_, r) => {
        if (r.tenant_id === null) {
          return (
            <Button size="small" type="primary" ghost onClick={() => openAssign(r)}>
              分配
            </Button>
          )
        }
        if (r.status === 2) {
          return (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              领用中，需企业解绑后回收
            </Typography.Text>
          )
        }
        return (
          <Popconfirm
            title="确认回收该设备？"
            description="回收后回到库存，可重新分配给其他企业"
            onConfirm={() => handleRecover(r)}
            okText="确认"
            cancelText="取消"
          >
            <Button size="small" danger loading={actionLoading}>
              回收
            </Button>
          </Popconfirm>
        )
      },
    },
  ]

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Row gutter={16}>
        <Col span={6}>
          <Card size="small">
            <Statistic title="设备总数" value={stats.total} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic title="在库" value={stats.inStock} valueStyle={{ color: '#595959' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic title="已分配" value={stats.assigned} valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
        <Col span={6}>
          <Card size="small">
            <Statistic title="已领用" value={stats.bound} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
      </Row>

      <Card size="small">
        <Space style={{ marginBottom: 16 }} wrap>
          <Input.Search
            placeholder="SN / 型号"
            allowClear
            style={{ width: 220 }}
            onSearch={handleSearch}
          />
          <Select
            placeholder="归属企业"
            allowClear
            showSearch
            optionFilterProp="label"
            style={{ width: 180 }}
            options={[{ value: 0, label: '未分配' }, ...tenantOptions]}
            onChange={handleTenantChange}
          />
          <Select
            placeholder="状态"
            allowClear
            style={{ width: 110 }}
            options={[
              { value: 0, label: '在库' },
              { value: 1, label: '已分配' },
              { value: 2, label: '已领用' },
            ]}
            onChange={handleStatusChange}
          />
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              load()
              loadStats()
              loadTenantOptions()
            }}
          >
            刷新
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openEntry}>
            设备入库
          </Button>
        </Space>
        <Table
          rowKey="id"
          size="middle"
          loading={loading}
          columns={columns}
          dataSource={list}
          scroll={{ x: 1150 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (p, ps) => {
              setPage(p)
              setPageSize(ps)
            },
          }}
        />
      </Card>

      <Drawer
        title="设备入库"
        open={entryOpen}
        width={480}
        forceRender
        onClose={() => setEntryOpen(false)}
      >
        <Tabs
          activeKey={entryTab}
          onChange={(key) => {
            setEntryTab(key)
            setEntryResult(null)
          }}
          items={[
            {
              key: 'single',
              label: '单台入库',
              children: (
                <Form form={singleForm} layout="vertical" onFinish={handleEntry}>
                  <Form.Item
                    name="sn"
                    label="设备序列号"
                    rules={[{ pattern: /^[A-Za-z0-9_-]{3,40}$/, message: '仅字母数字下划线，3-40 位' }]}
                  >
                    <Input placeholder="如 SN-2026-0001" maxLength={40} />
                  </Form.Item>
                  <Form.Item name="model" label="设备型号">
                    <Input placeholder="如 SB-100" maxLength={64} />
                  </Form.Item>
                  <Form.Item style={{ marginBottom: 0, marginTop: 8 }}>
                    <Button type="primary" htmlType="submit" block loading={submitting}>
                      入库
                    </Button>
                  </Form.Item>
                </Form>
              ),
            },
            {
              key: 'batch',
              label: '批量入库',
              children: (
                <Form form={batchForm} layout="vertical" onFinish={handleEntry}>
                  <Form.Item
                    name="sns"
                    label="设备序列号列表"
                    extra="每行一个（也支持逗号分隔），最多 200 台"
                  >
                    <Input.TextArea
                      rows={10}
                      placeholder={'SN-2026-0001\nSN-2026-0002\nSN-2026-0003'}
                    />
                  </Form.Item>
                  <Form.Item name="model" label="设备型号（共用）">
                    <Input placeholder="如 SB-100" maxLength={64} />
                  </Form.Item>
                  <Form.Item style={{ marginBottom: 0, marginTop: 8 }}>
                    <Button type="primary" htmlType="submit" block loading={submitting}>
                      批量入库
                    </Button>
                  </Form.Item>
                </Form>
              ),
            },
          ]}
        />
        {entryResult && (
          <div style={{ marginTop: 16 }}>
            <Alert
              type={entryResult.errors.length ? 'warning' : 'success'}
              message={`成功入库 ${entryResult.imported} 台，失败 ${entryResult.errors.length} 台`}
              showIcon
            />
            {entryResult.errors.length > 0 && (
              <List
                size="small"
                style={{ marginTop: 8 }}
                header={<Typography.Text type="danger">失败明细</Typography.Text>}
                dataSource={entryResult.errors}
                renderItem={(item) => (
                  <List.Item style={{ padding: '4px 0' }}>
                    <Typography.Text type="danger">{item}</Typography.Text>
                  </List.Item>
                )}
              />
            )}
          </div>
        )}
      </Drawer>

      <Modal
        title={`分配设备：${assigning?.sn || ''}`}
        open={assignOpen}
        onOk={handleAssign}
        onCancel={() => {
          setAssignOpen(false)
          setAssigning(null)
          setAssignTenantId(null)
        }}
        confirmLoading={actionLoading}
        okText="确认分配"
        cancelText="取消"
      >
        <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
          分配后设备归属该企业，可由企业管理员安排员工领用。已停用或额度不足的租户无法分配。
        </Typography.Paragraph>
        <Select
          placeholder="选择目标租户"
          showSearch
          optionFilterProp="label"
          style={{ width: '100%' }}
          value={assignTenantId}
          onChange={setAssignTenantId}
          options={activeTenantOptions}
        />
      </Modal>
    </Space>
  )
}
