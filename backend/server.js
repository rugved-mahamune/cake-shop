const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const app = express();
const PORT = 5000;
const JWT_SECRET = 'your-secret-key';

app.use(cors());
app.use(express.json());

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Morty Store API',
      version: '1.0.0',
      description: 'API for Morty Store - a cozy neighborhood shop offering freshly baked cakes, handmade sandwiches, and catering essentials',
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./server.js'], // Path to the API docs
};

const specs = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

// Load data from morty.json
const mortyData = JSON.parse(fs.readFileSync(path.join(__dirname, 'morty.json'), 'utf8'));

// Image mapping for different categories
const imageMap = {
  // Cakes
  'Chocolate Truffle Cake': '🍫',
  'Dark Chocolate Cake': '🍫',
  'Milk Chocolate Cake': '🍫',
  'Choco Chip Cake': '🍫',
  'Mocha Chocolate Cake': '☕',
  'Hazelnut Chocolate Cake': '🥜',
  'Vanilla Bean Cake': '🍰',
  'Red Velvet Cake': '🎂',
  'Blueberry Cheesecake': '🫐',
  'Black Forest Cake': '�',
  'Pineapple Cake': '🍍',
  'Strawberry Cake': '🍓',
  'Mango Cake': '🥭',
  'Kiwi Fruit Cake': '🥝',
  'Mixed Fruit Cake': '🍓',
  
  // Vegetarian Sandwiches
  'Grilled Veggie Sandwich': '🥪',
  'Paneer Tikka Sandwich': '🥪',
  'Cheese & Tomato Sandwich': '🥪',
  'Avocado Spinach Sandwich': '🥑',
  'Corn & Mayo Sandwich': '🌽',
  
  // Non-Vegetarian Sandwiches
  'Chicken Club Sandwich': '🍗',
  'Tuna Melt Sandwich': '🐟',
  'Smoked Chicken Sandwich': '�',
  'Egg & Cheese Sandwich': '🥚',
  'BBQ Chicken Sandwich': '🍗',
  
  // Essentials
  'Small Paper Plates (10 pcs)': '🍽️',
  'Birthday Candles (Pack of 10)': '🕯️',
  'Number Candles': '🕯️',
  'Sparkling Candles (Pack of 5)': '✨',
  'Plastic Cake Knife': '🔪',
  'Plastic Knife Set (5 pcs)': '🔪'
};

// Transform morty data into products array with IDs
let products = [];
let productId = 1;

mortyData.items.forEach(category => {
  category.products.forEach(product => {
    products.push({
      id: productId++,
      name: product.name,
      price: product.price,
      description: product.description,
      category: category.category,
      image: imageMap[product.name] || '🛍️'
    });
  });
});

// In-memory storage (replace with database in production)
let users = [];
let carts = {};
let orders = [];

// Auth middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Routes

/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       required:
 *         - username
 *         - password
 *       properties:
 *         id:
 *           type: string
 *           description: User ID
 *         username:
 *           type: string
 *           description: Username
 *         password:
 *           type: string
 *           description: Password
 *     Product:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           description: Product ID
 *         name:
 *           type: string
 *           description: Product name
 *         price:
 *           type: number
 *           description: Product price
 *         description:
 *           type: string
 *           description: Product description
 *         category:
 *           type: string
 *           description: Product category
 *         image:
 *           type: string
 *           description: Product emoji image
 *     CartItem:
 *       type: object
 *       properties:
 *         productId:
 *           type: integer
 *           description: Product ID
 *         name:
 *           type: string
 *           description: Product name
 *         price:
 *           type: number
 *           description: Product price
 *         quantity:
 *           type: integer
 *           description: Quantity
 *         image:
 *           type: string
 *           description: Product emoji image
 *     Cart:
 *       type: object
 *       properties:
 *         items:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/CartItem'
 *         total:
 *           type: number
 *           description: Total cart value
 *     Order:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: Order ID
 *         userId:
 *           type: string
 *           description: User ID
 *         items:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/CartItem'
 *         total:
 *           type: number
 *           description: Total order value
 *         address:
 *           type: string
 *           description: Delivery address
 *         status:
 *           type: string
 *           description: Order status
 *         orderDate:
 *           type: string
 *           format: date-time
 *           description: Order date
 */

/**
 * @swagger
 * /api/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - password
 *             properties:
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 token:
 *                   type: string
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     username:
 *                       type: string
 *       400:
 *         description: Bad request
 *       500:
 *         description: Internal server error
 */
