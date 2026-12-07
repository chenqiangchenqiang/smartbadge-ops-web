import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Row, Col, Statistic, Progress, Table, Tag, Button, Empty, Spin } from 'antd'
import {
  BankOutlined,
  SafetyCertificateOutlined,
  DatabaseOutlined,
  WifiOutlined,
  UserOutlined,
  CheckCircleOutlined,
  InboxOutlined,
  ClockCircleOutlined,
  MessageOutlined,
  AlertOutlined,
  IdcardOutlined,
  RightOutlined,
} from '@ant-design/icons'
import { fetchDashboardOverview } from '../../api/dashboard'

const ICON_MAP = {
  bank: <BankOutlined />,
  safety: <SafetyCertificateOutlined />,
  database: <DatabaseOutlined />,
  wifi: <WifiOutlined />,
  user: <UserOutlined />,
  check: <CheckCircleOutlined />,
  inbox: <InboxOutlined />,
  clock: <ClockCircleOutlined />,
}

const ICON_COLOR_MAP = {
  bank: '#1677ff',
  safety: '#1677ff',
  database: '#722ed1',
  wifi: '#52c41a',
  user: '#1677ff',
  check: '#1677ff',
  inbox: '#faad14',
  clock: '#ff4d4f',
}

function MetricCard({ title, value, desc, icon, suffix, onClick }) {
  return (
    <Card
      hoverable
      className="metric-card"
      onClick={onClick}
      style={{ cursor: onClick ? 'pointer' : 'default' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: 13, color: '#8c8c8c', marginBottom: 8 }}>{title}</div>
          <Statistic value={value} valueStyle={{ fontSize: 28, fontWeight: 700 }} />
        </div>
        <div style={{
          width: 44, height: 44, borderRadius: 12,
          background: `${ICON_COLOR_MAP[icon] || '#1677ff'}15`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: ICON_COLOR_MAP[icon] || '#1677ff', fontSize: 20,
        }}>
          {ICON_MAP[icon] || <DatabaseOutlined />}
        </div>
      </div>
      {desc && (
        <div style={{ fontSize: 12, color: '#bfbfbf', marginTop: 8 }}>{desc}</div>
      )}
      {suffix && (
        <div style={{ fontSize: 12, color: '#52c41a', marginTop: 4 }}>{suffix}</div>
      )}
    </Card>
  )
}

