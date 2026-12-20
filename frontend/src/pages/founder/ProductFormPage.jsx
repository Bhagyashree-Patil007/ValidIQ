import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Card from '../../components/common/Card.jsx';
import Alert from '../../components/common/Alert.jsx';
import Button from '../../components/common/Button.jsx';
import Loader from '../../components/common/Loader.jsx';
import ProductForm from '../../components/founder/ProductForm.jsx';
import { getApiErrorMessage } from '../../services/api.js';
import {
  createProduct,
  getProductById,
  updateProduct,
} from '../../services/productService.js';
import { formatDate } from '../../utils/formatters.js';

export default function ProductFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loadingProduct, setLoadingProduct] = useState(isEdit);
  const [loadError, setLoadError] = useState('');
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEdit) {
      return undefined;
    }

    let active = true;

    const loadProduct = async () => {
      setLoadingProduct(true);
      setLoadError('');
      try {
        const data = await getProductById(id);
        if (active) {
          setProduct(data.product);
        }
      } catch (error) {
        if (active) {
          setLoadError(getApiErrorMessage(error, 'Unable to load this product.'));
        }
      } finally {
        if (active) {
          setLoadingProduct(false);
        }
      }
    };

    loadProduct();

    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const handleCancel = () => {
    navigate('/founder/dashboard');
  };

  const handleSubmit = async (formData) => {
    setApiError('');
    setSubmitting(true);

    try {
      const data = isEdit ? await updateProduct(id, formData) : await createProduct(formData);
      navigate('/founder/dashboard', {
        replace: true,
        state: { notice: data.message },
      });
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Unable to save this product. Please try again.'));
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <p className="text-sm font-semibold text-indigo-600">Founder workspace</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {isEdit ? 'Edit product idea' : 'New product idea'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {isEdit
            ? 'Update the details buyers will eventually review. Leave the image unchanged to keep the current one.'
            : 'Describe the idea you want to validate. An image is helpful, but you can add one later.'}
        </p>
      </div>

      {loadingProduct && <Loader label="Loading product..." />}

      {!loadingProduct && loadError && (
        <Alert type="error" title="Product unavailable">
          <p>{loadError}</p>
          <div className="mt-3">
            <Button variant="secondary" size="sm" onClick={handleCancel}>
              Back to dashboard
            </Button>
          </div>
        </Alert>
      )}

      {!loadingProduct && !loadError && (
        <Card className="p-6 sm:p-8">
          {isEdit && product && (
            <p className="mb-5 text-xs font-medium text-slate-500">
              Created {formatDate(product.createdAt)}
              {product.updatedAt ? ` · Updated ${formatDate(product.updatedAt)}` : ''}
            </p>
          )}
          <ProductForm
            key={product?._id || 'new'}
            initialProduct={product}
            submitLabel={isEdit ? 'Save changes' : 'Create product'}
            submitting={submitting}
            apiError={apiError}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
          />
        </Card>
      )}
    </div>
  );
}
