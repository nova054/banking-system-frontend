import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8081';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('token');
      if (token) config.headers.Authorization = `Bearer ${token}`;
      return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }
);

export interface User {
  id?: number;
  fullName: string;
  email: string;
  role?: string;
  enabled?: boolean;
  createdAt?: string;
}
export interface AuthResponse { token: string; email: string; fullName: string; createdAt: string; }
export interface Account { id?: number; accountNumber: string; type: string; balance: number; status?: string; createdAt: string; userId?: number; email?: string; transactionCount?: number; }
export interface Transaction { id: number; accountId: number; accountNumber?: string; referenceNumber: string; type: 'DEPOSIT' | 'WITHDRAW' | 'TRANSFER_DEBIT' | 'TRANSFER_CREDIT'; amount: number; status: string; beforeBalance: number; afterBalance: number; description?: string; transferId?: string; createdAt: string; }
export interface TransferResponse { fromAccountNumber: string; toAccountNumber: string; debitReferenceNumber: string; creditReferenceNumber: string; amount: number; remainingAmount: number; beforeAmount: number; status: string; description?: string; createdAt: string; }
export interface AuditLogResponse { id: number; userEmail: string; action: string; entityType: string; entityId: number; role: string; description: string; status: string; ipAddress: string; userAgent: string; createdAt: string; }
export interface AuditFilterRequest { userEmail?: string; action?: string; entityType?: string; fromDate?: string; toDate?: string; }
export interface PaginatedResponse<T> { content: T[]; totalElements: number; totalPages: number; size: number; number: number; first: boolean; last: boolean; }
export interface SystemOverviewResponse { totalUsers: number; activeUsers: number; totalAccounts: number; activeAccounts: number; todayTransactionCount: number; todayTransactionAmount: number; }

export const authService = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const r = await api.post('/api/auth/login', { email, password }); return r.data;
  },
  async register(fullName: string, email: string, password: string, confirmPassword: string): Promise<AuthResponse> {
    const r = await api.post('/api/auth/register', { fullName, email, password, confirmPassword }); return r.data;
  },
  logout() { localStorage.removeItem('token'); localStorage.removeItem('user'); },
};

export const accountService = {
  async getMyAccounts(): Promise<Account[]> { const r = await api.get('/api/account/user'); return r.data; },
  async createAccount(type: string): Promise<Account> { const r = await api.post('/api/account', { type }); return r.data; },
  async getAccountByNumber(accountNumber: string): Promise<Account> { const r = await api.get(`/api/account/number/${accountNumber}`); return r.data; },
};

export const transactionService = {
  async deposit(accountNumber: string, amount: number, description?: string): Promise<Transaction> {
    const r = await api.post('/api/transaction/deposit', { accountNumber, amount, description }); return r.data;
  },
  async withdraw(accountNumber: string, amount: number, description?: string): Promise<Transaction> {
    const r = await api.post('/api/transaction/withdraw', { accountNumber, amount, description }); return r.data;
  },
  async transfer(fromAccountNumber: string, toAccountNumber: string, amount: number, description?: string): Promise<TransferResponse> {
    const r = await api.post('/api/transaction/transfer', { fromAccountNumber, toAccountNumber, amount, description }); return r.data;
  },
  async getStatement(accountNumber: string, fromDate?: string, toDate?: string, minAmount?: number, maxAmount?: number, page?: number, size?: number): Promise<PaginatedResponse<Transaction>> {
    const params = new URLSearchParams();
    if (page !== undefined) params.append('page', page.toString());
    if (size !== undefined) params.append('size', size.toString());
    const r = await api.post(`/api/transaction/statement?${params}`, { accountNumber, fromDate, toDate, minAmount, maxAmount });
    return r.data;
  },
};

export const userService = {
  async getCurrentUser(): Promise<User> { const r = await api.get('/api/user/getUserData'); return r.data; },
};

export const auditService = {
  async getAllAudits(page?: number, size?: number): Promise<PaginatedResponse<AuditLogResponse>> {
    const params = new URLSearchParams();
    if (page !== undefined) params.append('page', page.toString());
    if (size !== undefined) params.append('size', size.toString());
    const r = await api.get(`/api/admin/audits?${params}`); return r.data;
  },
  async filterAudits(filters: AuditFilterRequest, page?: number, size?: number): Promise<PaginatedResponse<AuditLogResponse>> {
    const params = new URLSearchParams();
    if (page !== undefined) params.append('page', page.toString());
    if (size !== undefined) params.append('size', size.toString());
    const r = await api.post(`/api/admin/audits/filters?${params}`, filters); return r.data;
  },
};

