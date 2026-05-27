import { AppstoreOutlined } from '@ant-design/icons'
import { Layout, Menu, Space, Typography } from 'antd'
import { useMemo } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'

import { ExamplePage } from '@/demo/pages/ExamplePage'
import { HomePage } from '@/demo/pages/HomePage'
import { exampleCatalog } from '@/demo/routes/exampleCatalog'

const { Header, Content, Sider } = Layout

export function App() {
  const location = useLocation()
  const navigate = useNavigate()

  const selectedKey = useMemo(() => {
    const pathname = location.pathname.replace(/^\//, '')
    return pathname || 'home'
  }, [location.pathname])

  return (
    <Layout className='demo-shell'>
      <Sider width={320} theme='light' breakpoint='lg'>
        <div className='demo-brand'>
          <Space>
            <AppstoreOutlined />
            <Typography.Text strong>react-jsoneditor</Typography.Text>
          </Space>
        </div>
        <Menu
          mode='inline'
          selectedKeys={[selectedKey]}
          items={[
            { key: 'home', label: <Link to='/'>概览</Link> },
            ...exampleCatalog.map((example) => ({
              key: example.key,
              label: example.title,
            })),
          ]}
          onClick={(event) => {
            if (event.key === 'home') {
              navigate('/')
              return
            }

            navigate(`/${event.key}`)
          }}
        />
      </Sider>
      <Layout>
        <Header className='demo-header'>
          <Typography.Title level={4} style={{ margin: 0 }}>
            React 19 + Ant Design + Zustand + Bun + Biome + Vite 8
          </Typography.Title>
        </Header>
        <Content className='demo-content'>
          <Routes>
            <Route path='/' element={<HomePage />} />
            <Route path='/:exampleKey' element={<ExamplePage />} />
            <Route path='*' element={<Navigate to='/' replace />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  )
}
