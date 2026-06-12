/**
 * ========================================================
 * Expense Tracker App — main.js
 * ========================================================
 * Tulis seluruh kode JavaScript kamu di sini.
 */

// ==================== DATA & STATE ====================
let transactions = [];
let editingTransactionId = null;
let filteredTransactions = [];

// Generate unique ID using timestamp
const generateId = () => +new Date();

// Get DOM elements
const incomeListElement = document.getElementById('incomeList');
const expenseListElement = document.getElementById('expenseList');
const transactionForm = document.getElementById('transactionForm');
const titleInput = document.getElementById('transactionFormTitleInput');
const amountInput = document.getElementById('transactionFormAmountInput');
const dateInput = document.getElementById('transactionFormDateInput');
const typeSelect = document.getElementById('transactionFormTypeSelect');
const submitButton = document.querySelector('[data-testid="transactionFormSubmitButton"]');
const searchForm = document.getElementById('searchTransactionForm');
const searchInput = document.getElementById('searchTransactionFormTitleInput');

// Dashboard elements
const balanceAmount = document.querySelector('.tracker-summary__balance-amount');
const incomeAmount = document.querySelector('.tracker-summary__stat-amount--income');
const expenseAmount = document.querySelector('.tracker-summary__stat-amount--expense');

// ==================== KRITERIA 1: DOM MANIPULATION ====================

/**
 * Format currency to Rupiah format
 */
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
};

/**
 * Format date to readable format
 */
const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

/**
 * Render all transactions to the screen
 */
const renderTransactions = () => {
  // Clear containers
  incomeListElement.innerHTML = '';
  expenseListElement.innerHTML = '';

  // Determine which transactions to display
  const displayTransactions = filteredTransactions.length > 0 ? filteredTransactions : transactions;

  // Render each transaction
  displayTransactions.forEach((transaction) => {
    const card = createTransactionCard(transaction);
    if (transaction.type === 'income') {
      incomeListElement.appendChild(card);
    } else {
      expenseListElement.appendChild(card);
    }
  });
};

/**
 * Create a transaction card element
 */
const createTransactionCard = (transaction) => {
  const card = document.createElement('div');
  card.className = 'tracker-transaction-card';
  card.setAttribute('data-testid', 'transactionItem');

  const typeLabel = transaction.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
  const typeClass = transaction.type === 'income' ? 'income' : 'expense';

  card.innerHTML = `
    <div class="tracker-transaction-card__header">
      <h4 class="tracker-transaction-card__title" data-testid="transactionItemTitle">${escapeHtml(transaction.title)}</h4>
      <p class="tracker-transaction-card__amount tracker-transaction-card__amount--${typeClass}" data-testid="transactionItemAmount">
        ${formatCurrency(transaction.amount)}
      </p>
    </div>
    <div class="tracker-transaction-card__body">
      <p class="tracker-transaction-card__date" data-testid="transactionItemDate">Tanggal: ${formatDate(transaction.date)}</p>
      <p class="tracker-transaction-card__type" data-testid="transactionItemType">Tipe: ${typeLabel}</p>
    </div>
    <div class="tracker-transaction-card__actions">
      <button class="tracker-transaction-card__btn tracker-transaction-card__btn--toggle" data-testid="transactionItemEditTypeButton">
        Ubah Tipe
      </button>
      <button class="tracker-transaction-card__btn tracker-transaction-card__btn--edit-form" data-testid="editFormButton-${transaction.id}">
        Edit
      </button>
      <button class="tracker-transaction-card__btn tracker-transaction-card__btn--delete" data-testid="transactionItemDeleteButton">
        Hapus
      </button>
    </div>
  `;

  // Add event listeners
  const toggleBtn = card.querySelector('.tracker-transaction-card__btn--toggle');
  const editFormBtn = card.querySelector('.tracker-transaction-card__btn--edit-form');
  const deleteBtn = card.querySelector('.tracker-transaction-card__btn--delete');

  toggleBtn.addEventListener('click', () => toggleTransactionType(transaction.id));
  editFormBtn.addEventListener('click', () => populateFormForEditing(transaction));
  deleteBtn.addEventListener('click', () => deleteTransaction(transaction.id));

  return card;
};

/**
 * Escape HTML to prevent XSS
 */
const escapeHtml = (text) => {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
};

/**
 * Handle form submission
 */