export const adminAccountService = {
  async getAllAccounts(page?: number, size?: number): Promise<PaginatedResponse<Account>> {
    const params = new URLSearchParams();
    if (page !== undefined) params.append('page', page.toString());
    if (size !== undefined) params.append('size', size.toString());
    const r = await api.get(`/api/admin/account?${params}`); return r.data;
  },
  async getAccountById(accountId: number): Promise<Account> { const r = await api.get(`/api/admin/account/id/${accountId}`); return r.data; },
  // FIX: was passing userId as email param - now correctly uses email string
  async getAccountsByUserEmail(email: string): Promise<Account[]> { const r = await api.get(`/api/admin/account/user-email?email=${encodeURIComponent(email)}`); return r.data; },
  async filterAccounts(filters: any, page?: number, size?: number): Promise<PaginatedResponse<Account>> {
    const params = new URLSearchParams();
    if (page !== undefined) params.append('page', page.toString());
    if (size !== undefined) params.append('size', size.toString());
    const r = await api.post(`/api/admin/account/filter?${params}`, filters); return r.data;
  },
  async createAccountByEmail(request: { type: string }, email: string): Promise<Account> {
    const r = await api.post(`/api/admin/account/createAccount?email=${encodeURIComponent(email)}`, request); return r.data;
  },
  async changeStatus(accountId: number, status: string): Promise<void> {
    await api.post('/api/admin/account/change-status', { id: accountId, status });
  },
};

export const adminTransactionService = {
  async getAllTransactions(page?: number, size?: number): Promise<PaginatedResponse<Transaction>> {
    const params = new URLSearchParams();
    if (page !== undefined) params.append('page', page.toString());
    if (size !== undefined) params.append('size', size.toString());
    const r = await api.get(`/api/admin/transaction?${params}`); return r.data;
  },
  async filterTransactions(filters: any, page?: number, size?: number): Promise<PaginatedResponse<Transaction>> {
    const params = new URLSearchParams();
    if (page !== undefined) params.append('page', page.toString());
    if (size !== undefined) params.append('size', size.toString());
    const r = await api.post(`/api/admin/transaction/filter?${params}`, filters); return r.data;
  },
  async getTransactionById(transactionId: number): Promise<Transaction> { const r = await api.get(`/api/admin/transaction/${transactionId}`); return r.data; },
};

export const adminUserService = {
  async getAllUsers(page?: number, size?: number): Promise<PaginatedResponse<User>> {
    const params = new URLSearchParams();
    if (page !== undefined) params.append('page', page.toString());
    if (size !== undefined) params.append('size', size.toString());
    const r = await api.get(`/api/admin/user?${params}`); return r.data;
  },
  async filterUsers(filters: any, page?: number, size?: number): Promise<PaginatedResponse<User>> {
    const params = new URLSearchParams();
    if (page !== undefined) params.append('page', page.toString());
    if (size !== undefined) params.append('size', size.toString());
    const r = await api.post(`/api/admin/user/filter?${params}`, filters); return r.data;
  },
  async registerUser(request: { fullName: string; email: string; password: string; confirmPassword: string }): Promise<User> {
    const r = await api.post('/api/admin/user/register', request); return r.data;
  },
  // FIX: correct endpoints GET /api/admin/user/enable/{id} and /disable/{id}
  async enableUser(userId: number): Promise<void> { await api.get(`/api/admin/user/enable/${userId}`); },
  async disableUser(userId: number): Promise<void> { await api.get(`/api/admin/user/disable/${userId}`); },
  // FIX: PATCH with correct payload shape
  async resetPassword(request: { email: string; newPassword: string; confirmPassword: string }): Promise<void> {
    await api.patch('/api/admin/user/resetPassword', request);
  },
  async getUserByEmail(email: string): Promise<User> { const r = await api.get(`/api/admin/user/email?email=${encodeURIComponent(email)}`); return r.data; },
  async getUserById(userId: number): Promise<User> { const r = await api.get(`/api/admin/user/${userId}`); return r.data; },
};

export const adminDashboardService = {
  async getSystemOverview(): Promise<SystemOverviewResponse> { const r = await api.get('/api/admin/dashboard'); return r.data; },
};

export default api;