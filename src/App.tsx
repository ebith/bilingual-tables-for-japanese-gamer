import { createBrowserRouter, RouterProvider, useParams, type RouteObject } from 'react-router'
import { Layout } from './components/Layout'
import { GamePage } from './pages/GamePage'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'

function GameRoute() {
  const { id } = useParams()
  return <GamePage key={id} />
}

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: ':id', element: <GameRoute /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

const router = createBrowserRouter(routes)

export function App() {
  return <RouterProvider router={router} />
}
