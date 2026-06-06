// Application state
const state = {
    currentUser: null,
    transactions: JSON.parse(localStorage.getItem('gold_loan_transactions')) || [],
    packetCounters: JSON.parse(localStorage.getItem('gold_loan_packet_counters')) || {}
};

// Simple Password Mapping for demo ease
const BRANCH_PASSWORDS = {
    "Head Office": "admin123",
    "Branch 01 - Ahmedabad": "branch123",
    "Branch 02 - Surat": "branch123",
    "Branch 03 - Vadodara": "branch123",
    "Branch 04 - Rajkot": "branch123",
    "Branch 05 - Bhavnagar": "branch123",
    "Branch 06 - Jamnagar": "branch123",
    "Branch 07 - Junagadh": "branch123",
    "Branch 08 - Gandhinagar": "branch123",
    "Branch 09 - Nadiad": "branch123",
    "Branch 10 - Anand": "branch123",
    "Branch 11 - Morbi": "branch123",
    "Branch 12 - Mehsana": "branch123",
    "Branch 13 - Surendranagar": "branch123",
    "Branch 14 - Bharuch": "branch123",
    "Branch 15 - Navsari": "branch123",
    "Branch 16 - Valsad": "branch123",
    "Branch 17 - Vapi": "branch123"
};

// Elements
const loginContainer = document.getElementById('login-container');
const appContainer = document.getElementById('app-container');
const loginForm = document.getElementById('login-form');
const loginUsername = document.getElementById('login-username');
const loginPassword = document.getElementById('login-password');
const loginError = document.getElementById('login-error');
const currentUserBadge = document.getElementById('current-user-badge');
const logoutBtn = document.getElementById('logout-btn');

const branchView = document.getElementById('branch-view');
const adminView = document.getElementById('admin-view');

const loanForm = document.getElementById('loan-form');
const yesterdayPacketNoInput = document.getElementById('yesterday-packet-no');
const voucherNoInput = document.getElementById('voucher-no');
const packetNoInput = document.getElementById('packet-no');
const accountNoInput = document.getElementById('account-no');
const loanTypeSelect = document.getElementById('loan-type');
const customerNameInput = document.getElementById('customer-name');
const customerStatusSelect = document.getElementById('customer-status');
const loanAmountInput = document.getElementById('loan-amount');

// Preview elements
const previewLoanVal = document.getElementById('preview-loan-val');
const previewDocVal = document.getElementById('preview-doc-val');
const previewValVal = document.getElementById('preview-val-val');
const previewShareVal = document.getElementById('preview-share-val');
const previewFeesVal = document.getElementById('preview-fees-val');
const previewTotalVal = document.getElementById('preview-total-val');

// Log elements
const transactionsBody = document.getElementById('transactions-body');
const currentDateStr = document.getElementById('current-date-str');

// Admin elements
const adminTotalLoan = document.getElementById('admin-total-loan');
const adminTotalDoc = document.getElementById('admin-total-doc');
const adminTotalVal = document.getElementById('admin-total-val');
const adminTotalShare = document.getElementById('admin-total-share');
const adminBranchSummaryBody = document.getElementById('admin-branch-summary-body');
const resetAllBtn = document.getElementById('reset-all-btn');

// Voucher modal elements
const voucherModal = document.getElementById('voucher-modal');
const printableVoucherArea = document.getElementById('printable-voucher-area');
const printVoucherBtn = document.getElementById('print-voucher-btn');

// Init application
document.addEventListener('DOMContentLoaded', () => {
    // Current date representation
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    currentDateStr.textContent = new Date().toLocaleDateString('en-US', options);

    // Setup input listeners for real-time preview
    loanAmountInput.addEventListener('input', updateCalculatorPreview);
    customerStatusSelect.addEventListener('change', updateCalculatorPreview);
    yesterdayPacketNoInput.addEventListener('input', handleYesterdayPacketNoChange);

    // Form submits
    loginForm.addEventListener('submit', handleLogin);
    loanForm.addEventListener('submit', handleSaveTransaction);
    logoutBtn.addEventListener('click', handleLogout);
    
    if (resetAllBtn) {
        resetAllBtn.addEventListener('click', handleResetAll);
    }

    printVoucherBtn.addEventListener('click', () => {
        window.print();
    });

    // Check session
    const savedUser = sessionStorage.getItem('gold_loan_session_user');
    if (savedUser) {
        loginUser(savedUser);
    }
});

