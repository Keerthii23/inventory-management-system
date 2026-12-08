export const SUMMARY_CARDS = [
  {
    id: 'products',
    title: 'Total Products',
    value: '1,248',
    description: 'Active SKUs in catalog',
    icon: '📦',
    tone: 'primary',
  },
  {
    id: 'categories',
    title: 'Total Categories',
    value: '18',
    description: 'Organized product groups',
    icon: '🗂️',
    tone: 'info',
  },
  {
    id: 'suppliers',
    title: 'Total Suppliers',
    value: '34',
    description: 'Verified vendor partners',
    icon: '🚚',
    tone: 'success',
  },
  {
    id: 'low-stock',
    title: 'Low Stock Items',
    value: '14',
    description: 'Require reorder attention',
    icon: '⚠️',
    tone: 'warning',
  },
]

export const INVENTORY_DISTRIBUTION = [
  { category: 'Electronics', count: 420, percentage: 34, tone: 'primary' },
  { category: 'Office Supplies', count: 312, percentage: 25, tone: 'info' },
  { category: 'Packaging', count: 274, percentage: 22, tone: 'success' },
  { category: 'Hardware', count: 242, percentage: 19, tone: 'warning' },
]

export const RECENT_ACTIVITIES = [
  {
    id: 1,
    action: 'New product added',
    detail: 'Wireless Barcode Scanner (SKU-1042) added to Electronics',
    date: 'Today, 10:15 AM',
  },
  {
    id: 2,
    action: 'Stock quantity updated',
    detail: 'Thermal Shipping Labels increased by 150 units',
    date: 'Today, 09:30 AM',
  },
  {
    id: 3,
    action: 'Product category created',
    detail: 'Added "Cold Storage" category for warehouse items',
    date: 'Yesterday, 04:45 PM',
  },
  {
    id: 4,
    action: 'Supplier added',
    detail: 'Registered Apex Logistics Supply as an active vendor',
    date: 'Yesterday, 02:10 PM',
  },
]

export const LOW_STOCK_ITEMS = [
  {
    id: 1,
    name: 'Thermal Shipping Labels (4x6)',
    sku: 'PKG-2041',
    quantity: 8,
    status: 'Critical',
  },
  {
    id: 2,
    name: 'USB-C Dock Adapter',
    sku: 'ELC-1098',
    quantity: 12,
    status: 'Low',
  },
  {
    id: 3,
    name: 'Heavy-Duty Packing Tape',
    sku: 'PKG-2019',
    quantity: 15,
    status: 'Low',
  },
  {
    id: 4,
    name: 'A4 Printer Paper (Ream)',
    sku: 'OFC-3004',
    quantity: 6,
    status: 'Critical',
  },
]

export const QUICK_LINKS = [
  { to: '/products', label: 'Manage Products' },
  { to: '/categories', label: 'View Categories' },
  { to: '/suppliers', label: 'View Suppliers' },
  { to: '/reports', label: 'View Reports' },
]
