// ===== State =====
let transactions = JSON.parse(localStorage.getItem('budget_transactions')) || [];
let budgetGoals = JSON.parse(localStorage.getItem('budget_goals')) || {};
let editingId = null;

// ===== DOM Elements =====
const form = document.getElementById('transaction-form');
const typeSelect = document.getElementById('type');
const amountInput = document.getElementById('amount');
const categorySelect = document.getElementById('category');
const dateInput = document.getElementById('date');
const descriptionInput = document.getElementById('description');
const submitBtn = document.getElementById('submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const balanceEl = document.getElementById('balance');
const totalIncomeEl = document.getElementById('total-income');
const totalExpensesEl = document.getElementById('total-expenses');
const transactionsListEl = document.getElementById('transactions-list');
const noTransactionsEl = document.getElementById('no-transactions');
const filterTypeEl = document.getElementById('filter-type');
const filterCategoryEl = document.getElementById('filter-category');
const filterMonthEl = document.getElementById('filter-month');
const filterSearchEl = document.getElementById('filter-search');
const exportBtn = document.getElementById('export-btn');
const clearAllBtn = document.getElementById('clear-all-btn');
const confirmModal = document.getElementById('confirm-modal');
const modalMessage = document.getElementById('modal-message');
const modalConfirm = document.getElementById('modal-confirm');
const modalCancel = document.getElementById('modal-cancel');
const goalForm = document.getElementById('budget-goal-form');
const goalCategorySelect = document.getElementById('goal-category');
const goalAmountInput = document.getElementById('goal-amount');
const goalsListEl = document.getElementById('goals-list');

// ===== Chart colors =====
const CHART_COLORS = [
    '#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
    '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'
];

// ===== Init =====
function init() {
    dateInput.value = new Date().toISOString().split('T')[0];
    typeSelect.addEventListener('change', updateCategoryVisibility);
    updateCategoryVisibility();
    renderAll();
}

function updateCategoryVisibility() {
    const isExpense = typeSelect.value === 'expense';
    const expenseGroup = document.getElementById('expense-categories');
    const incomeGroup = document.getElementById('income-categories');

    expenseGroup.style.display = isExpense ? '' : 'none';
    incomeGroup.style.display = isExpense ? 'none' : '';

    // Select first visible option
    const firstOption = isExpense
        ? expenseGroup.querySelector('option')
        : incomeGroup.querySelector('option');
    if (firstOption) categorySelect.value = firstOption.value;
}

// ===== Persistence =====
function save() {
    localStorage.setItem('budget_transactions', JSON.stringify(transactions));
    localStorage.setItem('budget_goals', JSON.stringify(budgetGoals));
}

// ===== Generate ID =====
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ===== Format Currency =====
function formatCurrency(amount) {
    return '₪' + Math.abs(amount).toLocaleString('he-IL', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

// ===== Format Date =====
function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('he-IL', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

// ===== Add / Edit Transaction =====
form.addEventListener('submit', (e) => {
    e.preventDefault();

    const transaction = {
        id: editingId || generateId(),
        type: typeSelect.value,
        amount: parseFloat(amountInput.value),
        category: categorySelect.value,
        date: dateInput.value,
        description: descriptionInput.value.trim()
    };

    if (editingId) {
        const index = transactions.findIndex(t => t.id === editingId);
        if (index !== -1) transactions[index] = transaction;
        editingId = null;
        submitBtn.textContent = 'הוסף תנועה';
        cancelEditBtn.classList.add('hidden');
    } else {
        transactions.push(transaction);
    }

    save();
    form.reset();
    dateInput.value = new Date().toISOString().split('T')[0];
    updateCategoryVisibility();
    renderAll();
});

// ===== Cancel Edit =====
cancelEditBtn.addEventListener('click', () => {
    editingId = null;
    submitBtn.textContent = 'הוסף תנועה';
    cancelEditBtn.classList.add('hidden');
    form.reset();
    dateInput.value = new Date().toISOString().split('T')[0];
    updateCategoryVisibility();
});

// ===== Edit Transaction =====
function editTransaction(id) {
    const t = transactions.find(t => t.id === id);
    if (!t) return;

    editingId = id;
    typeSelect.value = t.type;
    updateCategoryVisibility();
    amountInput.value = t.amount;
    categorySelect.value = t.category;
    dateInput.value = t.date;
    descriptionInput.value = t.description;
    submitBtn.textContent = 'עדכן תנועה';
    cancelEditBtn.classList.remove('hidden');

    form.scrollIntoView({ behavior: 'smooth' });
}

// ===== Delete Transaction =====
function deleteTransaction(id) {
    showModal('האם למחוק את התנועה?', () => {
        transactions = transactions.filter(t => t.id !== id);
        save();
        renderAll();
    });
}

// ===== Modal =====
let modalCallback = null;

function showModal(message, onConfirm) {
    modalMessage.textContent = message;
    modalCallback = onConfirm;
    confirmModal.classList.remove('hidden');
}

modalConfirm.addEventListener('click', () => {
    confirmModal.classList.add('hidden');
    if (modalCallback) modalCallback();
    modalCallback = null;
});

modalCancel.addEventListener('click', () => {
    confirmModal.classList.add('hidden');
    modalCallback = null;
});

confirmModal.addEventListener('click', (e) => {
    if (e.target === confirmModal) {
        confirmModal.classList.add('hidden');
        modalCallback = null;
    }
});

// ===== Clear All =====
clearAllBtn.addEventListener('click', () => {
    if (transactions.length === 0) return;
    showModal('האם למחוק את כל התנועות? פעולה זו בלתי הפיכה.', () => {
        transactions = [];
        save();
        renderAll();
    });
});

// ===== Export CSV =====
exportBtn.addEventListener('click', () => {
    if (transactions.length === 0) return;

    const headers = ['סוג', 'סכום', 'קטגוריה', 'תאריך', 'תיאור'];
    const rows = getFilteredTransactions().map(t => [
        t.type === 'income' ? 'הכנסה' : 'הוצאה',
        t.amount.toFixed(2),
        t.category,
        t.date,
        t.description
    ]);

    const BOM = '\uFEFF';
    const csv = BOM + [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `budget_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
});

// ===== Filtering =====
function getFilteredTransactions() {
    let filtered = [...transactions];

    const typeFilter = filterTypeEl.value;
    if (typeFilter !== 'all') {
        filtered = filtered.filter(t => t.type === typeFilter);
    }

    const categoryFilter = filterCategoryEl.value;
    if (categoryFilter !== 'all') {
        filtered = filtered.filter(t => t.category === categoryFilter);
    }

    const monthFilter = filterMonthEl.value;
    if (monthFilter) {
        filtered = filtered.filter(t => t.date.startsWith(monthFilter));
    }

    const searchFilter = filterSearchEl.value.trim().toLowerCase();
    if (searchFilter) {
        filtered = filtered.filter(t =>
            t.description.toLowerCase().includes(searchFilter) ||
            t.category.toLowerCase().includes(searchFilter)
        );
    }

    // Sort by date descending
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    return filtered;
}

filterTypeEl.addEventListener('change', renderTransactions);
filterCategoryEl.addEventListener('change', renderTransactions);
filterMonthEl.addEventListener('change', renderTransactions);
filterSearchEl.addEventListener('input', renderTransactions);

// ===== Update Filter Categories =====
function updateFilterCategories() {
    const current = filterCategoryEl.value;
    const categories = [...new Set(transactions.map(t => t.category))];

    filterCategoryEl.innerHTML = '<option value="all">הכל</option>';
    categories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        filterCategoryEl.appendChild(opt);
    });

    if (categories.includes(current)) {
        filterCategoryEl.value = current;
    }
}

// ===== Render Summary =====
function renderSummary() {
    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

    const expenses = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

    const balance = income - expenses;

    totalIncomeEl.textContent = formatCurrency(income);
    totalExpensesEl.textContent = formatCurrency(expenses);
    balanceEl.textContent = (balance >= 0 ? '' : '-') + formatCurrency(balance);

    // Color the balance
    if (balance > 0) {
        balanceEl.style.color = 'var(--income)';
    } else if (balance < 0) {
        balanceEl.style.color = 'var(--expense)';
    } else {
        balanceEl.style.color = 'var(--primary)';
    }
}

// ===== Render Transactions =====
function renderTransactions() {
    const filtered = getFilteredTransactions();

    if (filtered.length === 0) {
        transactionsListEl.innerHTML = '';
        transactionsListEl.appendChild(noTransactionsEl);
        noTransactionsEl.style.display = '';
        return;
    }

    noTransactionsEl.style.display = 'none';
    transactionsListEl.innerHTML = '';

    filtered.forEach(t => {
        const item = document.createElement('div');
        item.className = `transaction-item ${t.type}`;
        item.innerHTML = `
            <div class="transaction-info">
                <div class="transaction-top">
                    <span class="transaction-category">${t.category}</span>
                    <span class="transaction-description">${t.description || '—'}</span>
                </div>
                <span class="transaction-date">${formatDate(t.date)}</span>
            </div>
            <span class="transaction-amount">
                ${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount)}
            </span>
            <div class="transaction-actions">
                <button class="btn-edit" onclick="editTransaction('${t.id}')">ערוך</button>
                <button class="btn-delete" onclick="deleteTransaction('${t.id}')">מחק</button>
            </div>
        `;
        transactionsListEl.appendChild(item);
    });
}

// ===== Render Pie Chart (Expenses by Category) =====
function renderExpenseChart() {
    const canvas = document.getElementById('expense-chart');
    const ctx = canvas.getContext('2d');
    const legend = document.getElementById('chart-legend');
    const noDataMsg = document.getElementById('no-chart-data');

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    legend.innerHTML = '';

    const expensesByCategory = {};
    transactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
            expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
        });

    const categories = Object.keys(expensesByCategory);
    if (categories.length === 0) {
        canvas.style.display = 'none';
        noDataMsg.style.display = '';
        return;
    }

    canvas.style.display = '';
    noDataMsg.style.display = 'none';

    const total = Object.values(expensesByCategory).reduce((a, b) => a + b, 0);
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 20;

    let startAngle = -Math.PI / 2;

    categories.forEach((cat, i) => {
        const value = expensesByCategory[cat];
        const sliceAngle = (value / total) * 2 * Math.PI;
        const color = CHART_COLORS[i % CHART_COLORS.length];

        // Draw slice
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();

        // Draw percentage text if slice is big enough
        if (sliceAngle > 0.3) {
            const midAngle = startAngle + sliceAngle / 2;
            const textX = centerX + (radius * 0.6) * Math.cos(midAngle);
            const textY = centerY + (radius * 0.6) * Math.sin(midAngle);
            const pct = ((value / total) * 100).toFixed(0) + '%';
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(pct, textX, textY);
        }

        startAngle += sliceAngle;

        // Legend
        const legendItem = document.createElement('div');
        legendItem.className = 'legend-item';
        legendItem.innerHTML = `
            <span class="legend-color" style="background:${color}"></span>
            <span>${cat} (${formatCurrency(value)})</span>
        `;
        legend.appendChild(legendItem);
    });
}

// ===== Render Monthly Bar Chart =====
function renderMonthlyChart() {
    const canvas = document.getElementById('monthly-chart');
    const ctx = canvas.getContext('2d');
    const noDataMsg = document.getElementById('no-monthly-data');

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (transactions.length === 0) {
        canvas.style.display = 'none';
        noDataMsg.style.display = '';
        return;
    }

    canvas.style.display = '';
    noDataMsg.style.display = 'none';

    // Get last 6 months
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months.push({
            key: d.toISOString().slice(0, 7),
            label: d.toLocaleDateString('he-IL', { month: 'short', year: '2-digit' }),
            income: 0,
            expense: 0
        });
    }

    transactions.forEach(t => {
        const monthKey = t.date.slice(0, 7);
        const month = months.find(m => m.key === monthKey);
        if (month) {
            if (t.type === 'income') month.income += t.amount;
            else month.expense += t.amount;
        }
    });

    const maxVal = Math.max(...months.map(m => Math.max(m.income, m.expense)), 1);
    const padding = { top: 20, right: 20, bottom: 50, left: 20 };
    const chartWidth = canvas.width - padding.left - padding.right;
    const chartHeight = canvas.height - padding.top - padding.bottom;
    const barGroupWidth = chartWidth / months.length;
    const barWidth = barGroupWidth * 0.3;
    const gap = barGroupWidth * 0.05;

    // Draw axis
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding.left, padding.top);
    ctx.lineTo(padding.left, canvas.height - padding.bottom);
    ctx.lineTo(canvas.width - padding.right, canvas.height - padding.bottom);
    ctx.stroke();

    // Draw grid lines
    for (let i = 0; i <= 4; i++) {
        const y = padding.top + (chartHeight / 4) * i;
        ctx.strokeStyle = '#f1f5f9';
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(canvas.width - padding.right, y);
        ctx.stroke();
    }

    months.forEach((m, i) => {
        const x = padding.left + i * barGroupWidth + barGroupWidth * 0.15;
        const baseY = canvas.height - padding.bottom;

        // Income bar
        const incomeH = (m.income / maxVal) * chartHeight;
        ctx.fillStyle = '#10b981';
        ctx.fillRect(x, baseY - incomeH, barWidth, incomeH);

        // Expense bar
        const expenseH = (m.expense / maxVal) * chartHeight;
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x + barWidth + gap, baseY - expenseH, barWidth, expenseH);

        // Month label
        ctx.fillStyle = '#64748b';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(m.label, x + barWidth + gap / 2, baseY + 20);
    });

    // Legend
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'right';

    ctx.fillStyle = '#10b981';
    ctx.fillRect(canvas.width - 160, 8, 12, 12);
    ctx.fillStyle = '#64748b';
    ctx.fillText('הכנסות', canvas.width - 165, 18);

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(canvas.width - 90, 8, 12, 12);
    ctx.fillStyle = '#64748b';
    ctx.fillText('הוצאות', canvas.width - 95, 18);
}

// ===== Budget Goals =====
goalForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const category = goalCategorySelect.value;
    const amount = parseFloat(goalAmountInput.value);
    if (amount > 0) {
        budgetGoals[category] = amount;
        save();
        goalAmountInput.value = '';
        renderGoals();
    }
});

function removeGoal(category) {
    delete budgetGoals[category];
    save();
    renderGoals();
}

function renderGoals() {
    goalsListEl.innerHTML = '';

    const goalCategories = Object.keys(budgetGoals);
    if (goalCategories.length === 0) return;

    const now = new Date();
    const currentMonth = now.toISOString().slice(0, 7);

    goalCategories.forEach(cat => {
        const limit = budgetGoals[cat];
        const spent = transactions
            .filter(t => t.type === 'expense' && t.category === cat && t.date.startsWith(currentMonth))
            .reduce((sum, t) => sum + t.amount, 0);

        const pct = Math.min((spent / limit) * 100, 100);
        let barClass = '';
        if (pct >= 90) barClass = 'danger';
        else if (pct >= 70) barClass = 'warning';

        const item = document.createElement('div');
        item.className = 'goal-item';
        item.innerHTML = `
            <div class="goal-header">
                <span>${cat}</span>
                <button class="goal-remove" onclick="removeGoal('${cat}')">הסר</button>
            </div>
            <div class="goal-amounts">
                ${formatCurrency(spent)} מתוך ${formatCurrency(limit)}
                (${pct.toFixed(0)}%)
            </div>
            <div class="progress-bar">
                <div class="progress-fill ${barClass}" style="width:${pct}%"></div>
            </div>
        `;
        goalsListEl.appendChild(item);
    });
}

// ===== Render All =====
function renderAll() {
    renderSummary();
    updateFilterCategories();
    renderTransactions();
    renderExpenseChart();
    renderMonthlyChart();
    renderGoals();
}

// ===== Start =====
init();