const handleFormSubmit = (e) => {
  e.preventDefault();

  const title = titleInput.value.trim();
  const amount = parseInt(amountInput.value, 10);
  const date = dateInput.value;
  const type = typeSelect.value;

  // Validation [Skilled]
  if (!title) {
    alert('Keterangan tidak boleh kosong!');
    return;
  }

  if (amount < 1) {
    alert('Nominal harus lebih dari Rp 0!');
    return;
  }

  if (editingTransactionId) {
    // Update existing transaction [Skilled]
    const transaction = transactions.find((t) => t.id === editingTransactionId);
    if (transaction) {
      transaction.title = title;
      transaction.amount = amount;
      transaction.date = date;
      transaction.type = type;
    }
    editingTransactionId = null;
    submitButton.textContent = 'Simpan';
  } else {
    // Create new transaction
    const newTransaction = {
      id: generateId(),
      title,
      amount,
      date,
      type,
    };
    transactions.push(newTransaction);
  }

  // Save to localStorage and update display
  saveTransactions();
  dispatchTransactionEvent();

  // Reset form
  transactionForm.reset();
};

/**
 * Update dashboard with totals [Advanced]
 */
const updateDashboard = () => {
  let totalIncome = 0;
  let totalExpense = 0;

  transactions.forEach((transaction) => {
    if (transaction.type === 'income') {
      totalIncome += transaction.amount;
    } else {
      totalExpense += transaction.amount;
    }
  });

  const balance = totalIncome - totalExpense;

  balanceAmount.textContent = formatCurrency(balance);
  incomeAmount.textContent = formatCurrency(totalIncome);
  expenseAmount.textContent = formatCurrency(totalExpense);
};

// ==================== KRITERIA 2: WEB STORAGE API ====================

/**
 * Save transactions to localStorage
 */
const saveTransactions = () => {
  localStorage.setItem('expenseTrackerTransactions', JSON.stringify(transactions));
};

/**
 * Load transactions from localStorage
 */
const loadTransactions = () => {
  const saved = localStorage.getItem('expenseTrackerTransactions');
  if (saved) {
    try {
      transactions = JSON.parse(saved);
    } catch (e) {
      console.error('Error loading transactions:', e);
      transactions = [];
    }
  }
};

/**
 * Delete a transaction
 */
const deleteTransaction = (id) => {
  transactions = transactions.filter((t) => t.id !== id);
  saveTransactions();
  dispatchTransactionEvent();
};

/**
 * Populate form with transaction data for editing [Skilled]
 */
const populateFormForEditing = (transaction) => {
  titleInput.value = transaction.title;
  amountInput.value = transaction.amount;
  dateInput.value = transaction.date;
  typeSelect.value = transaction.type;
  editingTransactionId = transaction.id;
  submitButton.textContent = 'Perbarui';
  titleInput.focus();
};

/**
 * Dispatch custom event when data changes [Advanced]
 */
const dispatchTransactionEvent = () => {
  document.dispatchEvent(new Event('transaction:updated'));
};

/**
 * Listen for transaction updates and re-render [Advanced]
 */
document.addEventListener('transaction:updated', () => {
  renderTransactions();
  updateDashboard();
});

// ==================== KRITERIA 3: INTERACTIVE FEATURES ====================

/**
 * Toggle transaction type (income ↔ expense)
 */
const toggleTransactionType = (id) => {
  const transaction = transactions.find((t) => t.id === id);
  if (transaction) {
    transaction.type = transaction.type === 'income' ? 'expense' : 'income';
    saveTransactions();
    dispatchTransactionEvent();
  }
};

/**
 * Search/filter transactions by title [Skilled]
 */
const filterTransactions = (keyword) => {
  const trimmedKeyword = keyword.trim().toLowerCase();

  if (!trimmedKeyword) {
    // Clear search shows all transactions [Advanced]
    filteredTransactions = [];
  } else {
    filteredTransactions = transactions.filter((t) =>
      t.title.toLowerCase().includes(trimmedKeyword)
    );
  }

  renderTransactions();
};

/**
 * Handle search form submission
 */
const handleSearchSubmit = (e) => {
  e.preventDefault();
  const keyword = searchInput.value;
  filterTransactions(keyword);
};

/**
 * Handle search input in real-time
 */
const handleSearchInput = (e) => {
  const keyword = e.target.value;
  filterTransactions(keyword);
};

// ==================== EVENT LISTENERS ====================

transactionForm.addEventListener('submit', handleFormSubmit);
searchForm.addEventListener('submit', handleSearchSubmit);
searchInput.addEventListener('input', handleSearchInput);

// ==================== INITIALIZATION ====================

document.addEventListener('DOMContentLoaded', () => {
  loadTransactions();
  renderTransactions();
  updateDashboard();
});