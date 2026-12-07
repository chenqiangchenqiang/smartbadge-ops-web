import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Card, Select, Space, Table, Typography } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import { useSearchParams } from 'react-router-dom'
import { fetchUsageSummary, fetchAuditLogs } from '../../api/usage'
import { fetchTenants } from '../../api/tenant'

function Facts({ entries }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
        gap: 16,
      }}
    >
      {entries.map(([label, value]) => (
        <Card size="small" key={label}>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            {label}
          </Typography.Text>
          <div style={{ fontSize: 20, fontWeight: 700, marginTop: 4 }}>{value}</div>
        </Card>
      ))}
    </div>
  )
}

export default function Usage() {
  const [searchParams] = useSearchParams()
  const [tenants, setTenants] = useState([])
  const [currentId, setCurrentId] = useState(null)
  const [summary, setSummary] = useState(null)
  const [logs, setLogs] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)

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

  const loadData = useCallback(async (tid, p = 1) => {
    if (!tid) return
    setLoading(true)
    try {
      const [sum, audit] = await Promise.all([
        fetchUsageSummary(tid),
        fetchAuditLogs(tid, p),
      ])
      setSummary(sum || {})
      setLogs(audit?.list || [])
      setTotal(audit?.total || 0)
      setPage(p)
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

  const quotaText = (q) => (q > 0 ? q : '不限')

  const columns = [
    {
      title: '时间',
      dataIndex: 'create_time',
      width: 170,
    },
    { title: '动作', dataIndex: 'action', width: 160 },
    { title: '对象', dataIndex: 'target' },
    {
      title: '操作人',
      dataIndex: 'user_phone',
      width: 140,
      render: (v) => v || '—',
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
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>用量与审计</h2>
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
        title="计量汇总"
        extra={
          <Button icon={<ReloadOutlined />} size="small" onClick={() => loadData(currentId, 1)}>
            刷新
          </Button>
        }
      >
        <Facts entries={summary ? [
          ['设备数', `${summary.device_count ?? 0} 台`],
          ['有效分析分钟', `${summary.used_minutes ?? 0} / ${quotaText(summary.minutes_quota)}`],
          ['录音记录', `${summary.audio_count ?? 0} 条`],
          ['失败任务', `${summary.failures ?? 0} 个`],
          ['处理中工单', `${summary.open_tickets ?? 0} 个`],
        ] : []} />
        <Typography.Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 12 }}>
          录音文件由 App 直传对象存储，此处按记录数统计；待客户端上报文件大小后可切换为存储容量口径。
        </Typography.Text>
      </Card>

      <Card title="操作审计">
        <Table
          dataSource={logs}
          columns={columns}
          rowKey="id"
          loading={loading}
          size="middle"
          pagination={
            total > 20
              ? { current: page, pageSize: 20, total, showSizeChanger: false, onChange: (p) => loadData(currentId, p) }
              : false
          }
          locale={{ emptyText: '暂无操作记录' }}
        />
      </Card>
    </Space>
  )
}
