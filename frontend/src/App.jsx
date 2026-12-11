import { BrowserRouter, Route, Routes } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import MainLayout from './components/MainLayout'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import AddProduct from './pages/AddProduct'
import AuditLogs from './pages/AuditLogs'
import Categories from './pages/Categories'
import CustomerOrders from './pages/CustomerOrders'
import Dashboard from './pages/Dashboard'
import EditProduct from './pages/EditProduct'
import GoodsReceiving from './pages/GoodsReceiving'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import Notifications from './pages/Notifications'
import ProductDetails from './pages/ProductDetails'
import Products from './pages/Products'
import PurchaseOrders from './pages/PurchaseOrders'
import Register from './pages/Register'
import Reports from './pages/Reports'
import Reservations from './pages/Reservations'
import Returns from './pages/Returns'
import Settings from './pages/Settings'
import StockAdjustment from './pages/StockAdjustment'
import StockIn from './pages/StockIn'
import StockOut from './pages/StockOut'
import StockTransfers from './pages/StockTransfers'
import SupplierDetails from './pages/SupplierDetails'
import Suppliers from './pages/Suppliers'
import TransactionHistory from './pages/TransactionHistory'
import Users from './pages/Users'
import WarehouseDetails from './pages/WarehouseDetails'
import Warehouses from './pages/Warehouses'

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/add" element={<AddProduct />} />
          <Route path="/products/edit/:id" element={<EditProduct />} />
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/stock-in" element={<StockIn />} />
          <Route path="/stock-out" element={<StockOut />} />
          <Route path="/stock-adjustment" element={<StockAdjustment />} />
          <Route path="/stock-transfers" element={<StockTransfers />} />
          <Route path="/reservations" element={<Reservations />} />
          <Route path="/returns" element={<Returns />} />
          <Route path="/transactions" element={<TransactionHistory />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/suppliers" element={<Suppliers />} />
          <Route path="/suppliers/:id" element={<SupplierDetails />} />
          <Route path="/warehouses" element={<Warehouses />} />
          <Route path="/warehouses/:id" element={<WarehouseDetails />} />
          <Route path="/purchase-orders" element={<PurchaseOrders />} />
          <Route path="/customer-orders" element={<CustomerOrders />} />
          <Route path="/goods-receiving" element={<GoodsReceiving />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/audit-logs" element={<AuditLogs />} />
          <Route
            path="/users"
            element={
              <ProtectedRoute requiredRole="admin">
                <Users />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute requiredRole="admin">
                <Settings />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
    </AuthProvider>
    </ErrorBoundary>
  )
}

export default App
