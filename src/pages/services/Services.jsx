import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Button, Card, DatePicker, Form, Input, InputNumber, Modal, Select,
  Space, Switch, Tag, Typography, message,
} from 'antd'
import { PlusOutlined, EditOutlined } from '@ant-design/icons'
import { useNavigate, useSearchParams } from 'react-router-dom'
import dayjs from 'dayjs'
import { fetchTenants, createTenant, updateTenant } from '../../api/tenant'

function Facts({ entries }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
        gap: 16,
      }}
    >
      {entries.map(([label, value]) => (
        <Card size="small" key={label}>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {label}
          </Typography.Text>
          <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>{value}</div>
        </Card>
      ))}
    </div>
  )
}

export default function Services() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [tenants, setTenants] = useState([])
  const [currentId, setCurrentId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [editForm] = Form.useForm()
  const [createForm] = Form.useForm()

  const load = useCallback(async () => {
    setLoading(true)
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
    } finally {
      setLoading(false)
    }
  }, [searchParams])

  useEffect(() => {
    load()
  }, [load])

  const current = useMemo(
    () => tenants.find(t => t.id === currentId) || null,
    [tenants, currentId]
  )

  const openEdit = () => {
    if (!current) return
    editForm.setFieldsValue({
      contact_name: current.contact_name || '',
      contact_phone: current.contact_phone || '',
      device_quota: current.device_quota ?? 0,
      minutes_quota: current.minutes_quota ?? 0,
      expire_time: current.expire_time ? dayjs(current.expire_time) : null,
      status: current.status === 1,
    })
    setEditOpen(true)
  }

  const handleEdit = async (values) => {
    setSubmitting(true)
    try {
      await updateTenant(current.id, {
        contact_name: values.contact_name || '',
        contact_phone: values.contact_phone || '',
        device_quota: values.device_quota ?? 0,
        minutes_quota: values.minutes_quota ?? 0,
        expire_time: values.expire_time
          ? values.expire_time.format('YYYY-MM-DD HH:mm:ss')
          : '',
        status: values.status ? 1 : 0,
      })
      message.success('服务权益已更新')
      setEditOpen(false)
      load()
    } catch (e) {
      // 拦截器已提示（额度/设备占用等业务报错）
    } finally {
      setSubmitting(false)
    }
  }

  const openCreate = () => {
    createForm.resetFields()
    setCreateOpen(true)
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
      // 拦截器已提示
    } finally {
      setSubmitting(false)
    }
  }

  if (loading && !tenants.length) {
    return (
      <Card>
        <Typography.Text type="secondary">正在读取关联企业…</Typography.Text>
      </Card>
    )
  }

  if (!tenants.length) {
    return (
      <Card>
        <div style={{ padding: 40, textAlign: 'center' }}>
          <Typography.Title level={5}>当前运营方还没有关联企业</Typography.Title>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            开通企业
          </Button>
        </div>
        <CreateModal
          open={createOpen}
          form={createForm}
          submitting={submitting}
          onCancel={() => setCreateOpen(false)}
          onSubmit={handleCreate}
        />
      </Card>
    )
  }

  const quotaText = (q) => (q > 0 ? q : '不限')

  const factsEntries = current ? [
    ['租户管理员', current.contact_name ? `${current.contact_name}${current.contact_phone ? ' · ' + current.contact_phone : ''}` : '未设置'],
    ['服务状态', <Tag color={current.status === 1 ? 'green' : 'red'}>{current.status === 1 ? '已开通' : '已停用'}</Tag>],
    ['服务截止', current.expire_time ? current.expire_time.slice(0, 10) : '长期'],
    ['设备额度', `${current.device_count} / ${quotaText(current.device_quota)}`],
    ['分析分钟', `${current.used_minutes ?? 0} / ${quotaText(current.minutes_quota)}`],
    ['员工数', `${current.employee_count ?? 0} 人`],
  ] : []

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>租户服务</h2>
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
        title="服务权益"
        extra={
          <Space>
            <Button icon={<PlusOutlined />} onClick={openCreate}>开通企业</Button>
            <Button type="primary" icon={<EditOutlined />} onClick={openEdit}
              disabled={!current}>
              编辑服务权益
            </Button>
          </Space>
        }
      >
        <Facts entries={factsEntries} />
      </Card>

      <Card title="交付与使用">
        <Facts entries={current ? [
          ['设备总数', `${current.device_count ?? 0} 台`],
          ['在线设备', `${current.device_online_count ?? 0} 台`],
          ['已领用', `${current.device_bound_count ?? 0} 台`],
          ['企业管理员', `${current.admin_count ?? 0} 人`],
        ] : []} />
        <div style={{ marginTop: 16 }}>
          <Button type="link" onClick={() => navigate(`/devices?tenant_id=${current?.id}`)}>
            查看该企业设备明细 →
          </Button>
        </div>
      </Card>

      <Modal
        title={`编辑服务权益 · ${current?.name || ''}`}
        open={editOpen}
        onCancel={() => setEditOpen(false)}
        onOk={() => editForm.submit()}
        confirmLoading={submitting}
        width={560}
      >
        <Form form={editForm} layout="vertical" onFinish={handleEdit} style={{ marginTop: 8 }}>
          <Space size={16} style={{ display: 'flex' }}>
            <Form.Item name="contact_name" label="租户管理员" style={{ flex: 1 }}>
              <Input placeholder="联系人姓名" maxLength={32} />
            </Form.Item>
            <Form.Item name="contact_phone" label="联系电话" style={{ flex: 1 }}>
              <Input placeholder="联系电话" maxLength={20} />
            </Form.Item>
          </Space>
          <Space size={16} style={{ display: 'flex' }}>
            <Form.Item name="device_quota" label="设备额度" style={{ flex: 1 }} extra="0 = 不限">
              <InputNumber min={0} max={100000} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="minutes_quota" label="分析分钟" style={{ flex: 1 }} extra="0 = 不限">
              <InputNumber min={0} max={100000000} style={{ width: '100%' }} />
            </Form.Item>
          </Space>
          <Form.Item name="expire_time" label="有效期">
            <DatePicker showTime style={{ width: '100%' }} placeholder="不填 = 长期" />
          </Form.Item>
          <Form.Item name="status" label="服务状态" valuePropName="checked">
            <Switch checkedChildren="开通" unCheckedChildren="停用" />
          </Form.Item>
        </Form>
      </Modal>

      <CreateModal
        open={createOpen}
        form={createForm}
        submitting={submitting}
        onCancel={() => setCreateOpen(false)}
        onSubmit={handleCreate}
      />
    </Space>
  )
}

function CreateModal({ open, form, submitting, onCancel, onSubmit }) {
  return (
    <Modal
      title="开通企业服务"
      open={open}
      onCancel={onCancel}
      onOk={() => form.submit()}
      confirmLoading={submitting}
      width={560}
    >
      <Form form={form} layout="vertical" onFinish={onSubmit} style={{ marginTop: 8 }}>
        <Form.Item
          name="name"
          label="企业名称"
          rules={[{ required: true, message: '请输入企业名称' }]}
        >
          <Input placeholder="如：星辰科技" maxLength={64} />
        </Form.Item>
        <Space size={16} style={{ display: 'flex' }}>
          <Form.Item name="contact_name" label="联系人" style={{ flex: 1 }}>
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
  )
}
