import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../services/api';
import { getProductImage, productImageFallback } from '../utils/productImage';

const emptyProduct = { name: '', description: '', category_id: '', price: '', discount_price: '', stock_quantity: '' };
const orderStatuses = ['Order Placed', 'Confirmed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('products');
  const [stats, setStats] = useState({});
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [sales, setSales] = useState({ daily: [], weekly: [], monthly: [], bestSelling: [] });
  const [messages, setMessages] = useState([]);
  const [product, setProduct] = useState(emptyProduct);
  const [editingProductId, setEditingProductId] = useState(null);
  const [editingImageUrl, setEditingImageUrl] = useState('');
  const [category, setCategory] = useState({ name: '', description: '' });
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [image, setImage] = useState(null);
  const [productSearch, setProductSearch] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const imageInputRef = useRef(null);

  const imagePreviewUrl = useMemo(() => {
    if (image) return URL.createObjectURL(image);
    return editingImageUrl ? getProductImage(editingImageUrl) : '';
  }, [image, editingImageUrl]);

  useEffect(() => {
    if (!image || !imagePreviewUrl) return undefined;
    return () => URL.revokeObjectURL(imagePreviewUrl);
  }, [image, imagePreviewUrl]);

  const resetFileInput = () => {
    setImage(null);
    setEditingImageUrl('');
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const load = async (search = customerSearch) => {
    setLoading(true);
    try {
      const [dashboard, productList, categoryList, orderList, customerList, stockList, salesReport, contactMessages] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/products'),
        api.get('/categories'),
        api.get('/orders'),
        api.get('/admin/customers', { params: search ? { search } : {} }),
        api.get('/admin/inventory'),
        api.get('/admin/sales'),
        api.get('/admin/contact')
      ]);
      setStats(dashboard.data);
      setProducts(productList.data);
      setCategories(categoryList.data);
      setOrders(orderList.data);
      setCustomers(customerList.data);
      setInventory(stockList.data);
      setSales(salesReport.data);
      setMessages(contactMessages.data);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load admin dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!selectedOrder) return undefined;
    const onKeyDown = event => {
      if (event.key === 'Escape') setSelectedOrder(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedOrder]);

  const saveProduct = async event => {
    event.preventDefault();
    setError('');
    setNotice('');
    const data = new FormData();
    Object.entries(product).forEach(([key, value]) => {
      if (value !== '') data.append(key, value);
    });
    if (image) data.append('image', image);
    try {
      const url = editingProductId ? `/products/${editingProductId}` : '/products';
      await api.request({
        method: editingProductId ? 'put' : 'post',
        url,
        data,
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setNotice(editingProductId ? 'Product updated.' : 'Product added.');
      setProduct(emptyProduct);
      setEditingProductId(null);
      resetFileInput();
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save product');
    }
  };

  const startProductEdit = selected => {
    setEditingProductId(selected.id);
    setProduct({
      name: selected.name,
      description: selected.description || '',
      category_id: String(selected.category_id),
      price: String(selected.price),
      discount_price: selected.discount_price ? String(selected.discount_price) : '',
      stock_quantity: String(selected.stock_quantity)
    });
    setImage(null);
    setEditingImageUrl(selected.image_url || '');
    if (imageInputRef.current) imageInputRef.current.value = '';
    setNotice('');
    setError('');
  };

  const saveCategory = async event => {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      await api.request({
        method: editingCategoryId ? 'put' : 'post',
        url: editingCategoryId ? `/categories/${editingCategoryId}` : '/categories',
        data: category
      });
      setCategory({ name: '', description: '' });
      setEditingCategoryId(null);
      setNotice(editingCategoryId ? 'Category updated.' : 'Category added.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save category');
    }
  };

  const deleteProduct = async id => {
    if (!window.confirm('Delete this product?')) return;
    setError('');
    setNotice('');
    try {
      await api.delete(`/products/${id}`);
      if (editingProductId === id) {
        setEditingProductId(null);
        setProduct(emptyProduct);
        resetFileInput();
      }
      setNotice('Product deleted.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to delete product');
    }
  };

  const editCategory = selected => {
    setEditingCategoryId(selected.id);
    setCategory({ name: selected.name, description: selected.description || '' });
    setNotice('');
    setError('');
  };

  const deleteCategory = async selected => {
    if (!window.confirm(`Delete category "${selected.name}"?`)) return;
    setError('');
    setNotice('');
    try {
      await api.delete(`/categories/${selected.id}`);
      if (editingCategoryId === selected.id) {
        setEditingCategoryId(null);
        setCategory({ name: '', description: '' });
      }
      setNotice('Category deleted.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to delete category. Remove or reassign its products first.');
    }
  };

  const updateStatus = async (order, status) => {
    if (status === 'Cancelled' && !window.confirm(`Cancel order ${order.order_number}? Stock will be restored.`)) {
      return;
    }
    setError('');
    setNotice('');
    try {
      await api.put(`/orders/${order.id}/status`, { status });
      setNotice('Order status updated.');
      if (selectedOrder?.id === order.id) {
        const refreshed = await api.get(`/orders/${order.id}`);
        setSelectedOrder(refreshed.data);
      }
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update order status');
    }
  };

  const viewOrder = async id => {
    try {
      const response = await api.get(`/orders/${id}`);
      setSelectedOrder(response.data);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load order details');
    }
  };

  const searchCustomers = event => {
    event.preventDefault();
    load(customerSearch.trim());
  };

  const clearCustomerSearch = () => {
    setCustomerSearch('');
    load('');
  };

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    if (!query) return products;
    return products.filter(item =>
      item.name.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query)
    );
  }, [products, productSearch]);

  const filteredOrders = useMemo(() => {
    const query = orderSearch.trim().toLowerCase();
    return orders.filter(order => {
      if (orderStatusFilter && order.status !== orderStatusFilter) return false;
      if (!query) return true;
      return (
        order.order_number.toLowerCase().includes(query) ||
        order.name.toLowerCase().includes(query) ||
        order.email.toLowerCase().includes(query)
      );
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const statCards = [
    ['Products', stats.totalProducts, '▦', 'products'],
    ['Customers', stats.totalCustomers, '♙', 'customers'],
    ['Orders', stats.totalOrders, '▤', 'orders'],
    ['Pending', stats.pendingOrders, '◷', 'orders'],
    ['Delivered', stats.completedOrders, '✓', 'sales'],
    ['Sales', `₹${Number(stats.totalSales || 0).toLocaleString('en-IN')}`, '₹', 'sales'],
    [`Low stock · ≤${stats.lowStockThreshold || 10}`, stats.lowStockProducts, '!', 'inventory']
  ];
  const tabs = [
    ['products', 'Products', '▦'],
    ['categories', 'Categories', '◈'],
    ['orders', 'Orders', '▤'],
    ['customers', 'Customers', '♙'],
    ['inventory', 'Inventory', '▥'],
    ['sales', 'Sales', '↗'],
    ['messages', 'Messages', '✉']
  ];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <span className="fresh-brand-mark" aria-hidden="true">F</span>
          <div><strong>FreshMart</strong><small>Admin workspace</small></div>
        </div>
        <div className="admin-sidebar-label">Store management</div>
        <ul className="nav nav-pills admin-tabs" role="tablist" aria-label="Admin sections">
          {tabs.map(([tab, label, icon]) => (
            <li className="nav-item" key={tab} role="presentation">
              <button
                type="button"
                id={`nav-${tab}`}
                className={`nav-link ${activeTab === tab ? 'active' : ''}`}
                role="tab"
                aria-controls={`tab-${tab}`}
                aria-selected={activeTab === tab}
                onClick={() => setActiveTab(tab)}
              >
                <span className="admin-nav-icon" aria-hidden="true">{icon}</span>{label}
              </button>
            </li>
          ))}
        </ul>
        <div className="admin-sidebar-foot">Secure store administration</div>
      </aside>
      <div className="admin-main">
        <div className="container-fluid py-4">
          <header className="admin-header">
            <div><span className="hero-eyebrow">STORE OVERVIEW</span><h1>Admin dashboard</h1><p className="mb-0">Manage products, orders, and store performance.</p></div>
            <button type="button" className="btn btn-outline-success" onClick={() => load()} disabled={loading}>{loading ? 'Refreshing…' : '↻ Refresh data'}</button>
          </header>
          {error && <div className="alert alert-danger" role="alert">{error}</div>}
          {notice && <div className="alert alert-success" role="status">{notice}</div>}
          <div className="row g-3 mb-4">
            {statCards.map(([label, value, icon, targetTab]) => (
              <div className="col-6 col-md-4 col-xl-3" key={label}>
                <button
                  type="button"
                  className="stat-card stat-card-button w-100 text-start"
                  onClick={() => setActiveTab(targetTab)}
                >
                  <span aria-hidden="true">{icon}</span>
                  <div><small>{label}</small><strong>{loading && value === undefined ? '—' : value ?? '—'}</strong></div>
                </button>
              </div>
            ))}
          </div>
          <div className="tab-content">
            {activeTab === 'products' && (
              <div className="tab-pane fade show active" id="tab-products" role="tabpanel" aria-labelledby="nav-products">
                <div className="row g-4">
                  <div className="col-lg-4">
                    <div className="panel">
                      <h5>{editingProductId ? 'Edit Product' : 'Add Product'}</h5>
                      <form className="admin-form" onSubmit={saveProduct}>
                        <input className="form-control mb-2" placeholder="Product name" value={product.name} onChange={event => setProduct({ ...product, name: event.target.value })} required />
                        <textarea className="form-control mb-2" placeholder="Description" value={product.description} onChange={event => setProduct({ ...product, description: event.target.value })} />
                        <select className="form-select mb-2" value={product.category_id} onChange={event => setProduct({ ...product, category_id: event.target.value })} required>
                          <option value="">Category</option>
                          {categories.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}
                        </select>
                        <input className="form-control mb-2" type="number" min="0.01" step="0.01" placeholder="Price" value={product.price} onChange={event => setProduct({ ...product, price: event.target.value })} required />
                        <input className="form-control mb-2" type="number" min="0.01" step="0.01" placeholder="Discount price (optional)" value={product.discount_price} onChange={event => setProduct({ ...product, discount_price: event.target.value })} />
                        <input className="form-control mb-2" type="number" min="0" step="1" placeholder="Stock" value={product.stock_quantity} onChange={event => setProduct({ ...product, stock_quantity: event.target.value })} required />
                        <input ref={imageInputRef} className="form-control mb-2" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={event => setImage(event.target.files[0] || null)} />
                        {imagePreviewUrl && (
                          <div className="admin-image-preview mb-3">
                            <img src={imagePreviewUrl} onError={event => { event.currentTarget.src = productImageFallback; }} alt="Product preview" />
                            <small className="text-muted">{image ? 'New image selected' : 'Current product image'}</small>
                          </div>
                        )}
                        <button className="btn btn-success w-100">{editingProductId ? 'Save Product' : 'Add Product'}</button>
                        {editingProductId && (
                          <button type="button" className="btn btn-link w-100" onClick={() => { setEditingProductId(null); setProduct(emptyProduct); resetFileInput(); }}>
                            Cancel edit
                          </button>
                        )}
                      </form>
                    </div>
                  </div>
                  <div className="col-lg-8">
                    <div className="panel table-responsive">
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                        <h5 className="mb-0">Product catalogue <span className="text-muted fw-normal">({filteredProducts.length})</span></h5>
                        <input
                          className="form-control form-control-sm"
                          style={{ maxWidth: '240px', minHeight: '36px' }}
                          placeholder="Filter products…"
                          aria-label="Filter products"
                          value={productSearch}
                          onChange={event => setProductSearch(event.target.value)}
                        />
                      </div>
                      <table className="table">
                        <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
                        <tbody>
                          {filteredProducts.map(item => (
                            <tr key={item.id}>
                              <td>
                                <div className="admin-product-name">
                                  <img src={getProductImage(item.image_url)} onError={event => { event.currentTarget.src = productImageFallback; }} alt="" />
                                  <strong>{item.name}</strong>
                                </div>
                              </td>
                              <td>{item.category}</td>
                              <td>
                                {item.discount_price ? (
                                  <>
                                    <strong>₹{Number(item.discount_price).toFixed(2)}</strong>
                                    <del className="text-muted small d-block">₹{Number(item.price).toFixed(2)}</del>
                                  </>
                                ) : (
                                  <>₹{Number(item.price).toFixed(2)}</>
                                )}
                              </td>
                              <td>
                                <span className={item.stock_quantity <= (stats.lowStockThreshold || 10) ? 'text-danger fw-semibold' : ''}>
                                  {item.stock_quantity}
                                </span>
                              </td>
                              <td>
                                <div className="d-flex gap-2">
                                  <button type="button" className="btn btn-sm btn-outline-success" onClick={() => startProductEdit(item)}>Edit</button>
                                  <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deleteProduct(item.id)}>Delete</button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {!filteredProducts.length && !loading && (
                            <tr><td colSpan="5" className="text-center text-muted py-4">No products found.</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}
            {activeTab === 'categories' && (
              <div className="tab-pane fade show active" id="tab-categories" role="tabpanel" aria-labelledby="nav-categories">
                <div className="row g-4">
                  <div className="col-md-4">
                    <div className="panel">
                      <h5>{editingCategoryId ? 'Edit Category' : 'Add Category'}</h5>
                      <form onSubmit={saveCategory}>
                        <input className="form-control mb-2" placeholder="Name" value={category.name} onChange={event => setCategory({ ...category, name: event.target.value })} required />
                        <textarea className="form-control mb-2" placeholder="Description" value={category.description} onChange={event => setCategory({ ...category, description: event.target.value })} />
                        <button className="btn btn-success">{editingCategoryId ? 'Save Category' : 'Add Category'}</button>
                        {editingCategoryId && <button type="button" className="btn btn-link" onClick={() => { setEditingCategoryId(null); setCategory({ name: '', description: '' }); }}>Cancel</button>}
                      </form>
                    </div>
                  </div>
                  <div className="col-md-8">
                    <div className="panel">
                      <h5>Categories <span className="text-muted fw-normal">({categories.length})</span></h5>
                      {categories.length ? categories.map(item => (
                        <div className="category-list-row d-flex justify-content-between align-items-center gap-2" key={item.id}>
                          <div><strong>{item.name}</strong><span className="d-block">{item.description || 'No description'}</span></div>
                          <div className="d-flex gap-2">
                            <button type="button" className="btn btn-sm btn-outline-success" onClick={() => editCategory(item)}>Edit</button>
                            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deleteCategory(item)}>Delete</button>
                          </div>
                        </div>
                      )) : <p className="text-muted mb-0">No categories yet.</p>}
                    </div>
                  </div>
                </div>
              </div>
            )}
            {activeTab === 'orders' && (
              <div className="tab-pane fade show active" id="tab-orders" role="tabpanel" aria-labelledby="nav-orders">
                <div className="panel table-responsive">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <h5 className="mb-0">Orders <span className="text-muted fw-normal">({filteredOrders.length})</span></h5>
                    <div className="d-flex flex-wrap gap-2">
                      <input
                        className="form-control form-control-sm"
                        style={{ maxWidth: '220px', minHeight: '36px' }}
                        placeholder="Search order # or customer"
                        aria-label="Search orders"
                        value={orderSearch}
                        onChange={event => setOrderSearch(event.target.value)}
                      />
                      <select
                        className="form-select form-select-sm"
                        style={{ maxWidth: '180px', minHeight: '36px' }}
                        aria-label="Filter orders by status"
                        value={orderStatusFilter}
                        onChange={event => setOrderStatusFilter(event.target.value)}
                      >
                        <option value="">All statuses</option>
                        {orderStatuses.map(status => <option key={status} value={status}>{status}</option>)}
                      </select>
                    </div>
                  </div>
                  <table className="table">
                    <thead><tr><th>Order</th><th>Customer</th><th>Amount</th><th>Status</th><th>Details / Update</th></tr></thead>
                    <tbody>
                      {filteredOrders.map(order => (
                        <tr key={order.id}>
                          <td>{order.order_number}<small className="d-block">{new Date(order.order_date).toLocaleString('en-IN')}</small></td>
                          <td>{order.name}<small className="d-block">{order.email}</small></td>
                          <td>₹{Number(order.total_amount).toFixed(2)}</td>
                          <td><span className={`status-badge ${order.status === 'Cancelled' ? 'status-badge-danger' : ''}`}>{order.status}</span></td>
                          <td>
                            <div className="d-flex gap-2">
                              <button type="button" className="btn btn-sm btn-outline-success" onClick={() => viewOrder(order.id)}>View</button>
                              <select
                                aria-label={`Update status for ${order.order_number}`}
                                className="form-select form-select-sm"
                                value={order.status}
                                disabled={order.status === 'Cancelled'}
                                onChange={event => updateStatus(order, event.target.value)}
                              >
                                {orderStatuses.map(status => <option key={status}>{status}</option>)}
                              </select>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {!filteredOrders.length && !loading && (
                        <tr><td colSpan="5" className="text-center text-muted py-4">No orders match your filter.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {activeTab === 'customers' && (
              <div className="tab-pane fade show active" id="tab-customers" role="tabpanel" aria-labelledby="nav-customers">
                <div className="panel table-responsive">
                  <form className="input-group mb-3" onSubmit={searchCustomers}>
                    <input className="form-control" aria-label="Search customers" placeholder="Search name, email or mobile" value={customerSearch} onChange={event => setCustomerSearch(event.target.value)} />
                    <button type="submit" className="btn btn-outline-success">Search</button>
                    {customerSearch && <button type="button" className="btn btn-outline-secondary" onClick={clearCustomerSearch}>Clear</button>}
                  </form>
                  <table className="table">
                    <thead><tr><th>Name</th><th>Email</th><th>Mobile</th><th>Orders</th><th>Address</th></tr></thead>
                    <tbody>
                      {customers.map(customer => (
                        <tr key={customer.id}><td>{customer.name}</td><td>{customer.email}</td><td>{customer.mobile || '-'}</td><td>{customer.order_count}</td><td>{customer.address || '-'}</td></tr>
                      ))}
                      {!customers.length && !loading && (
                        <tr><td colSpan="5" className="text-center text-muted py-4">No customers found.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {activeTab === 'inventory' && (
              <div className="tab-pane fade show active" id="tab-inventory" role="tabpanel" aria-labelledby="nav-inventory">
                <div className="panel table-responsive">
                  <h5>Inventory <span className="text-muted fw-normal">({inventory.length})</span></h5>
                  <table className="table">
                    <thead><tr><th>Product</th><th>Category</th><th>Stock</th><th>Availability</th></tr></thead>
                    <tbody>
                      {inventory.map(item => (
                        <tr key={item.id}>
                          <td>{item.name}</td>
                          <td>{item.category}</td>
                          <td><strong className={item.stock_quantity <= (stats.lowStockThreshold || 10) ? 'text-danger' : ''}>{item.stock_quantity}</strong></td>
                          <td><span className={`status-badge ${item.is_available ? '' : 'status-badge-danger'}`}>{item.is_available ? 'In stock' : 'Unavailable'}</span></td>
                        </tr>
                      ))}
                      {!inventory.length && !loading && (
                        <tr><td colSpan="4" className="text-center text-muted py-4">No inventory records yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {activeTab === 'sales' && (
              <div className="tab-pane fade show active" id="tab-sales" role="tabpanel" aria-labelledby="nav-sales">
                <div className="row g-4">
                  {[
                    ['Daily Sales', sales.daily],
                    ['Weekly Sales', sales.weekly],
                    ['Monthly Sales', sales.monthly]
                  ].map(([title, entries]) => (
                    <div className="col-lg-4" key={title}>
                      <div className="panel">
                        <h5>{title}</h5>
                        {entries.length ? entries.map(entry => (
                          <div className="sales-bar" key={entry.period}>
                            <span>{String(entry.period)}</span><div><i style={{ width: `${Math.max(4, Number(entry.revenue) / Math.max(...entries.map(value => Number(value.revenue)), 1) * 100)}%` }} /></div>
                            <strong>₹{Number(entry.revenue).toFixed(2)}</strong>
                          </div>
                        )) : <p className="text-muted">No sales recorded yet.</p>}
                      </div>
                    </div>
                  ))}
                  <div className="col-12">
                    <div className="panel">
                      <h5>Best-Selling Products</h5>
                      {sales.bestSelling.length ? sales.bestSelling.map(item => (
                        <div className="category-list-row" key={item.id}><strong>{item.name}</strong><span>{item.quantity_sold} sold</span></div>
                      )) : <p className="text-muted">No completed sales yet.</p>}
                    </div>
                  </div>
                </div>
              </div>
            )}
            {activeTab === 'messages' && (
              <div className="tab-pane fade show active" id="tab-messages" role="tabpanel" aria-labelledby="nav-messages">
                <div className="panel">
                  <h5>Contact Messages <span className="text-muted fw-normal">({messages.length})</span></h5>
                  {messages.length ? messages.map(message => (
                    <div className="contact-message" key={message.id}><strong>{message.name}</strong><small className="d-block">{message.email} • {message.subject} • {new Date(message.created_at).toLocaleString('en-IN')}</small><p>{message.message}</p></div>
                  )) : <p className="text-muted">No contact messages yet.</p>}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {selectedOrder && (
        <div
          className="modal d-block"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-details-title"
          style={{ backgroundColor: 'rgba(0,0,0,.5)' }}
          onClick={event => { if (event.target === event.currentTarget) setSelectedOrder(null); }}
        >
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header"><h2 className="modal-title fs-5" id="order-details-title">Order {selectedOrder.order_number}</h2><button type="button" className="btn-close" aria-label="Close" onClick={() => setSelectedOrder(null)} /></div>
              <div className="modal-body">
                <p><strong>Customer:</strong> {selectedOrder.name} ({selectedOrder.email})</p>
                <p><strong>Delivery address:</strong> {selectedOrder.delivery_address}</p>
                <p><strong>Placed:</strong> {new Date(selectedOrder.order_date).toLocaleString('en-IN')} · <strong>Status:</strong> {selectedOrder.status}</p>
                <div className="table-responsive"><table className="table">
                  <thead><tr><th>Product</th><th>Quantity</th><th>Price</th><th>Subtotal</th></tr></thead>
                  <tbody>{selectedOrder.items.map(item => <tr key={item.id}><td>{item.name}</td><td>{item.quantity}</td><td>₹{Number(item.price_at_purchase).toFixed(2)}</td><td>₹{(Number(item.price_at_purchase) * item.quantity).toFixed(2)}</td></tr>)}</tbody>
                </table></div>
                <p><strong>Payment:</strong> {selectedOrder.payment?.payment_method || '-'} ({selectedOrder.payment?.status || '-'})</p>
                <p><strong>Order total:</strong> ₹{Number(selectedOrder.total_amount).toFixed(2)}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
