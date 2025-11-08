import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE = 'http://localhost:5000/api';

function App() {
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [orders, setOrders] = useState([]);
  const [showRegister, setShowRegister] = useState(false);
  const [showOrders, setShowOrders] = useState(false);
  const [address, setAddress] = useState('');

  // Auth functions
  const register = async (username, password) => {
    try {
      const response = await axios.post(`${API_BASE}/register`, { username, password });
      localStorage.setItem('token', response.data.token);
      setUser(response.data.user);
      return response.data;
    } catch (error) {
      alert(error.response?.data?.error || 'Registration failed');
    }
  };

  const login = async (username, password) => {
    try {
      const response = await axios.post(`${API_BASE}/login`, { username, password });
      localStorage.setItem('token', response.data.token);
      setUser(response.data.user);
      return response.data;
    } catch (error) {
      alert(error.response?.data?.error || 'Login failed');
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setCart({ items: [], total: 0 });
    setOrders([]);
  };

  // Product functions
  const fetchProducts = async () => {
    try {
      const response = await axios.get(`${API_BASE}/products`);
      setProducts(response.data);
    } catch (error) {
      console.error('Failed to fetch products');
    }
  };

  const fetchCart = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/cart`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCart(response.data);
    } catch (error) {
      console.error('Failed to fetch cart');
    }
  };

  const addToCart = async (productId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_BASE}/cart`, 
        { productId }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCart(response.data);
    } catch (error) {
      alert('Failed to add item to cart');
    }
  };

  const removeFromCart = async (productId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.delete(`${API_BASE}/cart/${productId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCart(response.data);
    } catch (error) {
      alert('Failed to remove item from cart');
    }
  };

  const placeOrder = async () => {
    if (!address.trim()) {
      alert('Please enter delivery address');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_BASE}/orders`, 
        { address }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCart({ items: [], total: 0 });
      setAddress('');
      alert('Order placed successfully!');
      fetchOrders();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to place order');
    }
  };

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE}/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(response.data);
    } catch (error) {
      console.error('Failed to fetch orders');
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      // In a real app, you'd verify the token and get user info
      fetchProducts();
      fetchCart();
      fetchOrders();
    }
  }, [user]);

  if (!user) {
    return (
      <div className="app">
        <div className="auth-container">
          <h1>🍰 Cake Shop</h1>
          {showRegister ? (
            <RegisterForm onRegister={register} onSwitch={() => setShowRegister(false)} />
          ) : (
            <LoginForm onLogin={login} onSwitch={() => setShowRegister(true)} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <h1>🍰 Cake Shop</h1>
        <div className="user-info">
          <span>Welcome, {user.username}!</span>
          <button onClick={() => setShowOrders(!showOrders)}>
            {showOrders ? 'View Products' : 'View Orders'}
          </button>
          <button onClick={logout}>Logout</button>
        </div>
      </header>

      {showOrders ? (
        <OrderHistory orders={orders} />
      ) : (
        <>
          <div className="products-grid">
            {products.map(product => (
              <div key={product.id} className="product-card">
                <div className="product-image">{product.image}</div>
                <h3>{product.name}</h3>
                <p>{product.description}</p>
                <div className="product-footer">
                  <span className="price">${product.price}</span>
                  <button onClick={() => addToCart(product.id)}>Add to Cart</button>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-section">
            <h2>Shopping Cart</h2>
            {cart.items.length === 0 ? (
              <p>Your cart is empty</p>
            ) : (
              <>
                {cart.items.map(item => (
                  <div key={item.productId} className="cart-item">
                    <span>{item.image} {item.name} (x{item.quantity})</span>
                    <span>${(item.price * item.quantity).toFixed(2)}</span>
                    <button onClick={() => removeFromCart(item.productId)}>Remove</button>
                  </div>
                ))}
                <div className="cart-total">
                  <strong>Total: ${cart.total.toFixed(2)}</strong>
                </div>
                <div className="order-form">
                  <input
                    type="text"
                    placeholder="Delivery Address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                  <button onClick={placeOrder}>Place Order</button>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function LoginForm({ onLogin, onSwitch }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onLogin(username, password);
  };

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      <h2>Login</h2>
      <input
        type="text"
        placeholder="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
      />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      <button type="submit">Login</button>
      <p>
        Don't have an account?{' '}
        <button type="button" onClick={onSwitch} className="link-button">
          Register
        </button>
      </p>
    </form>
  );
}

function RegisterForm({ onRegister, onSwitch }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onRegister(username, password);
  };

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      <h2>Register</h2>
      <input
        type="text"
        placeholder="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
      />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      <button type="submit">Register</button>
      <p>
        Already have an account?{' '}
        <button type="button" onClick={onSwitch} className="link-button">
          Login
        </button>
      </p>
    </form>
  );
}

function OrderHistory({ orders }) {
  if (orders.length === 0) {
    return <div className="orders-container"><p>No orders yet</p></div>;
  }

  return (
    <div className="orders-container">
      <h2>Your Orders</h2>
      {orders.map(order => (
        <div key={order.id} className="order-card">
          <div className="order-header">
            <span>Order #{order.id.slice(0, 8)}</span>
            <span>{new Date(order.orderDate).toLocaleDateString()}</span>
          </div>
          <p><strong>Address:</strong> {order.address}</p>
          <div className="order-items">
            {order.items.map(item => (
              <div key={item.productId} className="order-item">
                <span>{item.image} {item.name} x{item.quantity}</span>
                <span>${(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="order-total">
            <strong>Total: ${order.total.toFixed(2)}</strong>
          </div>
        </div>
      ))}
    </div>
  );
}

export default App;