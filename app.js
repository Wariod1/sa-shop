// app.js
document.addEventListener('DOMContentLoaded', () => {
    // Settings and Variables
    const CURRENCY = 'KES';
    
    // View Management (Routing)
    const links = document.querySelectorAll('.nav-links a');
    const views = document.querySelectorAll('.view');

    function switchView(targetId) {
        // Update Links
        links.forEach(l => l.classList.remove('active'));
        const activeLinks = document.querySelectorAll(`.nav-links a[data-target="${targetId}"]`);
        activeLinks.forEach(link => link.classList.add('active'));

        // Update Views
        views.forEach(v => v.classList.remove('active-view'));
        const activeView = document.getElementById(targetId);
        if (activeView) {
            activeView.classList.add('active-view');
        }
        
        // Trigger specific render functions if needed
        if (window.renderers && window.renderers[targetId]) {
            window.renderers[targetId]();
        }
    }

    links.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('data-target');
            switchView(targetId);
        });
    });

    // Theme Toggle
    const themeBtn1 = document.getElementById('theme-toggle');
    const themeBtn2 = document.getElementById('mobile-theme-toggle');

    function toggleTheme() {
        document.body.classList.toggle('dark-theme');
        const isDark = document.body.classList.contains('dark-theme');
        localStorage.setItem('sashop_theme', isDark ? 'dark' : 'light');
        
        const iconClasses = isDark ? 'fas fa-sun' : 'fas fa-moon';
        if (themeBtn1) themeBtn1.innerHTML = `<i class="${iconClasses}"></i>`;
        if (themeBtn2) themeBtn2.innerHTML = `<i class="${iconClasses}"></i>`;
    }

    if (themeBtn1) themeBtn1.addEventListener('click', toggleTheme);
    if (themeBtn2) themeBtn2.addEventListener('click', toggleTheme);

    // Initialize Theme
    if (localStorage.getItem('sashop_theme') === 'dark') {
        document.body.classList.add('dark-theme');
        const iconClasses = 'fas fa-sun';
        if (themeBtn1) themeBtn1.innerHTML = `<i class="${iconClasses}"></i>`;
        if (themeBtn2) themeBtn2.innerHTML = `<i class="${iconClasses}"></i>`;
    }

    // Format Currency
    window.formatMoney = (amount) => {
        return new Intl.NumberFormat('en-KE', { style: 'currency', currency: CURRENCY }).format(amount);
    };

    // Update Global Balance
    function updateGlobalBalanceUI() {
        const balance = db.getTodayBalance();
        document.getElementById('global-opening-balance').textContent = window.formatMoney(balance.openingBalance);
        document.getElementById('global-current-balance').textContent = window.formatMoney(balance.closingBalance);
    }
    
    // Listen for balance updates
    window.addEventListener('balanceUpdated', updateGlobalBalanceUI);
    updateGlobalBalanceUI();
    
    // Product Management Logic
    const productModal = document.getElementById('product-modal');
    const productForm = document.getElementById('product-form');
    let currentProducts = []; // Cache for current view

    document.getElementById('btn-add-product-modal').addEventListener('click', () => {
        document.getElementById('product-modal-title').textContent = 'Add Product';
        productForm.reset();
        document.getElementById('product-id').value = '';
        productModal.classList.add('active');
    });

    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            btn.closest('.modal').classList.remove('active');
        });
    });

    productForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const p = {
            id: document.getElementById('product-id').value || null,
            name: document.getElementById('product-name').value,
            category: document.getElementById('product-category').value,
            buyPrice: parseFloat(document.getElementById('product-buy').value),
            sellPrice: parseFloat(document.getElementById('product-sell').value),
            stock: parseInt(document.getElementById('product-stock').value, 10),
        };
        db.saveProduct(p);
        productModal.classList.remove('active');
        window.renderers.products(); // re-render list
    });

    // Expense Modal Logic
    const expenseModal = document.getElementById('expense-modal');
    const expenseForm = document.getElementById('expense-form');
    
    document.getElementById('btn-add-expense-modal').addEventListener('click', () => {
        expenseForm.reset();
        expenseModal.classList.add('active');
    });
    
    expenseForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const exp = {
            type: document.getElementById('expense-type').value,
            description: document.getElementById('expense-desc').value,
            amount: parseFloat(document.getElementById('expense-amount').value)
        };
        db.addExpense(exp);
        expenseModal.classList.remove('active');
        if (window.renderers.dashboard && document.getElementById('dashboard').classList.contains('active-view')) window.renderers.dashboard();
        if (window.renderers.expenses && document.getElementById('expenses').classList.contains('active-view')) window.renderers.expenses();
    });

    // Restock Modal Logic
    const restockModal = document.getElementById('restock-modal');
    const restockForm = document.getElementById('restock-form');

    restockForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('restock-product-id').value;
        const name = document.getElementById('restock-product-name').value;
        const qty = parseInt(document.getElementById('restock-qty').value, 10);
        const cost = parseFloat(document.getElementById('restock-cost').value);

        // Update Stock
        db.updateStock(id, qty);

        // Add Restock Expense if cost is > 0
        if (cost > 0) {
            const exp = {
                type: 'Restock',
                description: `Restock: ${name} (+${qty})`,
                amount: cost
            };
            db.addExpense(exp);
        }

        restockModal.classList.remove('active');
        
        // Refresh views
        if (window.renderers.dashboard && document.getElementById('dashboard').classList.contains('active-view')) window.renderers.dashboard();
        if (window.renderers.products && document.getElementById('products').classList.contains('active-view')) window.renderers.products();
    });

    // Manual Sale Modal Logic
    const manualSaleModal = document.getElementById('manual-sale-modal');
    const manualSaleForm = document.getElementById('manual-sale-form');

    manualSaleForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const amount = parseFloat(document.getElementById('manual-sale-amount').value);
        const method = document.getElementById('manual-sale-method').value;

        const saleData = {
            items: [{
                id: 'manual',
                name: 'Manual / Missed Sale Record',
                price: amount,
                qty: 1,
                stock: 0 
            }],
            total: amount,
            method: method
        };
        
        db.addSale(saleData);
        manualSaleModal.classList.remove('active');
        
        // Refresh views
        if (window.renderers.dashboard && document.getElementById('dashboard').classList.contains('active-view')) window.renderers.dashboard();
        
        // Optional quick success feedback
        alert('Missed sale added successfully!');
    });

    // Object to hold specific view render logic
    window.renderers = {
        dashboard: () => {
            const container = document.getElementById('dashboard-content');
            const today = db.getTodayStr();
            const balance = db.getTodayBalance();
            const sales = db.getSales(today);
            const expenses = db.getExpenses(today);
            const products = db.getProducts();
            
            let totalSales = 0;
            let cashSales = 0;
            let mpesaSales = 0;
            let debtSales = 0;
            
            sales.forEach(s => {
                totalSales += s.total;
                if(s.method === 'Cash') cashSales += s.total;
                if(s.method === 'M-Pesa') mpesaSales += s.total;
                if(s.method === 'Debt') debtSales += s.total;
            });
            
            let totalExpenses = expenses.filter(e => e.type === 'Expense').reduce((sum, e) => sum + e.amount, 0);
            let totalRestock = expenses.filter(e => e.type === 'Restock').reduce((sum, e) => sum + e.amount, 0);
            let totalOut = totalExpenses + totalRestock;
            
            const lowStockProducts = products.filter(p => p.stock <= 5);
            let lowStockHtml = `
                <div class="card">
                    <h3><i class="fas fa-exclamation-triangle text-warning"></i> Low Stock Alerts</h3>
                    <ul style="list-style: none; margin-top: 16px; display: flex; flex-direction: column; gap: 12px; max-height: 250px; overflow-y: auto; padding-right: 5px;">
                        ${lowStockProducts.length === 0 ? '<li class="text-secondary text-center" style="padding: 20px;">All stocks are healthy!</li>' : 
                          lowStockProducts.map(p => `
                            <li class="flex-between" style="border-bottom: 1px solid var(--border-color); padding-bottom: 8px;">
                                <div>
                                    <div class="font-bold">${p.name}</div>
                                    <div class="text-danger" style="font-size: 0.85rem; font-weight: 500;">Current Stock: ${p.stock}</div>
                                </div>
                                <button class="btn btn-outline btn-dash-restock" data-id="${p.id}" data-name="${p.name}" style="padding: 6px 10px; font-size: 0.8rem;">
                                    <i class="fas fa-box"></i> Restock
                                </button>
                            </li>
                        `).join('')}
                    </ul>
                </div>
            `;
            
            container.innerHTML = `
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 24px;">
                    <div class="card" style="border-left: 4px solid var(--primary-color);">
                        <p class="subtitle">Opening Balance</p>
                        <h2 class="text-xl">${window.formatMoney(balance.openingBalance)}</h2>
                    </div>
                    <div class="card" style="border-left: 4px solid var(--success-color);">
                        <p class="subtitle">Total Sales (Today)</p>
                        <h2 class="text-xl text-success">${window.formatMoney(totalSales)}</h2>
                    </div>
                    <div class="card" style="border-left: 4px solid var(--danger-color);">
                        <p class="subtitle">Total Expenses & Purchases</p>
                        <h2 class="text-xl text-danger">${window.formatMoney(totalOut)}</h2>
                    </div>
                    <div class="card" style="border-left: 4px solid var(--warning-color);">
                        <p class="subtitle">Current Balance</p>
                        <h2 class="text-xl font-mono">${window.formatMoney(balance.closingBalance)}</h2>
                    </div>
                </div>
                
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px;">
                    <div class="card">
                        <h3>Sales Breakdown</h3>
                        <ul style="list-style: none; margin-top: 16px; display: flex; flex-direction: column; gap: 12px;">
                            <li class="flex-between" style="padding: 8px 0; border-bottom: 1px solid var(--border-color);"><span><i class="fas fa-money-bill-wave text-success"></i> Cash</span> <span class="font-bold">${window.formatMoney(cashSales)}</span></li>
                            <li class="flex-between" style="padding: 8px 0; border-bottom: 1px solid var(--border-color);"><span><i class="fas fa-mobile-alt text-primary"></i> M-Pesa</span> <span class="font-bold">${window.formatMoney(mpesaSales)}</span></li>
                            <li class="flex-between text-danger" style="padding: 8px 0;"><span><i class="fas fa-hand-holding-usd"></i> Debt</span> <span class="font-bold">${window.formatMoney(debtSales)}</span></li>
                        </ul>
                    </div>
                    ${lowStockHtml}
                    <div class="card">
                        <h3>Quick Actions</h3>
                        <div style="display: grid; grid-template-columns: 1fr; gap: 12px; margin-top: 16px;">
                            <button class="btn btn-primary" onclick="document.querySelector('[data-target=\\'pos\\']').click()"><i class="fas fa-cash-register"></i> Go to POS</button>
                            <button class="btn btn-outline" id="dash-btn-manual-sale"><i class="fas fa-plus"></i> Add Missed Sale</button>
                            <button class="btn btn-outline" id="dash-btn-expense"><i class="fas fa-file-invoice-dollar"></i> Log General Expense</button>
                            <button class="btn btn-outline" onclick="document.querySelector('[data-target=\\'products\\']').click()"><i class="fas fa-box-open"></i> Manage Inventory</button>
                        </div>
                    </div>
                </div>
            `;
            
            document.getElementById('dash-btn-expense').addEventListener('click', () => {
                document.getElementById('expense-form').reset();
                document.getElementById('expense-type').value = 'Expense';
                document.getElementById('expense-modal').classList.add('active');
            });

            document.getElementById('dash-btn-manual-sale').addEventListener('click', () => {
                document.getElementById('manual-sale-form').reset();
                document.getElementById('manual-sale-modal').classList.add('active');
            });

            document.querySelectorAll('.btn-dash-restock').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const id = e.currentTarget.getAttribute('data-id');
                    const name = e.currentTarget.getAttribute('data-name');
                    document.getElementById('restock-form').reset();
                    document.getElementById('restock-product-id').value = id;
                    document.getElementById('restock-product-name').value = name;
                    document.getElementById('restock-modal').classList.add('active');
                });
            });
        },
        pos: () => {
            const container = document.getElementById('pos-content');
            const products = db.getProducts();
            let cart = [];
            
            container.innerHTML = `
                <div class="pos-container">
                    <div class="pos-products">
                        <div style="margin-bottom: 16px; display: flex; gap: 10px;">
                            <input type="text" id="pos-search" class="form-control" placeholder="Search products..." style="flex: 1;">
                            <select id="pos-category" class="form-control" style="width: 150px;">
                                <option value="">All Categories</option>
                                ${[...new Set(products.map(p => p.category))].map(c => `<option value="${c}">${c}</option>`).join('')}
                            </select>
                        </div>
                        <div class="product-grid" id="pos-grid"></div>
                    </div>
                    <div class="pos-cart">
                        <div class="cart-header">
                            <span>Current Sale</span>
                            <button class="icon-btn text-danger" id="btn-clear-cart" title="Clear Cart"><i class="fas fa-trash-alt"></i></button>
                        </div>
                        <div class="cart-items" id="cart-items-container">
                        </div>
                        <div class="cart-footer">
                            <div class="cart-total">
                                <span>Total:</span>
                                <span id="cart-total-display">KES 0.00</span>
                            </div>
                            <button class="btn btn-primary w-100 btn-lg" id="btn-checkout" disabled>Proceed to Payment</button>
                        </div>
                    </div>
                </div>
            `;

            const posGrid = document.getElementById('pos-grid');
            const cartContainer = document.getElementById('cart-items-container');
            const posSearch = document.getElementById('pos-search');
            const posCategory = document.getElementById('pos-category');

            function renderGrid() {
                const term = posSearch.value.toLowerCase();
                const cat = posCategory.value;
                const filtered = products.filter(p => {
                    return p.name.toLowerCase().includes(term) && (!cat || p.category === cat);
                });

                posGrid.innerHTML = filtered.map(p => {
                    const isEmpty = p.stock <= 0;
                    return `
                    <div class="product-card ${isEmpty ? 'empty-stock' : ''}" data-id="${p.id}" ${isEmpty ? '' : 'onclick="window.addToCart(\''+p.id+'\')"'}>
                        <h3>${p.name}</h3>
                        <div class="price">${window.formatMoney(p.sellPrice)}</div>
                        <div class="stock">Stock: ${p.stock}</div>
                    </div>
                    `;
                }).join('');
            }

            window.addToCart = (id) => {
                const p = products.find(x => x.id === id);
                if (!p || p.stock <= 0) return;
                
                const existing = cart.find(item => item.id === id);
                if (existing) {
                    if (existing.qty < p.stock) existing.qty++;
                    else alert("Not enough stock!");
                } else {
                    cart.push({ id: p.id, name: p.name, price: p.sellPrice, qty: 1, stock: p.stock });
                }
                renderCart();
            };

            window.updateCartQty = (id, change) => {
                const item = cart.find(x => x.id === id);
                if (item) {
                    const newQty = item.qty + change;
                    if (newQty <= 0) {
                        cart = cart.filter(x => x.id !== id);
                    } else if (newQty > item.stock) {
                        alert("Not enough stock!");
                    } else {
                        item.qty = newQty;
                    }
                    renderCart();
                }
            };

            function renderCart() {
                if (cart.length === 0) {
                    cartContainer.innerHTML = '<div style="text-align:center; color:var(--text-secondary); margin-top: 20px;">Cart is empty</div>';
                    document.getElementById('cart-total-display').textContent = window.formatMoney(0);
                    document.getElementById('btn-checkout').disabled = true;
                    return;
                }

                let total = 0;
                cartContainer.innerHTML = cart.map(item => {
                    const itemTotal = item.price * item.qty;
                    total += itemTotal;
                    return `
                    <div class="cart-item">
                        <div class="cart-item-info">
                            <div class="cart-item-title">${item.name}</div>
                            <div class="cart-item-price">${window.formatMoney(item.price)}</div>
                        </div>
                        <div class="cart-item-controls">
                            <button class="quantity-btn" onclick="window.updateCartQty('${item.id}', -1)"><i class="fas fa-minus" style="font-size:0.7rem;"></i></button>
                            <span class="cart-item-qty">${item.qty}</span>
                            <button class="quantity-btn" onclick="window.updateCartQty('${item.id}', 1)"><i class="fas fa-plus" style="font-size:0.7rem;"></i></button>
                            <div class="cart-item-total" style="min-width: 70px; text-align: right;">${window.formatMoney(itemTotal)}</div>
                        </div>
                    </div>
                    `;
                }).join('');

                document.getElementById('cart-total-display').textContent = window.formatMoney(total);
                document.getElementById('btn-checkout').disabled = false;
                window.currentCartTotal = total;
            }

            document.getElementById('btn-clear-cart').addEventListener('click', () => {
                if (cart.length > 0 && confirm('Clear cart?')) {
                    cart = [];
                    renderCart();
                }
            });

            document.getElementById('btn-checkout').addEventListener('click', () => {
                document.getElementById('checkout-total').textContent = window.formatMoney(window.currentCartTotal);
                document.getElementById('checkout-method').value = 'Cash'; // Default
                document.getElementById('checkout-modal').classList.add('active');
            });

            document.getElementById('checkout-form').onsubmit = (e) => {
                e.preventDefault();
                const method = document.getElementById('checkout-method').value;
                const saleData = {
                    items: cart,
                    total: window.currentCartTotal,
                    method: method
                };
                
                const savedSale = db.addSale(saleData);
                document.getElementById('checkout-modal').classList.remove('active');
                cart = [];
                window.renderers.pos();
                
                // Show success feedback
                const btn = document.getElementById('btn-checkout');
                if (btn) {
                    const origText = btn.innerHTML;
                    btn.innerHTML = '<i class="fas fa-check"></i> Sold!';
                    btn.classList.add('btn-success');
                    setTimeout(() => {
                        btn.innerHTML = origText;
                        btn.classList.remove('btn-success');
                    }, 2000);
                }

                // Show receipt preview instead of auto-printing
                window.showReceiptPreview(savedSale.id);
            };

            posSearch.addEventListener('input', renderGrid);
            posCategory.addEventListener('change', renderGrid);

            renderGrid();
            renderCart();
        },
        products: () => {
            const container = document.getElementById('products-content');
            currentProducts = db.getProducts();
            
            const categories = [...new Set(currentProducts.map(p => p.category))];
            const controlsHtml = `
                <div class="controls-bar flex-between" style="flex-wrap: wrap; gap:16px; margin-bottom:24px;">
                    <div style="display:flex; gap:10px; flex:1; min-width:250px;">
                        <input type="text" id="search-product" placeholder="Search by name..." class="form-control" style="flex:1;">
                        <select id="filter-category" class="form-control" style="width:150px;">
                            <option value="">All Categories</option>
                            ${categories.map(c => `<option value="${c}">${c}</option>`).join('')}
                        </select>
                    </div>
                </div>
            `;

            container.innerHTML = `
                ${controlsHtml}
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Name</th><th>Category</th><th>Buy</th><th>Sell</th><th>Stock</th><th>Action</th>
                            </tr>
                        </thead>
                        <tbody id="products-tbody"></tbody>
                    </table>
                </div>
            `;

            const tbody = document.getElementById('products-tbody');
            const searchInput = document.getElementById('search-product');
            const filterSelect = document.getElementById('filter-category');

            function renderTable() {
                const term = searchInput.value.toLowerCase();
                const cat = filterSelect.value;
                const filtered = currentProducts.filter(p => {
                    return p.name.toLowerCase().includes(term) && (!cat || p.category === cat);
                });

                tbody.innerHTML = filtered.map(p => {
                    const isLowStock = p.stock <= 5;
                    const stockHtml = isLowStock ? `<span class="badge badge-danger">${p.stock} (Low)</span>` : p.stock;
                    return `
                    <tr>
                        <td class="font-bold">${p.name}</td>
                        <td>${p.category}</td>
                        <td>${window.formatMoney(p.buyPrice)}</td>
                        <td>${window.formatMoney(p.sellPrice)}</td>
                        <td>${stockHtml}</td>
                        <td style="white-space:nowrap;">
                            <button class="btn btn-outline btn-edit-prod" data-id="${p.id}" style="padding: 6px 10px;" title="Edit"><i class="fas fa-edit"></i></button>
                            <button class="btn btn-danger btn-del-prod" data-id="${p.id}" style="padding: 6px 10px;" title="Delete"><i class="fas fa-trash"></i></button>
                        </td>
                    </tr>
                    `;
                }).join('') || '<tr><td colspan="6" style="text-align:center; padding: 24px;">No products found. Add some!</td></tr>';

                // Edit/Delete Events
                document.querySelectorAll('.btn-edit-prod').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const id = e.currentTarget.getAttribute('data-id');
                        const p = currentProducts.find(x => x.id === id);
                        if(p) {
                            document.getElementById('product-modal-title').textContent = 'Edit Product';
                            document.getElementById('product-id').value = p.id;
                            document.getElementById('product-name').value = p.name;
                            document.getElementById('product-category').value = p.category;
                            document.getElementById('product-buy').value = p.buyPrice;
                            document.getElementById('product-sell').value = p.sellPrice;
                            document.getElementById('product-stock').value = p.stock;
                            productModal.classList.add('active');
                        }
                    });
                });

                document.querySelectorAll('.btn-del-prod').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        if(confirm('Are you sure you want to delete this product?')) {
                            const id = e.currentTarget.getAttribute('data-id');
                            db.deleteProduct(id);
                            currentProducts = db.getProducts();
                            renderTable();
                        }
                    });
                });
            }

            renderTable();

            searchInput.addEventListener('input', renderTable);
            filterSelect.addEventListener('change', renderTable);
        },
        expenses: () => {
            const container = document.getElementById('expenses-content');
            const targetDate = db.getTodayStr(); // Defaults to today
            const expenses = db.getExpenses(targetDate);
            
            let html = `
                <div class="card" style="margin-bottom: 24px;">
                    <h3>${targetDate} - Registered Outflows</h3>
                    <div class="table-responsive" style="margin-top: 16px;">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>Time</th><th>Type</th><th>Description</th><th style="text-align: right;">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
            `;
            
            if (expenses.length === 0) {
                html += '<tr><td colspan="4" style="text-align:center; padding: 24px;">No expenses recorded today</td></tr>';
            } else {
                html += expenses.sort((a,b) => b.timestamp - a.timestamp).map(e => `
                    <tr>
                        <td>${new Date(e.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                        <td><span class="badge ${e.type === 'Expense' ? 'badge-danger' : 'badge-warning'}">${e.type}</span></td>
                        <td>${e.description}</td>
                        <td class="font-bold text-danger" style="text-align: right;">${window.formatMoney(e.amount)}</td>
                    </tr>
                `).join('');
            }
            
            html += `</tbody></table></div></div>`;
            container.innerHTML = html;
        },
        reports: () => {
            const container = document.getElementById('reports-content');
            
            let targetDate = container.getAttribute('data-date') || db.getTodayStr();
            
            const renderReportForDate = (date) => {
                const sales = db.getSales(date);
                const expenses = db.getExpenses(date);
                const allSales = db.get('sales', []);
                const allExpenses = db.get('expenses', []);
                const datesSet = new Set([db.getTodayStr(), ...allSales.map(s=>s.date), ...allExpenses.map(e=>e.date)]);
                const sortedDates = [...datesSet].sort((a,b)=>b.localeCompare(a));
                
                let cashSales = 0, mpesaSales = 0, debtSales = 0;
                sales.forEach(s => {
                    if(s.method === 'Cash') cashSales += s.total;
                    if(s.method === 'M-Pesa') mpesaSales += s.total;
                    if(s.method === 'Debt') debtSales += s.total;
                });
                const totalSales = cashSales + mpesaSales + debtSales;
                
                const expTotal = expenses.filter(e => e.type === 'Expense').reduce((s, e) => s + e.amount, 0);
                const purTotal = expenses.filter(e => e.type === 'Restock').reduce((s, e) => s + e.amount, 0);
                const totalOut = expTotal + purTotal;
                
                const printBtnId = 'btn-print-report-' + Date.now();
                
                container.innerHTML = `
                    <div style="margin-bottom: 20px; display: flex; gap: 10px; align-items: center;">
                        <label class="font-bold">Select Date:</label>
                        <select id="report-date-select" class="form-control" style="width: auto; flex-shrink: 0;">
                            ${sortedDates.map(d => `<option value="${d}" ${d===date?'selected':''}>${d === db.getTodayStr() ? 'Today ('+d+')' : d}</option>`).join('')}
                        </select>
                        <button class="btn btn-outline" id="${printBtnId}">
                            <i class="fas fa-print"></i> Print Report
                        </button>
                    </div>
                    
                    <div id="printable-report-area">
                        <div class="card" style="margin-bottom: 20px;">
                            <h2 style="margin-bottom: 16px; text-align: center;">Daily Report: ${date}</h2>
                            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px;">
                                <div>
                                    <h3 style="border-bottom: 1px solid var(--border-color); padding-bottom: 8px; margin-bottom: 12px;">Income Generated</h3>
                                    <ul style="list-style: none;">
                                        <li class="flex-between" style="padding: 6px 0;"><span>Cash Sales</span> <span>${window.formatMoney(cashSales)}</span></li>
                                        <li class="flex-between" style="padding: 6px 0;"><span>M-Pesa Sales</span> <span>${window.formatMoney(mpesaSales)}</span></li>
                                        <li class="flex-between" style="padding: 6px 0;"><span>Debt (Unpaid)</span> <span class="text-danger">${window.formatMoney(debtSales)}</span></li>
                                        <li class="flex-between font-bold" style="padding: 10px 0; border-top: 1px dashed var(--border-color); margin-top: 4px;"><span>Total Sales</span> <span class="text-success">${window.formatMoney(totalSales)}</span></li>
                                    </ul>
                                </div>
                                <div>
                                    <h3 style="border-bottom: 1px solid var(--border-color); padding-bottom: 8px; margin-bottom: 12px;">Money Out (Outflow)</h3>
                                    <ul style="list-style: none;">
                                        <li class="flex-between" style="padding: 6px 0;"><span>Expenses</span> <span>${window.formatMoney(expTotal)}</span></li>
                                        <li class="flex-between" style="padding: 6px 0;"><span>Purchases/Restock</span> <span>${window.formatMoney(purTotal)}</span></li>
                                        <li class="flex-between font-bold" style="padding: 10px 0; border-top: 1px dashed var(--border-color); margin-top: 4px;"><span>Total Outflow</span> <span class="text-danger">${window.formatMoney(totalOut)}</span></li>
                                    </ul>
                                </div>
                            </div>
                            <div style="margin-top: 24px; padding-top: 16px; border-top: 2px solid var(--border-color); text-align: right;">
                                <h3>Net Cash Flow (Cash & M-Pesa - Outflow): 
                                    <span class="${(cashSales + mpesaSales - totalOut) >= 0 ? 'text-success' : 'text-danger'}">
                                        ${window.formatMoney(cashSales + mpesaSales - totalOut)}
                                    </span>
                                </h3>
                            </div>
                        </div>

                        <div class="card">
                            <h3>Sales Transactions</h3>
                            <div class="table-responsive" style="margin-top: 16px;">
                                <table class="data-table" aria-label="Sales transactions">
                                    <thead><tr><th>Time</th><th>Method</th><th>Items</th><th style="text-align:right;">Total</th><th>Action</th></tr></thead>
                                    <tbody>
                                        ${sales.length === 0 ? '<tr><td colspan="5" style="text-align:center; padding: 24px;">No sales recorded for this date</td></tr>' : ''}
                                        ${sales.sort((a,b)=>b.timestamp-a.timestamp).map(s => `
                                            <tr>
                                                <td>${new Date(s.timestamp).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</td>
                                                <td><span class="badge ${s.method==='Debt'?'badge-danger': (s.method==='M-Pesa' ? 'badge-warning' : 'badge-success')}">${s.method}</span></td>
                                                <td>${s.items.length} items</td>
                                                <td class="font-bold" style="text-align:right;">${window.formatMoney(s.total)}</td>
                                                <td><button class="btn btn-outline" style="padding: 6px 10px; font-size: 0.8rem;" onclick="window.printReceipt('${s.id}')"><i class="fas fa-receipt"></i> Print</button></td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                `;
                
                document.getElementById('report-date-select').addEventListener('change', (e) => {
                    container.setAttribute('data-date', e.target.value);
                    renderReportForDate(e.target.value);
                });

                document.getElementById(printBtnId).addEventListener('click', () => {
                    const printContent = document.getElementById('printable-report-area').innerHTML;
                    const rc = document.getElementById('receipt-container');
                    rc.innerHTML = printContent;
                    window.print();
                    // Clear out after print (Timeout allows print dialog to catch it first)
                    setTimeout(() => { rc.innerHTML = ''; }, 1000);
                });
            };
            
            renderReportForDate(targetDate);
        }
    };

    window.generateReceiptHtml = (saleId) => {
        const sales = db.get('sales', []);
        const sale = sales.find(s => s.id === saleId);
        if (!sale) return null;

        return `
            <div style="font-family: monospace; width: 100%; max-width: 300px; margin: 0 auto; padding: 20px; font-size: 14px; background: white; color: black; line-height: 1.5;">
                <h2 style="text-align: center; margin-bottom: 5px; font-size: 1.3rem;">SA Shop</h2>
                <p style="text-align: center; margin-top: 0; margin-bottom: 20px; border-bottom: 1px dashed black; padding-bottom: 10px;">Sales Receipt</p>
                <div style="margin-bottom: 15px;">
                    <p style="margin: 0;">Date: ${new Date(sale.timestamp).toLocaleString()}</p>
                    <p style="margin: 0;">Receipt No: <br>${sale.id}</p>
                    <p style="margin: 0;">Method: <strong>${sale.method}</strong></p>
                </div>
                
                <table style="width: 100%; border-collapse: collapse; margin-bottom: 15px;">
                    <thead>
                        <tr style="border-bottom: 1px dashed #000;">
                            <th style="text-align: left; padding: 4px 0;">Item</th>
                            <th style="text-align: center;">Qty</th>
                            <th style="text-align: right;">Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${sale.items.map(item => `
                            <tr>
                                <td style="padding: 4px 0; word-break: break-all;">${item.name}</td>
                                <td style="text-align: center; vertical-align: top; padding: 4px;">${item.qty}</td>
                                <td style="text-align: right; vertical-align: top; padding: 4px 0;">${window.formatMoney(item.price * item.qty)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                <div style="border-top: 1px solid #000; padding-top: 10px; text-align: right; font-weight: bold; font-size: 1.1rem;">
                    TOTAL: ${window.formatMoney(sale.total)}
                </div>
                <div style="text-align: center; margin-top: 30px; font-size: 0.85rem; border-top: 1px dashed black; padding-top: 10px;">
                    Thank you for your business!<br>
                    Welcome Again
                </div>
            </div>
        `;
    };

    window.showReceiptPreview = (saleId) => {
        const html = window.generateReceiptHtml(saleId);
        if (!html) return;
        document.getElementById('receipt-preview-content').innerHTML = html;
        document.getElementById('view-receipt-modal').classList.add('active');
        document.getElementById('btn-print-preview').onclick = () => window.printReceipt(saleId);
        document.getElementById('btn-close-receipt').onclick = () => document.getElementById('view-receipt-modal').classList.remove('active');
    };

    window.printReceipt = (saleId) => {
        const html = window.generateReceiptHtml(saleId);
        if (!html) return;
        
        const rc = document.getElementById('receipt-container');
        rc.innerHTML = html;
        window.print();
        setTimeout(() => { rc.innerHTML = ''; }, 1000);
    };
    
    // Initial Render
    switchView('dashboard');
});