// Authentication handlers
function handleLogin(e) {
    e.preventDefault();
    const user = loginUsername.value;
    const pass = loginPassword.value;

    if (BRANCH_PASSWORDS[user] && BRANCH_PASSWORDS[user] === pass) {
        loginError.style.display = 'none';
        sessionStorage.setItem('gold_loan_session_user', user);
        loginUser(user);
        loginPassword.value = '';
    } else {
        loginError.style.display = 'block';
    }
}

function loginUser(user) {
    state.currentUser = user;
    currentUserBadge.textContent = user;
    loginContainer.style.display = 'none';
    appContainer.style.display = 'flex';

    if (user === "Head Office") {
        branchView.style.display = 'none';
        adminView.style.display = 'block';
        renderAdminDashboard();
    } else {
        branchView.style.display = 'grid';
        adminView.style.display = 'none';
        // Set next packet number
        initNextPacketNo();
        renderBranchTable();
        updateCalculatorPreview();
    }
}

function handleLogout() {
    sessionStorage.removeItem('gold_loan_session_user');
    state.currentUser = null;
    appContainer.style.display = 'none';
    loginContainer.style.display = 'flex';
}

function handleResetAll() {
    if (confirm("Are you sure you want to delete all transactions and packet counters? This cannot be undone!")) {
        localStorage.removeItem('gold_loan_transactions');
        localStorage.removeItem('gold_loan_packet_counters');
        state.transactions = [];
        state.packetCounters = {};
        renderAdminDashboard();
    }
}

// Calculator logic
function calculateCharges(loanAmount, customerStatus) {
    const amt = parseFloat(loanAmount) || 0;
    
    // Doc charge logic
    let docCharge = 0;
    if (amt > 0) {
        if (amt <= 25000) {
            docCharge = 50;
        } else if (amt <= 50000) {
            docCharge = 100;
        } else {
            docCharge = 150;
        }
    }

    // Valuation charge
    const valuationCharge = amt > 0 ? 100 : 0;

    // Share fee: 50 for New customer, 0 for Old
    const shareFee = (customerStatus === 'New' && amt > 0) ? 50 : 0;

    const totalFees = docCharge + valuationCharge + shareFee;
    const totalLoanSettlement = amt + totalFees;

    return {
        loanAmount: amt,
        docCharge,
        valuationCharge,
        shareFee,
        totalFees,
        totalLoanSettlement
    };
}

function updateCalculatorPreview() {
    const loanAmt = parseFloat(loanAmountInput.value) || 0;
    const custStatus = customerStatusSelect.value;
    const charges = calculateCharges(loanAmt, custStatus);

    previewLoanVal.textContent = `₹${charges.loanAmount.toLocaleString('en-IN')}`;
    previewDocVal.textContent = `₹${charges.docCharge}`;
    previewValVal.textContent = `₹${charges.valuationCharge}`;
    previewShareVal.textContent = `₹${charges.shareFee}`;
    previewFeesVal.textContent = `₹${charges.totalFees.toLocaleString('en-IN')}`;
    previewTotalVal.textContent = `₹${charges.totalLoanSettlement.toLocaleString('en-IN')}`;
}

function handleYesterdayPacketNoChange() {
    const branch = state.currentUser;
    if (!branch) return;
    const yesterdayVal = parseInt(yesterdayPacketNoInput.value) || 0;
    
    // Save yesterday's last packet no for this branch
    state.packetCounters[branch] = yesterdayVal;
    localStorage.setItem('gold_loan_packet_counters', JSON.stringify(state.packetCounters));
    
    // Update next packet number: Yesterday's Last + Today's entries count + 1
    const today = new Date().toISOString().split('T')[0];
    const todayTxns = state.transactions.filter(t => t.branch === branch && t.date === today);
    packetNoInput.value = yesterdayVal + todayTxns.length + 1;
}

function initNextPacketNo() {
    const branch = state.currentUser;
    if (state.packetCounters[branch] === undefined) {
        state.packetCounters[branch] = 0; // Default yesterday's last packet was 0
    }
    
    const yesterdayVal = state.packetCounters[branch];
    yesterdayPacketNoInput.value = yesterdayVal;

    const today = new Date().toISOString().split('T')[0];
    const todayTxns = state.transactions.filter(t => t.branch === branch && t.date === today);
    
    // Packet No = Yesterday's Last + Today's entries count + 1
    packetNoInput.value = yesterdayVal + todayTxns.length + 1;

    // Set today's voucher number (resets to 1 daily)
    voucherNoInput.value = todayTxns.length + 1;
}

