import { useCallback, useEffect, useState } from 'react'
import {
  Button, Card, DatePicker, Form, Input, InputNumber, Modal, Space,
  Table, Tag, Tooltip, Typography, message,
} from 'antd'
import { DeleteOutlined, PlusOutlined, ReloadOutlined, RightOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { fetchTenants, createTenant, removeTenant } from '../../api/tenant'

const STATUS_COLOR = { 0: 'red', 1: 'green' }
const STATUS_TEXT = { 0: '已停用', 1: '已开通' }

export default function Tenants() {
  const navigate = useNavigate()
  const [list, setList] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [loading, setLoading] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [createForm] = Form.useForm()
  const [delTarget, setDelTarget] = useState(null)
  const [delName, setDelName] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchTenants({ page, page_size: pageSize })
      setList(data?.list || [])
      setTotal(data?.total || 0)
    } catch (e) {
      // 拦截器已提示
    } finally {
      setLoading(false)
    }
  }, [page, pageSize])

  useEffect(() => {
    load()
  }, [load])

  const openCreate = () => {
    createForm.resetFields()
    setCreateOpen(true)
  }

  const deleteDisabledReason = (r) => {
    if (r.status === 1) return '请先停用该企业'
    if ((r.device_count ?? 0) > 0) return `名下还有 ${r.device_count} 台设备，请先回收或移出`
    return ''
  }

  const handleDelete = async () => {
    if (!delTarget) return
    setSubmitting(true)
    try {
      await removeTenant(delTarget.id)
      message.success(`已删除企业 ${delTarget.name}`)
      setDelTarget(null)
      setDelName('')
      setPage(1)
      load()
    } catch (e) {
      // 拦截器已提示
    } finally {
      setSubmitting(false)
    }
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
        minutes_quota: values.minutes_quota ?? 0,
        expire_time: values.expire_time
          ? values.expire_time.format('YYYY-MM-DD HH:mm:ss')
          : '',
      })
      message.success('租户开通成功')
      setCreateOpen(false)
      load()
    } catch (e) {
      // 拦截器已提示（如编码重复等业务报错）
    } finally {
      setSubmitting(false)
    }
  }

  const columns = [
    {
      title: '企业名称',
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
      title: '服务状态',
      dataIndex: 'status',
      width: 100,
      render: (s) => <Tag color={STATUS_COLOR[s]}>{STATUS_TEXT[s]}</Tag>,
    },
    { title: '设备总数', dataIndex: 'device_count', width: 100 },
    {
      title: '在线',
      dataIndex: 'device_online_count',
      width: 90,
      render: (v) => <span style={{ color: (v ?? 0) > 0 ? '#52c41a' : '#8c8c8c' }}>{v ?? 0}</span>,
    },
    { title: '已领用', dataIndex: 'device_bound_count', width: 90 },
    {
      title: '到期',
      dataIndex: 'expire_time',
      width: 115,
      render: (v) => (v ? v.slice(0, 10) : '长期'),
    },
    {
      title: '操作',
      width: 200,
      render: (_, r) => {
        const reason = deleteDisabledReason(r)
        return (
          <Space>
            <Button
              type="link"
              size="small"
              onClick={() => navigate(`/devices?tenant_id=${r.id}`)}
            >
              查看设备 <RightOutlined style={{ fontSize: 10 }} />
            </Button>
            <Button
              type="link"
              size="small"
              onClick={() => navigate(`/services?tenant_id=${r.id}`)}
            >
              服务详情
            </Button>
            <Tooltip title={reason || undefined}>
              <Button
                type="link"
                size="small"
                danger
                icon={<DeleteOutlined />}
                disabled={!!reason}
                onClick={() => { setDelTarget(r); setDelName('') }}
              >
                删除
              </Button>
            </Tooltip>
          </Space>
        )
      },
    },
  ]

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>关联租户</h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          按企业查看设备交付与使用情况（共 {total} 家）
        </p>
      </div>

      <Card>
        <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
          <span />
          <Space>
            <Button icon={<ReloadOutlined />} onClick={load}>刷新</Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              开通企业
            </Button>
          </Space>
        </div>
        <Table
          dataSource={list}
          columns={columns}
          rowKey="id"
          loading={loading}
          size="middle"
          pagination={
            total > pageSize
              ? {
                  current: page,
                  pageSize,
                  total,
                  showSizeChanger: false,
                  onChange: (p) => setPage(p),
                }
              : false
          }
          locale={{ emptyText: '暂无关联企业' }}
        />
      </Card>

      <Modal
        title="删除企业"
        open={!!delTarget}
        onCancel={() => { setDelTarget(null); setDelName('') }}
        onOk={handleDelete}
        okText="确认删除"
        okButtonProps={{ danger: true, disabled: delName !== delTarget?.name, loading: submitting }}
        cancelButtonProps={{ disabled: submitting }}
      >
        <Space direction="vertical" size={8} style={{ width: '100%', marginTop: 8 }}>
          <Typography.Text>
            将永久删除 <Typography.Text strong>{delTarget?.name}</Typography.Text> 及其全部员工档案、
            通知回执、接待记录、审计日志，该操作不可恢复。
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            删除前置条件已校验：企业已停用、名下无绑定设备。
          </Typography.Text>
          <Input
            placeholder={`输入企业名称「${delTarget?.name || ''}」以确认`}
            value={delName}
            onChange={e => setDelName(e.target.value)}
          />
        </Space>
      </Modal>

      <Modal
        title="开通企业服务"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={() => createForm.submit()}
        confirmLoading={submitting}
        width={560}
      >
        <Form form={createForm} layout="vertical" onFinish={handleCreate} style={{ marginTop: 8 }}>
          <Form.Item
            name="name"
            label="企业名称"
            rules={[{ required: true, message: '请输入企业名称' }]}
          >
            <Input placeholder="如：星辰科技" maxLength={64} />
          </Form.Item>
          <Space size={16} style={{ display: 'flex' }}>
            <Form.Item
              name="contact_name"
              label="联系人"
              style={{ flex: 1 }}
            >
              <Input placeholder="联系人姓名" maxLength={32} />
            </Form.Item>
            <Form.Item name="contact_phone" label="联系电话" style={{ flex: 1 }}>
              <Input placeholder="联系电话" maxLength={20} />
            </Form.Item>
          </Space>
          <Form.Item
            name="admin_phone"
            label="企业管理员手机号"
            extra="开通后该手机号将自动创建为企业管理员，可登录企业管理后台"
          >
            <Input placeholder="管理员登录手机号" maxLength={11} />
          </Form.Item>
          <Space size={16} style={{ display: 'flex' }}>
            <Form.Item name="device_quota" label="设备额度" initialValue={0} style={{ flex: 1 }}
              extra="0 = 不限">
              <InputNumber min={0} max={100000} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="minutes_quota" label="分析分钟额度" initialValue={0} style={{ flex: 1 }}
              extra="0 = 不限">
              <InputNumber min={0} max={100000000} style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          <Form.Item name="expire_time" label="服务到期时间">
            <DatePicker showTime style={{ width: '100%' }} placeholder="不填 = 长期" />
          </Form.Item>
        </Form>
      </Modal>
    </Space>
  )
}
