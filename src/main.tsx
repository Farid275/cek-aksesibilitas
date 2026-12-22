import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '@fontsource-variable/atkinson-hyperlegible-mono/wght.css'
import './index.css'
import { loadHome, loadReport } from './lib/data.ts'
import Layout from './components/Layout.tsx'
import Home from './pages/Home.tsx'
import Check from './pages/Check.tsx'
import Method from './pages/Method.tsx'
import NotFound from './pages/NotFound.tsx'
import ReportPage from './pages/Report.tsx'

const router = createBrowserRouter(
  [
    {
      element: <Layout />,
      // data dimuat sebelum halaman berganti, jadi peralihannya tidak pernah menampilkan layar kosong
      children: [
        { index: true, element: <Home />, loader: loadHome, errorElement: <NotFound /> },
        { path: 'periksa', element: <Check /> },
        {
          path: 'laporan/:id',
          element: <ReportPage />,
          loader: ({ params }) => loadReport(params.id!),
          errorElement: <NotFound />,
        },
        { path: 'metode', element: <Method /> },
        { path: '*', element: <NotFound /> },
      ],
      HydrateFallback: () => null,
    },
  ],
  { basename: import.meta.env.BASE_URL },
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