// Save transaction
function handleSaveTransaction(e) {
    e.preventDefault();
    const branch = state.currentUser;
    const packetNo = parseInt(packetNoInput.value);
    const voucherNo = parseInt(voucherNoInput.value) || 1;
    const accountNo = accountNoInput.value;
    const loanType = loanTypeSelect.value;
    const customerName = customerNameInput.value;
    const customerStatus = customerStatusSelect.value;
    const loanAmount = parseFloat(loanAmountInput.value);

    const charges = calculateCharges(loanAmount, customerStatus);

    const transaction = {
        id: 'TXN_' + Date.now(),
        branch,
        packetNo,
        voucherNo,
        accountNo,
        loanType,
        customerName,
        customerStatus,
        date: new Date().toISOString().split('T')[0],
        ...charges
    };

    // Save to list
    state.transactions.push(transaction);
    localStorage.setItem('gold_loan_transactions', JSON.stringify(state.transactions));

    // Reset form values
    customerNameInput.value = '';
    loanAmountInput.value = '';
    accountNoInput.value = '';
    initNextPacketNo();
    renderBranchTable();
    updateCalculatorPreview();

    // Show Invoice / Voucher modal
    showVoucher(transaction);
}

// Render data lists
function renderBranchTable() {
    const branch = state.currentUser;
    const today = new Date().toISOString().split('T')[0];
    
    // Filter transactions for this branch and today
    const branchTxns = state.transactions.filter(t => t.branch === branch && t.date === today);
    
    transactionsBody.innerHTML = '';

    let sumLoan = 0;
    let sumDoc = 0;
    let sumVal = 0;
    let sumShare = 0;
    let sumTotal = 0;

    branchTxns.forEach(t => {
        sumLoan += t.loanAmount;
        sumDoc += t.docCharge;
        sumVal += t.valuationCharge;
        sumShare += t.shareFee;
        sumTotal += t.totalLoanSettlement;

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${t.voucherNo || '-'}</td>
            <td>#${t.packetNo}</td>
            <td>${t.accountNo || '-'}</td>
            <td><span class="badge-type badge-${t.loanType}">${t.loanType}</span></td>
            <td>${t.customerName}</td>
            <td>${t.customerStatus}</td>
            <td>₹${t.loanAmount.toLocaleString('en-IN')}</td>
            <td>₹${t.docCharge}</td>
            <td>₹${t.valuationCharge}</td>
            <td>₹${t.shareFee}</td>
            <td><strong>₹${t.totalLoanSettlement.toLocaleString('en-IN')}</strong></td>
            <td>
                <button class="btn btn-secondary btn-sm" onclick='reprintTxn(${JSON.stringify(t)})' style="padding: 4px 8px;">
                    <i class="fa-solid fa-print"></i>
                </button>
            </td>
        `;
        transactionsBody.appendChild(tr);
    });

    // Add total row if entries exist
    if (branchTxns.length > 0) {
        const totalTr = document.createElement('tr');
        totalTr.className = 'total-row';
        totalTr.innerHTML = `
            <td colspan="6">Total Summary (Today)</td>
            <td>₹${sumLoan.toLocaleString('en-IN')}</td>
            <td>₹${sumDoc.toLocaleString('en-IN')}</td>
            <td>₹${sumVal.toLocaleString('en-IN')}</td>
            <td>₹${sumShare.toLocaleString('en-IN')}</td>
            <td>₹${sumTotal.toLocaleString('en-IN')}</td>
            <td></td>
        `;
        transactionsBody.appendChild(totalTr);
    } else {
        transactionsBody.innerHTML = `<tr><td colspan="10" style="text-align: center; color: var(--text-muted);">No entries recorded today.</td></tr>`;
    }
}

// Generate printable receipt inside the modal
function showVoucher(t) {
    const formattedDate = new Date(t.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    
    printableVoucherArea.innerHTML = `
        <div class="voucher">
            <div class="voucher-header" style="display: flex; align-items: center; justify-content: center; gap: 15px; border-bottom: 2px solid var(--primary-color); padding-bottom: 15px; margin-bottom: 20px;">
                <img src="logo.png" alt="Bank Logo" style="height: 60px;">
                <div style="text-align: left;">
                    <div class="voucher-bank-name" style="font-size: 18px; font-weight: 700; color: var(--primary-color);">THE JUNAGADH COMMERCIAL CO-OPERATIVE BANK LTD.</div>
                    <div class="voucher-title" style="font-size: 12px; font-weight: 600; text-transform: uppercase; color: var(--text-muted); margin-top: 2px; letter-spacing: 1px;">Gold Loan Transaction Receipt</div>
                </div>
            </div>
            <div class="voucher-meta" style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 20px; font-size: 13px;">
                <div><span>Voucher No:</span> #<strong>${t.voucherNo || '-'}</strong></div>
                <div><span>Packet No:</span> #<strong>${t.packetNo}</strong></div>
                <div><span>Account No:</span> <strong>${t.accountNo || '-'}</strong></div>
                <div><span>Date:</span> ${formattedDate}</div>
                <div><span>Branch Name:</span> ${t.branch}</div>
                <div><span>System Ref ID:</span> <span style="font-family: monospace; font-size: 11px;">${t.id}</span></div>
            </div>
            <table class="voucher-details-table">
                <thead>
                    <tr>
                        <th style="text-align: left;">Particulars</th>
                        <th style="text-align: right;">Amount (₹)</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Customer Name: <strong>${t.customerName}</strong> (${t.customerStatus} Customer)</td>
                        <td style="text-align: right;">-</td>
                    </tr>
                    <tr>
                        <td>Gold Loan Principal (Type: ${t.loanType})</td>
                        <td style="text-align: right;">₹${t.loanAmount.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                    </tr>
                    <tr>
                        <td>Document Charges</td>
                        <td style="text-align: right;">₹${t.docCharge.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                    </tr>
                    <tr>
                        <td>Valuation Charges</td>
                        <td style="text-align: right;">₹${t.valuationCharge.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                    </tr>
                    <tr>
                        <td>Share Fee (1 Share @ ₹50)</td>
                        <td style="text-align: right;">₹${t.shareFee.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                    </tr>
                    <tr class="voucher-total">
                        <td>Grand Total (Net settled with charges)</td>
                        <td style="text-align: right;">₹${t.totalLoanSettlement.toLocaleString('en-IN', {minimumFractionDigits: 2})}</td>
                    </tr>
                </tbody>
            </table>
            
            <div style="font-size: 11px; margin-top: 10px; color: #475569; border-top: 1px dashed #cbd5e1; padding-top: 10px;">
                Note: This is a system-generated invoice for gold loan processing fees and principal disbursement.
            </div>

            <div class="voucher-signatures">
                <div>Authorized Officer Signature</div>
                <div>Customer Signature</div>
            </div>
        </div>
    `;
    voucherModal.style.display = 'flex';
}

window.reprintTxn = function(t) {
    showVoucher(t);
};

window.closeVoucherModal = function() {
    voucherModal.style.display = 'none';
};

// Admin view functions
function renderAdminDashboard() {
    const today = new Date().toISOString().split('T')[0];
    
    let totalLoan = 0;
    let totalDoc = 0;
    let totalVal = 0;
    let totalShare = 0;

    // Aggregate values
    state.transactions.forEach(t => {
        totalLoan += t.loanAmount;
        totalDoc += t.docCharge;
        totalVal += t.valuationCharge;
        totalShare += t.shareFee;
    });

    adminTotalLoan.textContent = `₹${totalLoan.toLocaleString('en-IN')}`;
    adminTotalDoc.textContent = `₹${totalDoc.toLocaleString('en-IN')}`;
    adminTotalVal.textContent = `₹${totalVal.toLocaleString('en-IN')}`;
    adminTotalShare.textContent = `₹${totalShare.toLocaleString('en-IN')}`;

    // Get list of all branches keys except HO
    const branches = Object.keys(BRANCH_PASSWORDS).filter(b => b !== "Head Office");
    
    adminBranchSummaryBody.innerHTML = '';

    branches.forEach(branch => {
        const branchTxns = state.transactions.filter(t => t.branch === branch);
        
        let bLoan = 0;
        let bDoc = 0;
        let bVal = 0;
        let bShare = 0;
        let bTotal = 0;

        branchTxns.forEach(t => {
            bLoan += t.loanAmount;
            bDoc += t.docCharge;
            bVal += t.valuationCharge;
            bShare += t.shareFee;
            bTotal += t.totalLoanSettlement;
        });

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${branch}</strong></td>
            <td>${branchTxns.length}</td>
            <td>₹${bLoan.toLocaleString('en-IN')}</td>
            <td>₹${bDoc.toLocaleString('en-IN')}</td>
            <td>₹${bVal.toLocaleString('en-IN')}</td>
            <td>₹${bShare.toLocaleString('en-IN')}</td>
            <td><strong>₹${bTotal.toLocaleString('en-IN')}</strong></td>
        `;
        adminBranchSummaryBody.appendChild(tr);
    });
}
