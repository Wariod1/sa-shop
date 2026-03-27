// db.js
const DB_PREFIX = 'sashop_';

const db = {
    // Utility to get Date String YYYY-MM-DD
    getTodayStr() {
        return new Date().toISOString().split('T')[0];
    },

    get(key, defaultValue = null) {
        const raw = localStorage.getItem(DB_PREFIX + key);
        return raw ? JSON.parse(raw) : defaultValue;
    },

    set(key, value) {
        localStorage.setItem(DB_PREFIX + key, JSON.stringify(value));
    },

    // Initialize DB with defaults if missing
    init() {
        if (!this.get('products')) this.set('products', []);
        if (!this.get('sales')) this.set('sales', []);
        if (!this.get('expenses')) this.set('expenses', []);
        if (!this.get('balances')) this.set('balances', {});

        this.checkBalanceCarryForward();
    },

    checkBalanceCarryForward() {
        const balances = this.get('balances');
        const today = this.getTodayStr();
        
        // If today's balance doesn't exist, we carry forward from the closest previous date
        if (!balances[today]) {
            const dates = Object.keys(balances).sort();
            let lastClosing = 0;
            if (dates.length > 0) {
                const lastDate = dates[dates.length - 1];
                lastClosing = balances[lastDate].closingBalance;
            }
            
            balances[today] = {
                openingBalance: lastClosing,
                closingBalance: lastClosing
            };
            this.set('balances', balances);
        }
    },
    
    getTodayBalance() {
        const balances = this.get('balances');
        const today = this.getTodayStr();
        return balances[today] || { openingBalance: 0, closingBalance: 0 };
    },

    updateClosingBalance(amountChange) {
        const balances = this.get('balances');
        const today = this.getTodayStr();
        balances[today].closingBalance += amountChange;
        this.set('balances', balances);
        
        // Dispatch event for UI updates
        window.dispatchEvent(new Event('balanceUpdated'));
    },

    // Products
    getProducts() {
        return this.get('products', []);
    },
    saveProduct(product) {
        const products = this.getProducts();
        if (product.id) {
            const index = products.findIndex(p => p.id === product.id);
            if (index !== -1) products[index] = product;
            else products.push(product);
        } else {
            product.id = 'prod_' + Date.now();
            products.push(product);
        }
        this.set('products', products);
        window.dispatchEvent(new Event('productsUpdated'));
        return product;
    },
    deleteProduct(id) {
        const products = this.getProducts().filter(p => p.id !== id);
        this.set('products', products);
        window.dispatchEvent(new Event('productsUpdated'));
    },
    updateStock(id, qtyChange) {
        const products = this.getProducts();
        const p = products.find(p => p.id === id);
        if (p) {
            p.stock += qtyChange;
            this.set('products', products);
            window.dispatchEvent(new Event('productsUpdated'));
        }
    },

    // Sales
    addSale(saleData) {
        const sales = this.get('sales', []);
        saleData.id = 'sl_' + Date.now();
        saleData.date = this.getTodayStr();
        saleData.timestamp = new Date().getTime();
        sales.push(saleData);
        this.set('sales', sales);

        if (saleData.method === 'Cash' || saleData.method === 'M-Pesa') {
            this.updateClosingBalance(saleData.total);
        }
        
        // Deduct stock
        saleData.items.forEach(item => {
            this.updateStock(item.id, -item.qty);
        });
        
        window.dispatchEvent(new Event('salesUpdated'));
        return saleData;
    },
    getSales(date = null) {
        const sales = this.get('sales', []);
        if (date) {
            return sales.filter(s => s.date === date);
        }
        return sales;
    },

    // Expenses / Purchases
    addExpense(expenseData) {
        const expenses = this.get('expenses', []);
        expenseData.id = 'exp_' + Date.now();
        expenseData.date = this.getTodayStr();
        expenseData.timestamp = new Date().getTime();
        expenses.push(expenseData);
        this.set('expenses', expenses);

        // Deduct from balance
        this.updateClosingBalance(-expenseData.amount);
        
        window.dispatchEvent(new Event('expensesUpdated'));
        return expenseData;
    },
    getExpenses(date = null) {
        const expenses = this.get('expenses', []);
        if (date) {
            return expenses.filter(e => e.date === date);
        }
        return expenses;
    }
};

db.init();