function TenantBarChart({ tenants }) {
  if (!tenants || tenants.length === 0) {
    return <Empty description="暂无企业数据" image={Empty.PRESENTED_IMAGE_SIMPLE} />
  }

  const maxCount = Math.max(...tenants.map(t => t.device_count || 0), 1)

  return (
    <div style={{ padding: '16px 0' }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16,
      }}>
        <span style={{ fontWeight: 600, fontSize: 14 }}>各企业工牌使用情况</span>
        <div style={{ display: 'flex', gap: 16, fontSize: 12, color: '#8c8c8c' }}>
          <span><span style={{
            display: 'inline-block', width: 10, height: 10, borderRadius: 2,
            background: '#1677ff', marginRight: 6,
          }} />已领用</span>
          <span><span style={{
            display: 'inline-block', width: 10, height: 10, borderRadius: 2,
            background: '#bae0ff', marginRight: 6,
          }} />未领用</span>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 24, height: 180 }}>
        {tenants.map(t => {
          const total = t.device_count || 0
          const bound = t.device_bound_count || 0
          const unbound = total - bound
          const heightPct = total > 0 ? (total / maxCount) * 100 : 0
          return (
            <div key={t.id} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{
                display: 'flex', alignItems: 'flex-end', gap: 4, height: 140, width: '100%',
                justifyContent: 'center',
              }}>
                {total > 0 && (
                  <>
                    <div style={{
                      width: 24,
                      height: `${(bound / maxCount) * 140}px`,
                      minHeight: bound > 0 ? 4 : 0,
                      borderRadius: '6px 6px 0 0',
                      background: 'linear-gradient(180deg, #4096ff, #1677ff)',
                      position: 'relative',
                    }}>
                      {bound > 0 && (
                        <span style={{
                          position: 'absolute', top: -20, left: '50%', transform: 'translateX(-50%)',
                          fontSize: 11, fontWeight: 600, color: '#595959', whiteSpace: 'nowrap',
                        }}>{bound}</span>
                      )}
                    </div>
                    <div style={{
                      width: 24,
                      height: `${(unbound / maxCount) * 140}px`,
                      minHeight: unbound > 0 ? 4 : 0,
                      borderRadius: '6px 6px 0 0',
                      background: 'linear-gradient(180deg, #bae0ff, #91caff)',
                    }}>
                      {unbound > 0 && (
                        <span style={{
                          position: 'absolute', top: -20, left: '50%', transform: 'translateX(-50%)',
                          fontSize: 11, fontWeight: 600, color: '#8c8c8c', whiteSpace: 'nowrap',
                        }}>{unbound}</span>
                      )}
                    </div>
                  </>
                )}
              </div>
              <span style={{
                marginTop: 8, fontSize: 12, color: '#8c8c8c',
                maxWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }}>{t.name}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function DeliveryFunnel({ data }) {
  const steps = [
    { label: '设备总数', value: data.device_total, color: '#1677ff' },
    { label: '已分配至企业', value: data.device_total - data.device_free, color: '#4096ff' },
    { label: '员工已领用', value: data.device_bound, color: '#69b1ff' },
    { label: '领用且在线', value: data.device_bound > 0 && data.device_online > 0
      ? Math.min(data.device_bound, data.device_online)
      : 0, color: '#91caff' },
  ]

  const maxVal = steps[0].value || 1

  return (
    <div style={{ padding: '4px 0' }}>
      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 16 }}>设备交付漏斗</div>
      {steps.map((step, i) => {
        const pct = maxVal > 0 ? (step.value / maxVal) * 100 : 0
        return (
          <div key={i} style={{ marginBottom: 14 }}>
            <div style={{
              display: 'flex', justifyContent: 'space-between', marginBottom: 6,
              fontSize: 13,
            }}>
              <span style={{ color: '#595959' }}>{step.label}</span>
              <span style={{ fontWeight: 700 }}>{step.value}</span>
            </div>
            <Progress
              percent={pct}
              showInfo={false}
              strokeColor={step.color}
              trailColor='#f5f5f5'
              size={8}
            />
          </div>
        )
      })}
    </div>
  )
}

function OpsTodo({ data }) {
  const navigate = useNavigate()
  const items = [
    {
      icon: <MessageOutlined style={{ color: '#1677ff' }} />,
      title: '处理中工单',
      desc: '跟进责任人与处理结果',
      count: data.open_ticket_count,
      onClick: () => navigate('/jobs'),
    },
    {
      icon: <AlertOutlined style={{ color: '#faad14' }} />,
      title: '待分配工牌',
      desc: '查看可交付库存',
      count: data.device_free,
      onClick: () => navigate('/assets'),
    },
    {
      icon: <IdcardOutlined style={{ color: '#722ed1' }} />,
      title: '待领用工牌',
      desc: '已交付企业，等待员工扫码',
      count: data.device_assigned,
      onClick: () => navigate('/devices'),
    },
  ]

  return (
    <div style={{ padding: '4px 0' }}>
      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>运营待办</div>
      {items.map((item, i) => (
        <div
          key={i}
          style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 8px', borderBottom: '1 solid #f5f5f5',
            borderRadius: 8, cursor: 'pointer',
          }}
          onClick={item.onClick}
        >
          <span style={{ fontSize: 16 }}>{item.icon}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 13.5 }}>{item.title}</div>
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>{item.desc}</div>
          </div>
          <span style={{
            fontWeight: 700, fontSize: 15, color: item.count > 0 ? '#262626' : '#bfbfbf',
          }}>{item.count}</span>
          <RightOutlined style={{ color: '#bfbfbf', fontSize: 12 }} />
        </div>
      ))}
    </div>
  )
}

