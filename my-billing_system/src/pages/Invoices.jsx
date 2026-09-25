import { useEffect, useState } from "react";
import "../Invoice.css";
import axios from "axios";
const API_URL = import.meta.env.VITE_API_URL;

function Invoices() {

const [customers, setCustomers] = useState([]);
const [products, setProducts] = useState([]);
const [invoices, setInvoices] = useState([]);

const [customerId, setCustomerId] = useState("");
const [selectedInvoiceId, setSelectedInvoiceId] = useState(null);
const [downloadingId, setDownloadingId] = useState(null);

const [items, setItems] = useState([
{
productId: "",
quantity: 1
}
]);

useEffect(() => {


axios
  .get(`${API_URL}/api/customer`)
  .then((res) => setCustomers(res.data))
  .catch((err) => console.log(err));

axios
  .get(`${API_URL}/api/product`)
  .then((res) => setProducts(res.data))
  .catch((err) => console.log(err));

loadInvoices();

}, []);

const loadInvoices = () => {
  axios
    .get(`${API_URL}/api/invoices`)
    .then((res) => {
      console.log("Invoices:", res.data);
      setInvoices(res.data);
    })
    .catch((err) => console.log(err));
};

const handleDownloadPdf = async (id) => {
  if (!id) return;
  setDownloadingId(id);
  try {
    const res = await axios.get(`${API_URL}/api/invoices/${id}/pdf`, {
      responseType: "blob",
    });

    const file = new Blob([res.data], { type: "application/pdf" });
    const fileURL = URL.createObjectURL(file);

    const link = document.createElement("a");
    link.href = fileURL;
    link.setAttribute("download", `invoice-${id}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(fileURL);
  } catch (err) {
    console.error("Error downloading PDF:", err);
    alert("Failed to download invoice PDF. Make sure backend is running.");
  } finally {
    setDownloadingId(null);
  }
};

const handleItemChange = (index, field, value) => {
const updated = [...items];
updated[index][field] = value;
setItems(updated);
};

const addItem = () => {
setItems([
...items,
{
productId: "",
quantity: 1
}
]);
};

const removeItem = (index) => {
const updated = items.filter((_, i) => i !== index);
setItems(updated);
};

const handleSubmit = (e) => {
e.preventDefault();

const payload = {
  customer: {
    id: Number(customerId)
  },
  items: items.map((item) => ({
    product: {
      id: Number(item.productId)
    },
    quantity: Number(item.quantity)
  }))
};

axios
  .post(`${API_URL}/api/invoices`, payload)
  .then(() => {

    loadInvoices();

    setCustomerId("");

    setItems([
      {
        productId: "",
        quantity: 1
      }
    ]);

    alert("Invoice Created Successfully");

  })
  .catch((err) => {
    console.log(err);
    alert("Failed to create invoice");
  });
};
const selectedCustomer = customers.find(
(c) => c.id === Number(customerId)
);

const calculateTotals = () => {

let subtotal = 0;
let gst = 0;

items.forEach((item) => {

  const product = products.find(
    (p) => p.id === Number(item.productId)
  );

  if (product) {

    const baseAmount =
      product.sellingPrice * item.quantity;

    const gstAmount =
      (baseAmount * product.gstRate) / 100;

    subtotal += baseAmount;
    gst += gstAmount;
  }
});

return {
  subtotal,
  gst,
  total: subtotal + gst
};

};

const totals = calculateTotals();

return (
  <div className="invoice-page">

    {/* HEADER */}
    <div className="invoice-header">
      <h1>🧾 Invoice Management</h1>
      <p>Create invoices, calculate GST and manage invoice history.</p>
    </div>

    {/* CUSTOMER CARD */}
    <div className="invoice-card">

      <h2>Select Customer</h2>

      <select
        className="customer-select"
        value={customerId}
        onChange={(e) => setCustomerId(e.target.value)}
      >
        <option value="">Choose Customer</option>

        {customers.map((customer) => (
          <option
            key={customer.id}
            value={customer.id}
          >
            {customer.customerName}
          </option>
        ))}
      </select>

      {selectedCustomer && (
        <div className="customer-info">

          <div className="info-box">
            <label>Name</label>
            <p>{selectedCustomer.customerName}</p>
          </div>

          <div className="info-box">
            <label>Phone</label>
            <p>{selectedCustomer.phoneNumber}</p>
          </div>

          <div className="info-box">
            <label>Email</label>
            <p>{selectedCustomer.email}</p>
          </div>

          <div className="info-box">
            <label>GST Number</label>
            <p>{selectedCustomer.gstNumber}</p>
          </div>

        </div>
      )}

    </div>

    {/* PRODUCT CARD */}
    <div className="invoice-card">

      <h2>Invoice Items</h2>

      <table className="product-table">

        <thead>
          <tr>
            <th>Product</th>
            <th>Price</th>
            <th>GST %</th>
            <th>Qty</th>
            <th>Total</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>

          {items.map((item, index) => {

            const selectedProduct = products.find(
              (p) => p.id === Number(item.productId)
            );

            const lineTotal =
              selectedProduct
                ? selectedProduct.sellingPrice *
                  item.quantity
                : 0;

            return (
              <tr key={index}>

                <td>

                  <select
                    className="product-select"
                    value={item.productId}
                    onChange={(e) =>
                      handleItemChange(
                        index,
                        "productId",
                        e.target.value
                      )
                    }
                  >
                    <option value="">
                      Select Product
                    </option>

                    {products.map((product) => (
                      <option
                        key={product.id}
                        value={product.id}
                      >
                        {product.productName}
                      </option>
                    ))}

                  </select>

                </td>

                <td>
                  ₹
                  {selectedProduct?.sellingPrice ||
                    0}
                </td>

                <td>
                  {selectedProduct?.gstRate || 0}%
                </td>

                <td>

                  <input
                    className="qty-input"
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) =>
                      handleItemChange(
                        index,
                        "quantity",
                        e.target.value
                      )
                    }
                  />

                </td>

                <td>
                  ₹{lineTotal.toFixed(2)}
                </td>

                <td>

                  <button
                    className="remove-btn"
                    onClick={() =>
                      removeItem(index)
                    }
                  >
                    Delete
                  </button>

                </td>

              </tr>
            );
          })}

        </tbody>

      </table>

      <button
        className="add-btn"
        type="button"
        onClick={addItem}
      >
        + Add Product
      </button>

    </div>

    {/* SUMMARY */}
    <div className="invoice-card">

      <h2>Invoice Summary</h2>

      <div className="summary-grid">

        <div className="summary-box">
          <h3>Subtotal</h3>
          <h2>
            ₹{totals.subtotal.toFixed(2)}
          </h2>
        </div>

        <div className="summary-box">
          <h3>GST Amount</h3>
          <h2>
            ₹{totals.gst.toFixed(2)}
          </h2>
        </div>

        <div className="summary-box grand-total">
          <h3>Grand Total</h3>
          <h2>
            ₹{totals.total.toFixed(2)}
          </h2>
        </div>

      </div>

    </div>

    {/* CREATE BUTTON */}
    <div className="invoice-card">

      <button
        className="create-btn"
        onClick={handleSubmit}
      >
        Generate Invoice
      </button>

    </div>

    {/* HISTORY */}
    <div className="invoice-card">

      <div className="history-toolbar">
        <h2>Invoice History</h2>
        <button
          type="button"
          className="download-selected-btn"
          disabled={!selectedInvoiceId || downloadingId === selectedInvoiceId}
          onClick={() => handleDownloadPdf(selectedInvoiceId)}
        >
          {downloadingId === selectedInvoiceId
            ? "⏳ Downloading..."
            : selectedInvoiceId
            ? `📥 Download PDF (Invoice #${selectedInvoiceId})`
            : "📥 Select Invoice to Download PDF"}
        </button>
      </div>

      <div className="invoice-table-wrapper"> 

        <table className="invoice-history">

          <thead>
            <tr>
              <th style={{ width: "40px", textAlign: "center" }}>Select</th>
              <th>ID</th>
              <th>Customer</th>
              <th>Subtotal</th>
              <th>GST</th>
              <th>Total</th>
              <th>Date</th>
              <th style={{ textAlign: "center" }}>Action</th>
            </tr>
          </thead>

          <tbody>
            {invoices.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: "center", padding: "16px" }}>
                  No invoices found
                </td>
              </tr>
            ) : (
              invoices.map((invoice) => (
                <tr
                  key={invoice.id}
                  className={selectedInvoiceId === invoice.id ? "selected-invoice-row" : ""}
                  onClick={() => setSelectedInvoiceId(invoice.id)}
                  style={{ cursor: "pointer" }}
                >
                  <td style={{ textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
                    <input
                      type="radio"
                      name="selectedInvoice"
                      checked={selectedInvoiceId === invoice.id}
                      onChange={() => setSelectedInvoiceId(invoice.id)}
                    />
                  </td>
                  <td><strong>#{invoice.id}</strong></td>
                  <td>{invoice.customer?.customerName || "N/A"}</td>
                  <td>₹{invoice.subTotal}</td>
                  <td>₹{invoice.gstAmount}</td>
                  <td><strong>₹{invoice.totalAmount}</strong></td>
                  <td>
                    {new Date(invoice.invoiceDate).toLocaleString()}
                  </td>
                  <td style={{ textAlign: "center" }}>
                    <button
                      type="button"
                      className="pdf-download-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedInvoiceId(invoice.id);
                        handleDownloadPdf(invoice.id);
                      }}
                      disabled={downloadingId === invoice.id}
                      title="Download PDF"
                    >
                      {downloadingId === invoice.id ? "⏳" : "📄 PDF"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>

        </table>

      </div>

    </div>

  </div>
);
}

export default Invoices;
