import { useCallback, useEffect, useState } from 'react'
import {
  Button, Card, Col, DatePicker, Drawer, Form, Input, InputNumber, Popconfirm,
  Row, Select, Space, Statistic, Table, Tag, Typography, message,
} from 'antd'
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { fetchTenants, createTenant, updateTenant } from '../../api/tenant'

const STATUS_TEXT = { 0: '已停用', 1: '正常' }
const STATUS_COLOR = { 0: 'red', 1: 'green' }

export default function Tenants() {
  const [list, setList] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState(null)
  const [stats, setStats] = useState({ total: 0, active: 0, disabled: 0 })

  const [createOpen, setCreateOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)

  const [createForm] = Form.useForm()
  const [editForm] = Form.useForm()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, page_size: pageSize }
      if (keyword) params.keyword = keyword
      if (status !== null) params.status = status
      const data = await fetchTenants(params)
      setList(data?.list || [])
      setTotal(data?.total || 0)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, keyword, status])

  const loadStats = useCallback(async () => {
    try {
      const [all, active, disabled] = await Promise.all([
        fetchTenants({ page: 1, page_size: 1 }),
        fetchTenants({ page: 1, page_size: 1, status: 1 }),
        fetchTenants({ page: 1, page_size: 1, status: 0 }),
      ])
      setStats({
        total: all?.total || 0,
        active: active?.total || 0,
        disabled: disabled?.total || 0,
      })
    } catch (e) {
      // 拦截器已提示
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    loadStats()
  }, [loadStats])

  const handleSearch = (value) => {
    setKeyword(value)
    setPage(1)
  }

  const handleStatusChange = (value) => {
    setStatus(value ?? null)
    setPage(1)
  }

  const handleCreate = async (values) => {
    setSubmitting(true)
    try {
      await createTenant({
        name: values.name,
        code: values.code || '',
        contact_name: values.contact_name || '',
        contact_phone: values.contact_phone || '',
        admin_phone: values.admin_phone || '',
        device_quota: values.device_quota ?? 0,
        expire_time: values.expire_time
          ? values.expire_time.format('YYYY-MM-DD HH:mm:ss')
          : '',
      })
      message.success('租户开通成功')
      setCreateOpen(false)
      createForm.resetFields()
      load()
      loadStats()
    } catch (e) {
      // 拦截器已提示（如编码重复等业务报错）
    } finally {
      setSubmitting(false)
    }
  }

  const openEdit = (record) => {
    setEditing(record)
    editForm.setFieldsValue({
      name: record.name,
      contact_name: record.contact_name || '',
      contact_phone: record.contact_phone || '',
      device_quota: record.device_quota ?? 0,
      expire_time: record.expire_time ? dayjs(record.expire_time) : null,
    })
    setEditOpen(true)
  }

  const closeEdit = () => {
    setEditOpen(false)
    setEditing(null)
    editForm.resetFields()
  }

  const handleEdit = async (values) => {
    setSubmitting(true)
    try {
      await updateTenant(editing.id, {
        name: values.name,
        contact_name: values.contact_name || '',
        contact_phone: values.contact_phone || '',
        device_quota: values.device_quota ?? 0,
        expire_time: values.expire_time
          ? values.expire_time.format('YYYY-MM-DD HH:mm:ss')
          : '',
      })
      message.success('租户信息已更新')
      closeEdit()
      load()
    } catch (e) {
      // 拦截器已提示（额度/设备占用等业务报错）
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggle = async (record) => {
    setActionLoading(true)
    try {
      const next = record.status === 1 ? 0 : 1
      await updateTenant(record.id, { status: next })
      message.success(next === 1 ? '租户已启用' : '租户已停用')
      load()
      loadStats()
    } catch (e) {
      // 拦截器已提示（如"有 N 台已领用设备"）
    } finally {
      setActionLoading(false)
    }
  }

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 60 },
    {
      title: '企业',
      dataIndex: 'name',
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>{r.name}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {r.code}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 90,
      render: (s) => <Tag color={STATUS_COLOR[s]}>{STATUS_TEXT[s]}</Tag>,
    },
    {
      title: '联系人',
      width: 150,
      render: (_, r) => (
        <Space direction="vertical" size={0}>
          <span>{r.contact_name || '-'}</span>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {r.contact_phone || ''}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: '设备 / 额度',
      width: 120,
      render: (_, r) => {
        const quota = r.device_quota === 0 || r.device_quota === null ? '不限' : r.device_quota
        return `${r.device_count} 台 / ${quota}`
      },
    },
    { title: '员工', dataIndex: 'employee_count', width: 70 },
    { title: '管理员', dataIndex: 'admin_count', width: 70 },
    {
      title: '到期',
      dataIndex: 'expire_time',
      width: 110,
      render: (v) => v || '长期',
    },
    { title: '创建时间', dataIndex: 'create_time', width: 165 },
    {
      title: '操作',
      width: 150,
      fixed: 'right',
      render: (_, r) => (
        <Space>
          <Button size="small" onClick={() => openEdit(r)}>
            编辑
          </Button>
          <Popconfirm
            title={r.status === 1 ? '确认停用该租户？' : '确认启用该租户？'}
            description={r.status === 1 ? '若有员工已领用设备，将无法停用' : undefined}
            onConfirm={() => handleToggle(r)}
            okText="确认"
            cancelText="取消"
          >
            <Button size="small" danger={r.status === 1} loading={actionLoading}>
              {r.status === 1 ? '停用' : '启用'}
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Row gutter={16}>
        <Col span={8}>
          <Card size="small">
            <Statistic title="租户总数" value={stats.total} />
          </Card>
        </Col>
        <Col span={8}>
          <Card size="small">
            <Statistic title="正常" value={stats.active} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
        <Col span={8}>
          <Card size="small">
            <Statistic title="已停用" value={stats.disabled} valueStyle={{ color: '#cf1322' }} />
          </Card>
        </Col>
      </Row>

      <Card size="small">
        <Space style={{ marginBottom: 16 }} wrap>
          <Input.Search
            placeholder="企业名称 / 编码 / 联系电话"
            allowClear
            style={{ width: 260 }}
            onSearch={handleSearch}
          />
          <Select
            placeholder="状态"
            allowClear
            style={{ width: 120 }}
            options={[
              { value: 1, label: '正常' },
              { value: 0, label: '已停用' },
            ]}
            onChange={handleStatusChange}
          />
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              load()
              loadStats()
            }}
          >
            刷新
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            开通租户
          </Button>
        </Space>
        <Table
          rowKey="id"
          size="middle"
          loading={loading}
          columns={columns}
          dataSource={list}
          scroll={{ x: 1100 }}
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
        title="开通租户"
        open={createOpen}
        width={420}
        forceRender
        onClose={() => {
          setCreateOpen(false)
          createForm.resetFields()
        }}
      >
        <Form form={createForm} layout="vertical" onFinish={handleCreate}>
          <Form.Item
            name="name"
            label="企业名称"
            rules={[
              { required: true, message: '请输入企业名称' },
              { max: 64, message: '最长 64 字' },
            ]}
          >
            <Input placeholder="企业名称" maxLength={64} />
          </Form.Item>
          <Form.Item
            name="code"
            label="租户编码"
            rules={[{ pattern: /^[A-Za-z0-9_-]{2,32}$/, message: '仅字母数字下划线，2-32 位' }]}
          >
            <Input placeholder="留空自动生成" maxLength={32} />
          </Form.Item>
          <Form.Item name="contact_name" label="联系人">
            <Input placeholder="联系人姓名" maxLength={32} />
          </Form.Item>
          <Form.Item name="contact_phone" label="联系电话">
            <Input placeholder="联系电话" maxLength={20} />
          </Form.Item>
          <Form.Item
            name="admin_phone"
            label="管理员手机号"
            extra="可选，开通时自动创建该企业的管理员账号"
            rules={[{ pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确' }]}
          >
            <Input placeholder="企业管理员手机号" maxLength={11} />
          </Form.Item>
          <Form.Item
            name="device_quota"
            label="设备额度"
            initialValue={0}
            extra="0 = 不限"
          >
            <InputNumber min={0} max={100000} style={{ width: '100%' }} precision={0} />
          </Form.Item>
          <Form.Item name="expire_time" label="服务到期时间" extra="留空 = 长期">
            <DatePicker
              showTime={{ format: 'HH:mm:ss' }}
              format="YYYY-MM-DD HH:mm:ss"
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, marginTop: 8 }}>
            <Button type="primary" htmlType="submit" block loading={submitting}>
              开通
            </Button>
          </Form.Item>
        </Form>
      </Drawer>

      <Drawer
        title={`编辑租户：${editing?.name || ''}`}
        open={editOpen}
        width={420}
        forceRender
        onClose={closeEdit}
      >
        <Form form={editForm} layout="vertical" onFinish={handleEdit}>
          <Form.Item
            name="name"
            label="企业名称"
            rules={[
              { required: true, message: '请输入企业名称' },
              { max: 64, message: '最长 64 字' },
            ]}
          >
            <Input maxLength={64} />
          </Form.Item>
          <Form.Item name="contact_name" label="联系人">
            <Input maxLength={32} />
          </Form.Item>
          <Form.Item name="contact_phone" label="联系电话">
            <Input maxLength={20} />
          </Form.Item>
          <Form.Item
            name="device_quota"
            label="设备额度"
            extra="0 = 不限；不能低于当前已分配设备数"
          >
            <InputNumber min={0} max={100000} style={{ width: '100%' }} precision={0} />
          </Form.Item>
          <Form.Item name="expire_time" label="服务到期时间" extra="清空 = 长期">
            <DatePicker
              showTime={{ format: 'HH:mm:ss' }}
              format="YYYY-MM-DD HH:mm:ss"
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, marginTop: 8 }}>
            <Button type="primary" htmlType="submit" block loading={submitting}>
              保存
            </Button>
          </Form.Item>
        </Form>
      </Drawer>
    </Space>
  )
}
