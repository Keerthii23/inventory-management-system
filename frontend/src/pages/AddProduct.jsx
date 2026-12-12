import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ProductForm from '../components/ProductForm'
import { addProduct } from '../services/productService'
import { getSuppliers } from '../services/supplierService'
import { getWarehouses } from '../services/warehouseService'
import {
  buildProductPayload,
  INITIAL_PRODUCT_FORM_STATE,
  validateProductForm,
} from '../utils/productForm'

function AddProduct() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({ ...INITIAL_PRODUCT_FORM_STATE })
  const [suppliers, setSuppliers] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [apiError, setApiError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getSuppliers().catch(() => ({ data: [] })),
      getWarehouses().catch(() => ({ data: [] })),
    ]).then(([supplierResult, warehouseResult]) => {
      if (cancelled) return
      setSuppliers(supplierResult.data || [])
      setWarehouses(warehouseResult.data || [])
    })
    return () => {
      cancelled = true
    }
  }, [])

  function handleChange(event) {
    const { name, value } = event.target
    setFormData((previous) => ({ ...previous, [name]: value }))
    if (errors[name]) {
      setErrors((previous) => ({ ...previous, [name]: '' }))
    }
    if (apiError) setApiError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return

    setApiError('')
    setSuccessMessage('')

    const validationErrors = validateProductForm(formData, { requireQuantity: true })
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    setIsSubmitting(true)
    try {
      const result = await addProduct(
        buildProductPayload(formData, {
          includeQuantity: true,
          includeWarehouse: true,
        })
      )
      setSuccessMessage(result.message || 'Product created successfully')
      setFormData({ ...INITIAL_PRODUCT_FORM_STATE })
      setTimeout(() => navigate('/products'), 800)
    } catch (error) {
      setApiError(error.message || 'Failed to create product')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Add Product</h1>
          <p className="page-subtitle">
            Create a new product in your inventory catalog.
          </p>
        </div>
        <Link to="/products" className="btn btn-secondary">
          Back to Products
        </Link>
      </div>

      <ProductForm
        mode="create"
        formData={formData}
        errors={errors}
        suppliers={suppliers}
        warehouses={warehouses}
        onChange={handleChange}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        apiError={apiError}
        successMessage={successMessage}
      />
    </section>
  )
}

export default AddProduct
