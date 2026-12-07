import { useMemo } from 'react'
import { Layout, Menu, Button, Space, Typography, theme } from 'antd'
import {
  DashboardOutlined,
  BankOutlined,
  AppstoreOutlined,
  BellOutlined,
  SlidersOutlined,
  BarChartOutlined,
  ClusterOutlined,
  LogoutOutlined,
} from '@ant-design/icons'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getPhone, clearAuth } from '../utils/auth'

const { Sider, Header, Content } = Layout

const MENU = [
  { key: '/dashboard', icon: <DashboardOutlined />, label: '运营总览' },
  {
    key: 'tenant-group',
    icon: <BankOutlined />,
    label: '租户管理',
    children: [
      { key: '/tenants', label: '关联租户' },
      { key: '/services', label: '租户服务' },
    ],
  },
  { key: '/assets', icon: <AppstoreOutlined />, label: '资产交付' },
  { key: '/devices', icon: <ClusterOutlined />, label: '设备运维' },
  { key: '/jobs', icon: <BellOutlined />, label: '告警与工单' },
  { key: '/releases', icon: <SlidersOutlined />, label: '模板与固件' },
  { key: '/usage', icon: <BarChartOutlined />, label: '用量与审计' },
]

export default function OpsLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { token } = theme.useToken()

  const selectedKeys = useMemo(() => [location.pathname], [location.pathname])

  const openKeys = useMemo(() => {
    const matched = MENU.find(
      item => item.children?.some(child => child.key === location.pathname)
    )
    return matched ? [matched.key] : []
  }, [location.pathname])

  const handleLogout = () => {
    clearAuth()
    navigate('/login', { replace: true })
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={220} theme="dark">
        <div
          style={{
            height: 56,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 600,
            fontSize: 16,
            letterSpacing: 1,
          }}
        >
          智慧工牌 · 运营后台
        </div>
        <Menu
          theme="dark"
          mode="inline"
          items={MENU}
          selectedKeys={selectedKeys}
          defaultOpenKeys={openKeys}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            background: token.colorBgContainer,
            padding: '0 24px',
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <Space>
            <Typography.Text type="secondary">
              {getPhone() || '未登录'}
            </Typography.Text>
            <Button type="text" icon={<LogoutOutlined />} onClick={handleLogout}>
              退出登录
            </Button>
          </Space>
        </Header>
        <Content style={{ padding: 24, background: token.colorBgLayout }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