// Register
app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const existingUser = users.find(user => user.username === username);
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: uuidv4(),
      username,
      password: hashedPassword
    };

    users.push(user);
    
    const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET);
    res.json({ 
      message: 'User registered successfully',
      token,
      user: { id: user.id, username: user.username }
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/login:
 *   post:
 *     summary: Login user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - password
 *             properties:
 *               username:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 token:
 *                   type: string
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     username:
 *                       type: string
 *       400:
 *         description: Invalid credentials
 *       500:
 *         description: Internal server error
 */
// Login
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const user = users.find(user => user.username === username);
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET);
    res.json({ 
      message: 'Login successful',
      token,
      user: { id: user.id, username: user.username }
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * @swagger
 * /api/shop:
 *   get:
 *     summary: Get shop information
 *     tags: [Shop]
 *     responses:
 *       200:
 *         description: Shop information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 shop_name:
 *                   type: string
 *                   example: "Morty Store"
 *                 description:
 *                   type: string
 *                   example: "Morty Store is a cozy neighborhood shop offering freshly baked cakes, handmade sandwiches, and catering essentials like paper plates, candles, and plastic knives."
 */
// Get shop information
app.get('/api/shop', (req, res) => {
  res.json({
    shop_name: mortyData.shop_name,
    description: mortyData.description
  });
});

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Get all products
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: List of all products
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Product'
 */
// Get products
app.get('/api/products', (req, res) => {
  res.json(products);
});

/**
 * @swagger
 * /api/products/category/{category}:
 *   get:
 *     summary: Get products by category
 *     tags: [Products]
 *     parameters:
 *       - in: path
 *         name: category
 *         required: true
 *         schema:
 *           type: string
 *           enum: [Cakes, "Vegetarian Sandwiches", "Non-Vegetarian Sandwiches", Essentials]
 *         description: Product category
 *     responses:
 *       200:
 *         description: List of products in the specified category
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Product'
 */
// Get products by category
app.get('/api/products/category/:category', (req, res) => {
  const { category } = req.params;
  const filteredProducts = products.filter(product => 
    product.category.toLowerCase() === category.toLowerCase()
  );
  res.json(filteredProducts);
});

/**
 * @swagger
 * /api/categories:
 *   get:
 *     summary: Get all categories
 *     tags: [Products]
 *     responses:
 *       200:
 *         description: List of all categories with product counts
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   name:
 *                     type: string
 *                     description: Category name
 *                   count:
 *                     type: integer
 *                     description: Number of products in category
 */
// Get all categories
app.get('/api/categories', (req, res) => {
  const categories = mortyData.items.map(item => ({
    name: item.category,
    count: item.products.length
  }));
  res.json(categories);
});

/**
 * @swagger
 * /api/cart:
 *   get:
 *     summary: Get user's cart
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User's cart retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Cart'
 *       401:
 *         description: Access token required
 *       403:
 *         description: Invalid token
 */
// Get cart
app.get('/api/cart', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const userCart = carts[userId] || { items: [], total: 0 };
  res.json(userCart);
});

/**
 * @swagger
 * /api/cart:
 *   post:
 *     summary: Add item to cart
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - productId
 *             properties:
 *               productId:
 *                 type: integer
 *                 description: Product ID to add to cart
 *               quantity:
 *                 type: integer
 *                 default: 1
 *                 description: Quantity to add
 *     responses:
 *       200:
 *         description: Item added to cart successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Cart'
 *       401:
 *         description: Access token required
 *       403:
 *         description: Invalid token
 *       404:
 *         description: Product not found
 */
// Add to cart
app.post('/api/cart', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const { productId, quantity = 1 } = req.body;

  const product = products.find(p => p.id === parseInt(productId));
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  if (!carts[userId]) {
    carts[userId] = { items: [], total: 0 };
  }

  const existingItem = carts[userId].items.find(item => item.productId === productId);
  
  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    carts[userId].items.push({
      productId: product.id,
      name: product.name,
      price: product.price,
      quantity: quantity,
      image: product.image
    });
  }

  // Calculate total
  carts[userId].total = carts[userId].items.reduce((total, item) => {
    return total + (item.price * item.quantity);
  }, 0);

  res.json(carts[userId]);
});

/**
 * @swagger
 * /api/cart/{productId}:
 *   delete:
 *     summary: Remove item from cart
 *     tags: [Cart]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Product ID to remove from cart
 *     responses:
 *       200:
 *         description: Item removed from cart successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Cart'
 *       401:
 *         description: Access token required
 *       403:
 *         description: Invalid token
 *       404:
 *         description: Cart not found
 */
// Remove from cart
app.delete('/api/cart/:productId', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const { productId } = req.params;

  if (!carts[userId]) {
    return res.status(404).json({ error: 'Cart not found' });
  }

  carts[userId].items = carts[userId].items.filter(item => item.productId !== parseInt(productId));
  
  // Recalculate total
  carts[userId].total = carts[userId].items.reduce((total, item) => {
    return total + (item.price * item.quantity);
  }, 0);

  res.json(carts[userId]);
});

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Place an order
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - address
 *             properties:
 *               address:
 *                 type: string
 *                 description: Delivery address
 *     responses:
 *       200:
 *         description: Order placed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 order:
 *                   $ref: '#/components/schemas/Order'
 *       400:
 *         description: Cart is empty or address is required
 *       401:
 *         description: Access token required
 *       403:
 *         description: Invalid token
 */
// Place order
app.post('/api/orders', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const { address } = req.body;

  if (!carts[userId] || carts[userId].items.length === 0) {
    return res.status(400).json({ error: 'Cart is empty' });
  }

  if (!address) {
    return res.status(400).json({ error: 'Address is required' });
  }

  const order = {
    id: uuidv4(),
    userId: userId,
    items: [...carts[userId].items],
    total: carts[userId].total,
    address: address,
    status: 'confirmed',
    orderDate: new Date().toISOString()
  };

  orders.push(order);
  
  // Clear cart after order
  carts[userId] = { items: [], total: 0 };

  res.json({ 
    message: 'Order placed successfully',
    order 
  });
});

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Get user's orders
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User's orders retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Order'
 *       401:
 *         description: Access token required
 *       403:
 *         description: Invalid token
 */
// Get user orders
app.get('/api/orders', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const userOrders = orders.filter(order => order.userId === userId);
  res.json(userOrders);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});