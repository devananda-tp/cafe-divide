document.addEventListener("DOMContentLoaded", () => {
  const GST_RATE = 0.05;
  const PROMO_CODES = {
    BREW10: { type: "percent", value: 0.10, label: "BREW10 (10% off)" },
    COFFEE20: { type: "percent", value: 0.20, label: "COFFEE20 (20% off)" },
    FIRST50: { type: "flat", value: 50, label: "FIRST50 (Rs 50 off)" }
  };

  const ITEM_REQUIREMENTS = {
    "Caramel Macchiato": [
      { id: "milk", label: "Milk Type", options: ["Whole Milk", "Oat Milk", "Almond Milk", "Skim Milk"] },
      { id: "temp", label: "Temperature", options: ["Hot", "Iced", "Less Ice"] },
      { id: "sweetness", label: "Caramel Drizzle", options: ["Standard", "Extra Caramel", "Light"] }
    ],
    "Macha Coffee": [
      { id: "milk", label: "Milk Type", options: ["Oat Milk", "Whole Milk", "Soy Milk"] },
      { id: "sweetness", label: "Sweetness Level", options: ["Normal", "Less Sweet", "Unsweetened"] },
      { id: "temp", label: "Serving Style", options: ["Iced", "Hot"] }
    ],
    "Strawberry Milk": [
      { id: "milk", label: "Milk Base", options: ["Chilled Dairy Milk", "Oat Milk", "Lactose-Free"] },
      { id: "sweetness", label: "Berry Syrup", options: ["Regular", "Extra Berry", "Light"] },
      { id: "ice", label: "Ice Level", options: ["Regular Ice", "No Ice"] }
    ],
    "Latte": [
      { id: "milk", label: "Milk Type", options: ["Whole Milk", "Oat Milk", "Almond Milk"] },
      { id: "shots", label: "Espresso Shots", options: ["Single Shot", "Double Shot"] },
      { id: "temp", label: "Temperature", options: ["Hot", "Iced"] }
    ],
    "French Toast": [
      { id: "bread", label: "Bread Cut", options: ["Brioche", "Sourdough", "Whole Wheat"] },
      { id: "topping", label: "Topping", options: ["Maple Syrup & Butter", "Honey & Berries", "Cinnamon Sugar"] },
      { id: "doneness", label: "Crispiness", options: ["Golden Soft", "Extra Crispy"] }
    ],
    "Garlic Bread": [
      { id: "style", label: "Preparation", options: ["Herb Butter", "Cheesy Garlic", "Spicy Chilli Garlic"] },
      { id: "doneness", label: "Toast Level", options: ["Standard", "Well Toasted"] }
    ]
  };

  const orderItems = {};
  let activeItem = null;
  let appliedPromo = null;
  let selectedPaymentMethod = null;
  let paymentTimestamp = null;
  let currentDiscountedTotal = 0;

  const searchInput = document.getElementById("search-input");
  const cards = document.querySelectorAll(".food-card");
  const noResults = document.getElementById("no-results");
  const customizeButtons = document.querySelectorAll(".customize-btn");
  const orderItemsBody = document.getElementById("order-items-body");
  const subtotalEl = document.getElementById("subtotal-amount");
  const gstEl = document.getElementById("gst-amount");
  const grandTotalEl = document.getElementById("grand-total-amount");
  const discountRow = document.getElementById("discount-row");
  const discountLabelEl = document.getElementById("discount-label");
  const discountAmountEl = document.getElementById("discount-amount");
  const discountedTotalEl = document.getElementById("discounted-total-amount");

  const promoInput = document.getElementById("promo-input");
  const applyPromoBtn = document.getElementById("apply-promo-btn");
  const promoMessage = document.getElementById("promo-message");

  const placeOrderBtn = document.getElementById("place-order-btn");
  const printBillBtn = document.getElementById("print-bill-btn");
  const paidBadge = document.getElementById("paid-badge");
  const paidMethodText = document.getElementById("paid-method-text");
  const printPaymentLine = document.getElementById("print-payment-line");
  const printMetaLine = document.getElementById("print-meta-line");

  const drawer = document.getElementById("customize-drawer");
  const backdrop = document.getElementById("drawer-backdrop");
  const drawerTitle = document.getElementById("drawer-title");
  const drawerFields = document.getElementById("drawer-fields");
  const customizeForm = document.getElementById("customize-form");
  const drawerCloseBtn = document.getElementById("drawer-close-btn");
  const drawerCancelBtn = document.getElementById("drawer-cancel-btn");

  const paymentBackdrop = document.getElementById("payment-modal-backdrop");
  const paymentForm = document.getElementById("payment-form");
  const paymentPayableAmount = document.getElementById("payment-payable-amount");
  const paymentCloseBtn = document.getElementById("payment-close-btn");
  const paymentCancelBtn = document.getElementById("payment-cancel-btn");

  function syncPrintHeader() {
    const methodText = selectedPaymentMethod || "Pending";
    printPaymentLine.textContent = `Payment Method: ${methodText} · Total: Rs ${currentDiscountedTotal.toFixed(2)}`;
    const promoText = appliedPromo ? `Promo: ${appliedPromo.label}` : "Promo: None";
    const timeText = paymentTimestamp ? `Paid at: ${paymentTimestamp}` : "Status: Unpaid";
    printMetaLine.textContent = `${promoText} · ${timeText}`;
  }

  function calculateDiscount(grandTotal) {
    if (!appliedPromo || grandTotal <= 0) return 0;
    if (appliedPromo.type === "percent") {
      return grandTotal * appliedPromo.value;
    }
    return Math.min(grandTotal, appliedPromo.value);
  }

  function renderOrder() {
    const entries = Object.values(orderItems);
    orderItemsBody.innerHTML = "";

    if (entries.length === 0) {
      orderItemsBody.innerHTML = `
        <tr>
          <td colspan="5" class="empty-order">No items selected yet.</td>
        </tr>
      `;
      subtotalEl.textContent = "Rs 0.00";
      gstEl.textContent = "Rs 0.00";
      grandTotalEl.textContent = "Rs 0.00";
      discountRow.style.display = "none";
      discountAmountEl.textContent = "-Rs 0.00";
      discountedTotalEl.textContent = "Rs 0.00";
      currentDiscountedTotal = 0;
      syncPrintHeader();
      return;
    }

    let subtotal = 0;

    entries.forEach((entry) => {
      const itemTotal = entry.price * entry.qty;
      subtotal += itemTotal;

      const row = document.createElement("tr");
      row.innerHTML = `
        <td>
          ${entry.name}
          <span class="item-meta">${entry.notesSummary}</span>
        </td>
        <td>${entry.qty}</td>
        <td>Rs ${entry.price.toFixed(2)}</td>
        <td>Rs ${itemTotal.toFixed(2)}</td>
        <td><button type="button" class="remove-btn" data-key="${entry.key}">Remove</button></td>
      `;
      orderItemsBody.appendChild(row);
    });

    const gst = subtotal * GST_RATE;
    const grandTotal = subtotal + gst;
    const discount = calculateDiscount(grandTotal);
    const discountedTotal = Math.max(0, grandTotal - discount);
    currentDiscountedTotal = discountedTotal;

    subtotalEl.textContent = `Rs ${subtotal.toFixed(2)}`;
    gstEl.textContent = `Rs ${gst.toFixed(2)}`;
    grandTotalEl.textContent = `Rs ${grandTotal.toFixed(2)}`;

    if (appliedPromo && discount > 0) {
      discountRow.style.display = "flex";
      discountLabelEl.textContent = `Promo (${appliedPromo.label})`;
      discountAmountEl.textContent = `-Rs ${discount.toFixed(2)}`;
    } else {
      discountRow.style.display = "none";
      discountAmountEl.textContent = "-Rs 0.00";
    }

    discountedTotalEl.textContent = `Rs ${discountedTotal.toFixed(2)}`;
    syncPrintHeader();

    orderItemsBody.querySelectorAll(".remove-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-key");
        if (orderItems[key]) {
          orderItems[key].qty -= 1;
          if (orderItems[key].qty <= 0) {
            delete orderItems[key];
          }
          renderOrder();
        }
      });
    });
  }

  function openDrawer(name, price) {
    activeItem = { name, price };
    drawerTitle.textContent = `Customize ${name} (Rs ${price})`;

    const fields = ITEM_REQUIREMENTS[name] || [
      { id: "pref", label: "Preference", options: ["Standard", "Custom"] }
    ];

    const fieldHtml = fields.map((field) => {
      const opts = field.options.map((opt) => `<option value="${opt}">${opt}</option>`).join("");
      return `
        <div class="field-group">
          <label for="req-${field.id}">${field.label}</label>
          <select id="req-${field.id}" name="${field.id}">${opts}</select>
        </div>
      `;
    }).join("");

    drawerFields.innerHTML = `
      ${fieldHtml}
      <div class="field-group">
        <label for="req-qty">Quantity</label>
        <input type="number" id="req-qty" name="qty" min="1" max="20" value="1" required>
      </div>
      <div class="field-group">
        <label for="req-notes">Special Notes</label>
        <input type="text" id="req-notes" name="notes" placeholder="Optional instructions...">
      </div>
    `;

    drawer.classList.add("open");
    backdrop.classList.add("open");
    backdrop.setAttribute("aria-hidden", "false");
  }

  function closeDrawer() {
    drawer.classList.remove("open");
    backdrop.classList.remove("open");
    backdrop.setAttribute("aria-hidden", "true");
    activeItem = null;
  }

  function openPaymentModal() {
    paymentPayableAmount.textContent = `Rs ${currentDiscountedTotal.toFixed(2)}`;
    paymentBackdrop.classList.add("open");
  }

  function closePaymentModal() {
    paymentBackdrop.classList.remove("open");
  }

  searchInput.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();
    let visibleCount = 0;

    cards.forEach((card) => {
      const name = card.getAttribute("data-name");
      if (name.includes(query)) {
        card.style.display = "flex";
        visibleCount += 1;
      } else {
        card.style.display = "none";
      }
    });

    noResults.style.display = visibleCount === 0 ? "block" : "none";
  });

  customizeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.getAttribute("data-item");
      const price = parseFloat(btn.getAttribute("data-price"));
      openDrawer(item, price);
    });
  });

  customizeForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!activeItem) return;

    const formData = new FormData(customizeForm);
    const qty = Math.max(1, parseInt(formData.get("qty") || "1", 10));
    const customNotes = (formData.get("notes") || "").toString().trim();

    const parts = [];
    for (const [key, value] of formData.entries()) {
      if (key === "qty" || key === "notes") continue;
      parts.push(value);
    }
    if (customNotes) parts.push(customNotes);

    const notesSummary = parts.join(" · ") || "Standard";
    const key = `${activeItem.name}::${notesSummary}`;

    if (!orderItems[key]) {
      orderItems[key] = {
        key,
        name: activeItem.name,
        price: activeItem.price,
        qty: 0,
        notesSummary
      };
    }
    orderItems[key].qty += qty;
    renderOrder();
    closeDrawer();
  });

  applyPromoBtn.addEventListener("click", () => {
    const code = promoInput.value.trim().toUpperCase();
    if (!code) {
      appliedPromo = null;
      promoMessage.textContent = "No promo code applied.";
      promoMessage.className = "promo-message";
      renderOrder();
      return;
    }

    if (PROMO_CODES[code]) {
      appliedPromo = PROMO_CODES[code];
      promoMessage.textContent = `Applied ${appliedPromo.label}.`;
      promoMessage.className = "promo-message valid";
    } else {
      appliedPromo = null;
      promoMessage.textContent = "Invalid promo code. Try BREW10, COFFEE20, or FIRST50.";
      promoMessage.className = "promo-message invalid";
    }
    renderOrder();
  });

  placeOrderBtn.addEventListener("click", () => {
    if (Object.keys(orderItems).length === 0) {
      alert("Please add at least one item before placing your order.");
      return;
    }
    openPaymentModal();
  });

  paymentForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const chosen = paymentForm.querySelector('input[name="paymentMethod"]:checked');
    selectedPaymentMethod = chosen ? chosen.value : "UPI";
    paymentTimestamp = new Date().toLocaleString();

    paidMethodText.textContent = selectedPaymentMethod;
    paidBadge.style.display = "block";
    syncPrintHeader();

    closePaymentModal();
    alert(`Payment confirmed via ${selectedPaymentMethod}! You can now click Print Bill.`);
  });

  printBillBtn.addEventListener("click", () => {
    if (Object.keys(orderItems).length === 0) {
      alert("Add items to your order before printing the bill.");
      return;
    }
    syncPrintHeader();
    window.print();
  });

  drawerCloseBtn.addEventListener("click", closeDrawer);
  drawerCancelBtn.addEventListener("click", closeDrawer);
  backdrop.addEventListener("click", closeDrawer);

  paymentCloseBtn.addEventListener("click", closePaymentModal);
  paymentCancelBtn.addEventListener("click", closePaymentModal);
  paymentBackdrop.addEventListener("click", (event) => {
    if (event.target === paymentBackdrop) closePaymentModal();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (drawer.classList.contains("open")) closeDrawer();
      if (paymentBackdrop.classList.contains("open")) closePaymentModal();
    }
  });
});