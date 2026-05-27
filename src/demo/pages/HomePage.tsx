import { Card, List, Typography } from 'antd'
import { Link } from 'react-router-dom'

import { exampleCatalog } from '@/demo/routes/exampleCatalog'

export function HomePage() {
  return (
    <Card>
      <Typography.Title level={2}>React JSON Editor Migration Workspace</Typography.Title>
      <Typography.Paragraph>
        这里是基于 React 19、Ant Design、Zustand、Bun、Biome 与 Vite 8 的迁移工作区。
      </Typography.Paragraph>
      <List
        bordered
        dataSource={exampleCatalog}
        renderItem={(item) => (
          <List.Item>
            <Link to={`/${item.key}`}>{item.title}</Link>
          </List.Item>
        )}
      />
    </Card>
  )
}
