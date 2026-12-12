import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ProductForm from '../components/ProductForm'
import { getProductById, updateProduct } from '../services/productService'
import { getSuppliers } from '../services/supplierService'
import { getWarehouses } from '../services/warehouseService'
import {
  buildProductPayload,
  INITIAL_PRODUCT_FORM_STATE,
  mapProductToFormData,
  validateProductForm,
} from '../utils/productForm'

function EditProduct() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [suppliers, setSuppliers] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [formData, setFormData] = useState({ ...INITIAL_PRODUCT_FORM_STATE })
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [apiError, setApiError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([
      getProductById(id),
      getSuppliers().catch(() => ({ data: [] })),
      getWarehouses().catch(() => ({ data: [] })),
    ])
      .then(([productResult, supplierResult, warehouseResult]) => {
        if (cancelled) return
        setSuppliers(supplierResult.data || [])
        setWarehouses(warehouseResult.data || [])
        setFormData(mapProductToFormData(productResult.data))
      })
      .catch((error) => {
        if (!cancelled) setLoadError(error.message || 'Failed to load product')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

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

    const validationErrors = validateProductForm(formData)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length > 0) return

    setIsSubmitting(true)
    try {
      const result = await updateProduct(id, buildProductPayload(formData))
      setSuccessMessage(result.message || 'Product updated successfully')
      setTimeout(() => navigate('/products'), 800)
    } catch (error) {
      setApiError(error.message || 'Failed to update product')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Edit Product</h1>
          <p className="page-subtitle">Update product details and stock info.</p>
        </div>
        <Link to="/products" className="btn btn-secondary">
          Back to Products
        </Link>
      </div>

      {isLoading && (
        <div className="card state-card">
          <p>Loading product...</p>
        </div>
      )}

      {!isLoading && loadError && (
        <div className="card state-card">
          <p className="field-error">{loadError}</p>
          <Link to="/products" className="btn btn-secondary">
            Back to Products
          </Link>
        </div>
      )}

      {!isLoading && !loadError && (
        <ProductForm
          mode="edit"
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
      )}
    </section>
  )
}

export default EditProduct
