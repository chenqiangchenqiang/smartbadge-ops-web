import { useMemo } from 'react'
import { Layout, Menu, Button, Space, Typography, theme } from 'antd'
import {
  BankOutlined,
  ClusterOutlined,
  LogoutOutlined,
} from '@ant-design/icons'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getPhone, clearAuth } from '../utils/auth'

const { Sider, Header, Content } = Layout

const MENU = [
  { key: '/tenants', icon: <BankOutlined />, label: '租户管理' },
  { key: '/devices', icon: <ClusterOutlined />, label: '设备库存' },
]

export default function OpsLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { token } = theme.useToken()

  const selectedKeys = useMemo(() => [location.pathname], [location.pathname])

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
