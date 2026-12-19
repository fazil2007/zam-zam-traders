import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import WhatsAppButton from "./components/WhatsAppButton";
import AdminProtectedRoute from "./components/AdminProtectedRoute";

import Home from "./pages/Home";
const Products = lazy(() => import("./pages/Products"));
const Wishlist = lazy(() => import("./pages/Wishlist"));
const Compare = lazy(() => import("./pages/Compare"));
const ProductDetails = lazy(() => import("./pages/ProductDetails"));
const Cart = lazy(() => import("./pages/Cart"));
const Quotation = lazy(() => import("./pages/Quotation"));
const Checkout = lazy(() => import("./pages/Checkout"));
const OrderConfirmation = lazy(() => import("./pages/OrderConfirmation"));
const MyOrders = lazy(() => import("./pages/MyOrders"));

const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminProducts = lazy(() => import("./pages/AdminProducts"));
const ProductMediaManager = lazy(() => import("./pages/ProductMediaManager"));
const ManageProducts = lazy(() => import("./pages/ManageProducts"));
const AdminInventory = lazy(() => import("./pages/AdminInventory"));
const AdminVariantInventory = lazy(() => import("./pages/AdminVariantInventory"));
const AdminOrders = lazy(() => import("./pages/AdminOrders"));
const AdminAnalytics = lazy(() => import("./pages/AdminAnalytics"));
const AdminQuotations = lazy(() => import("./pages/AdminQuotations"));
const AdminBilling = lazy(() => import("./pages/AdminBilling"));
const CustomerManagement = lazy(() => import("./pages/CustomerManagement"));
const AdminPayments = lazy(() => import("./pages/AdminPayments"));
const FinancialReports = lazy(() => import("./pages/FinancialReports"));

// Social AI Pages
const SocialAI = lazy(() => import("./pages/SocialAI"));
const PostGenerator = lazy(() => import("./pages/PostGenerator"));

import { CartProvider } from "./context/CartContext";

function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <Navbar />

        <Suspense fallback={<main className="pdp-state" role="status">Loading…</main>}>
        <Routes>
          {/* PUBLIC CUSTOMER PAGES */}

          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Products />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/products/:id" element={<ProductDetails />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/quotation" element={<Quotation />} />
          <Route path="/checkout" element={<Checkout />} />

          <Route
            path="/order-confirmation"
            element={<OrderConfirmation />}
          />

          <Route path="/orders" element={<MyOrders />} />

          {/* ADMIN LOGIN */}

          <Route
            path="/admin/login"
            element={<AdminLogin />}
          />

          {/* PROTECTED ADMIN PAGES */}

          <Route element={<AdminProtectedRoute />}>

            <Route
              path="/admin"
              element={<AdminDashboard />}
            />

            <Route
              path="/admin/products"
              element={<AdminProducts />}
            />

            <Route path="/admin/product-media" element={<ProductMediaManager />} />

            <Route
              path="/admin/manage-products"
              element={<ManageProducts />}
            />

            <Route
              path="/admin/inventory"
              element={<AdminInventory />}
            />
            <Route path="/admin/variant-inventory" element={<AdminVariantInventory />} />

            <Route
              path="/admin/orders"
              element={<AdminOrders />}
            />

            <Route
              path="/admin/quotations"
              element={<AdminQuotations />}
            />

            <Route
              path="/admin/billing"
              element={<AdminBilling />}
            />

            <Route
              path="/admin/customers"
              element={<CustomerManagement />}
            />

            <Route
              path="/admin/payments"
              element={<AdminPayments />}
            />

            <Route
              path="/admin/reports"
              element={<FinancialReports />}
            />

            <Route
              path="/admin/analytics"
              element={<AdminAnalytics />}
            />

            {/* SOCIAL AI */}

            <Route
              path="/admin/social-ai"
              element={<SocialAI />}
            />

            {/* INSTAGRAM POST GENERATOR */}

            <Route
              path="/admin/social-ai/post-generator"
              element={<PostGenerator />}
            />

          </Route>
        </Routes>
        </Suspense>

        <WhatsAppButton />
      </BrowserRouter>
    </CartProvider>
  );
}

export default App;