function TenantServiceList({ tenants }) {
  if (!tenants || tenants.length === 0) {
    return <Empty description="暂无关联企业" image={Empty.PRESENTED_IMAGE_SIMPLE} />
  }

  return (
    <div style={{ padding: '4px 0' }}>
      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>企业服务状态</div>
      {tenants.map(t => (
        <div
          key={t.id}
          style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 8px', borderBottom: '1px solid #f5f5f5',
            borderRadius: 8, cursor: 'pointer',
          }}
        >
          <BankOutlined style={{ color: '#1677ff', fontSize: 16 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: 13.5 }}>{t.name}</div>
            <div style={{ fontSize: 12, color: '#8c8c8c' }}>
              服务截止 {t.expire_time ? t.expire_time.slice(0, 10) : '—'}
            </div>
          </div>
          <Tag color={t.status === 1 ? 'blue' : 'default'}>
            {t.status === 1 ? '已开通' : '已停用'}
          </Tag>
          <RightOutlined style={{ color: '#bfbfbf', fontSize: 12 }} />
        </div>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardOverview()
      .then(res => {
        setData(res)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
        <div style={{ marginTop: 12, color: '#8c8c8c' }}>加载中...</div>
      </div>
    )
  }

  if (!data) {
    return <Empty description="数据加载失败，请刷新重试" />
  }

  const metrics = [
    {
      title: '关联企业', value: data.tenant_count, icon: 'bank',
      desc: '当前运营方服务范围',
      suffix: data.tenant_count > 0 ? `已开通 ${data.active_tenant_count}/${data.tenant_count}` : '',
    },
    {
      title: '已开通服务', value: data.active_tenant_count, icon: 'safety',
      desc: '服务权益正常启用中',
    },
    {
      title: '设备总数', value: data.device_total, icon: 'database',
      desc: '含待分配库存与已分配',
    },
    {
      title: '在线设备', value: data.device_online, icon: 'wifi',
      desc: '当前连接正常的设备',
      suffix: data.device_total > 0 ? `在线率 ${Math.round(100 * data.device_online / data.device_total)}%` : '',
    },
    {
      title: '待分配工牌', value: data.device_free, icon: 'inbox',
      desc: '可随时调拨至关联企业',
      suffix: data.device_free > 0 ? '可调拨' : '库存空',
    },
    {
      title: '待领用工牌', value: data.device_assigned, icon: 'clock',
      desc: '已交付企业，等待员工扫码',
    },
    {
      title: '已领用工牌', value: data.device_bound, icon: 'user',
      desc: '员工已完成扫码绑定',
      suffix: (data.device_total - data.device_free) > 0
        ? `激活率 ${Math.round(100 * data.device_bound / (data.device_total - data.device_free))}%`
        : '',
    },
    {
      title: '处理中工单', value: data.open_ticket_count, icon: 'check',
      desc: data.open_ticket_count > 0 ? '待闭环运维工单，点击跟进' : '当前无积压运维工单',
    },
  ]

  const tenantColumns = [
    {
      title: '企业',
      dataIndex: 'name',
      render: (name, record) => (
        <span><BankOutlined style={{ marginRight: 8, color: '#1677ff' }} /><strong>{name}</strong></span>
      ),
    },
    {
      title: '服务状态',
      dataIndex: 'status',
      render: status => (
        <Tag color={status === 1 ? 'blue' : 'default'}>
          {status === 1 ? '已开通' : '已停用'}
        </Tag>
      ),
    },
    {
      title: '设备 / 额度',
      render: (_, record) => (
        <span>{record.device_count} / {record.device_quota || '不限'}</span>
      ),
    },
    {
      title: '分析分钟 / 额度',
      render: (_, record) => (
        <span>{record.used_minutes ?? 0} / {record.minutes_quota || '不限'}</span>
      ),
    },
    {
      title: '服务截止',
      dataIndex: 'expire_time',
      render: time => time ? time.slice(0, 10) : '—',
    },
    {
      title: '操作',
      render: () => (
        <Button type="link" size="small">服务详情 <RightOutlined /></Button>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>运营总览</h2>
        <p style={{ margin: '4px 0 0', color: '#8c8c8c', fontSize: 13 }}>
          关联企业、设备交付、工单待办与服务状态
        </p>
      </div>

      <Row gutter={[18, 18]} style={{ marginBottom: 24 }}>
        {metrics.map((m, i) => (
          <Col xs={12} lg={6} key={i}>
            <MetricCard {...m} />
          </Col>
        ))}
      </Row>

      <Row gutter={[18, 18]}>
        <Col xs={24} xl={16}>
          <Card title={null}>
            <TenantBarChart tenants={data.tenants} />
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card title={null} style={{ marginBottom: 18 }}>
            <DeliveryFunnel data={data} />
          </Card>
          <Card title={null} style={{ marginBottom: 18 }}>
            <OpsTodo data={data} />
          </Card>
          <Card title={null}>
            <TenantServiceList tenants={data.tenants} />
          </Card>
        </Col>
      </Row>

      <Card
        title="租户服务台账"
        style={{ marginTop: 18 }}
        extra={<Button type="link">关联租户 <RightOutlined /></Button>}
      >
        <Table
          dataSource={data.tenants}
          columns={tenantColumns}
          rowKey="id"
          pagination={false}
          size="middle"
          locale={{ emptyText: '暂无租户数据' }}
        />
      </Card>
    </div>
  )
}
