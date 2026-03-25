import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { adminAccountService, Account } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Building2, Loader2, Search, X, Plus } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DataPagination } from '@/components/ui/DataPagination';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function AdminAccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [pageSize] = useState(20);

  // Filter states
  const [filterEmail, setFilterEmail] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');
  const [filterAccountNumber, setFilterAccountNumber] = useState('');
  const [activeFilters, setActiveFilters] = useState<any>({});

  // Create account modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newAccountEmail, setNewAccountEmail] = useState('');
  const [newAccountType, setNewAccountType] = useState('SAVINGS');
  const [isCreating, setIsCreating] = useState(false);

  // Change status modal
  const [statusOpen, setStatusOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [newStatus, setNewStatus] = useState('');
  const [isChangingStatus, setIsChangingStatus] = useState(false);

  const fetchAccounts = async (page = currentPage, filters = activeFilters) => {
    setIsLoading(true);
    try {
      let data;
      if (Object.keys(filters).length > 0) {
        data = await adminAccountService.filterAccounts(filters, page, pageSize);
      } else {
        data = await adminAccountService.getAllAccounts(page, pageSize);
      }
      setAccounts(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to load accounts', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts(currentPage, activeFilters);
  }, [currentPage]);

  const handleSearch = () => {
    const filters: any = {};
    if (filterEmail.trim()) filters.email = filterEmail.trim();
    if (filterStatus && filterStatus !== 'ALL') filters.status = filterStatus;
    if (filterType && filterType !== 'ALL') filters.type = filterType;
    if (filterAccountNumber.trim()) filters.accountNumber = filterAccountNumber.trim();
    setActiveFilters(filters);
    setCurrentPage(0);
    fetchAccounts(0, filters);
  };

  const handleClearFilters = () => {
    setFilterEmail('');
    setFilterStatus('ALL');
    setFilterType('ALL');
    setFilterAccountNumber('');
    setActiveFilters({});
    setCurrentPage(0);
    fetchAccounts(0, {});
  };

  const handleCreateAccount = async () => {
    if (!newAccountEmail.trim()) {
      toast({ title: 'Error', description: 'Please enter user email', variant: 'destructive' });
      return;
    }
    setIsCreating(true);
    try {
      await adminAccountService.createAccountByEmail({ type: newAccountType }, newAccountEmail.trim());
      toast({ title: 'Success', description: 'Account created successfully' });
      setCreateOpen(false);
      setNewAccountEmail('');
      setNewAccountType('SAVINGS');
      fetchAccounts(0, activeFilters);
    } catch (error: any) {
      toast({ title: 'Error', description: error?.response?.data?.message || 'Failed to create account', variant: 'destructive' });
    } finally {
      setIsCreating(false);
    }
  };

  const handleOpenChangeStatus = (account: Account) => {
    setSelectedAccount(account);
    setNewStatus(account.status || 'OPEN');
    setStatusOpen(true);
  };

  const handleChangeStatus = async () => {
    if (!selectedAccount?.id || !newStatus) return;
    setIsChangingStatus(true);
    try {
      await adminAccountService.changeStatus(selectedAccount.id, newStatus);
      toast({ title: 'Success', description: `Account status changed to ${newStatus}` });
      setStatusOpen(false);
      fetchAccounts(currentPage, activeFilters);
    } catch (error: any) {
      toast({ title: 'Error', description: error?.response?.data?.message || 'Failed to change status', variant: 'destructive' });
    } finally {
      setIsChangingStatus(false);
    }
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'OPEN': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'CLOSED': return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400';
      case 'SUSPENDED': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      default: return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
    }
  };

  const hasFilters = filterEmail || (filterStatus !== 'ALL') || (filterType !== 'ALL') || filterAccountNumber;

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="page-title">All Accounts</h1>
            <p className="page-subtitle">Manage bank accounts ({totalElements} total)</p>
          </div>
          <Button className="btn-gradient" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Create Account
          </Button>
        </div>

        {/* Filter Bar */}
        <div className="bg-card rounded-xl border border-border p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <Label className="text-xs mb-1">Email</Label>
              <Input placeholder="Filter by email..." value={filterEmail} onChange={(e) => setFilterEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearch()} />
            </div>
            <div>
              <Label className="text-xs mb-1">Account Number</Label>
              <Input placeholder="Filter by acc number..." value={filterAccountNumber} onChange={(e) => setFilterAccountNumber(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearch()} />
            </div>
            <div>
              <Label className="text-xs mb-1">Status</Label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger><SelectValue placeholder="All statuses" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="OPEN">Open</SelectItem>
                  <SelectItem value="CLOSED">Closed</SelectItem>
                  <SelectItem value="SUSPENDED">Suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs mb-1">Type</Label>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger><SelectValue placeholder="All types" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Types</SelectItem>
                  <SelectItem value="SAVINGS">Savings</SelectItem>
                  <SelectItem value="CURRENT">Current</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex gap-3">
            <Button onClick={handleSearch} disabled={isLoading}>
              <Search className="h-4 w-4 mr-2" /> Filter
            </Button>
            {hasFilters && (
              <Button variant="outline" onClick={handleClearFilters}>
                <X className="h-4 w-4 mr-2" /> Clear
              </Button>
            )}
          </div>
        </div>

        {/* Accounts Table */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : accounts.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-xl border border-border">
            <Building2 className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No accounts found</h3>
          </div>
        ) : (
          <div className="bg-card rounded-xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-border bg-muted/30">
                  <tr>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Account Number</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Owner Email</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Type</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Balance</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Status</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Created</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((account) => (
                    <tr key={account.accountNumber} className="border-b border-border last:border-0 hover:bg-muted/20">
                      <td className="px-6 py-4 font-mono text-sm">{account.accountNumber}</td>
                      <td className="px-6 py-4 text-muted-foreground text-sm">{account.email || '—'}</td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">
                          {account.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-medium">{formatCurrency(account.balance)}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(account.status)}`}>
                          {account.status || 'OPEN'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground text-sm">{formatDate(account.createdAt)}</td>
                      <td className="px-6 py-4">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenChangeStatus(account)}
                        >
                          Change Status
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="p-4 border-t border-border">
                <DataPagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  totalElements={totalElements}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </div>
        )}

        {/* Create Account Dialog */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Account for User</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>User Email</Label>
                <Input placeholder="user@example.com" value={newAccountEmail} onChange={(e) => setNewAccountEmail(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Account Type</Label>
                <Select value={newAccountType} onValueChange={setNewAccountType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SAVINGS">Savings</SelectItem>
                    <SelectItem value="CURRENT">Current</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full btn-gradient" onClick={handleCreateAccount} disabled={isCreating}>
                {isCreating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                Create Account
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Change Status Dialog */}
        <Dialog open={statusOpen} onOpenChange={setStatusOpen}>
          <DialogContent>
            <DialogHeader><DialogTitle>Change Account Status</DialogTitle></DialogHeader>
            {selectedAccount && (
              <div className="space-y-4 pt-2">
                <div className="p-3 bg-muted/30 rounded-lg">
                  <p className="text-sm text-muted-foreground">Account</p>
                  <p className="font-mono font-medium">{selectedAccount.accountNumber}</p>
                </div>
                <div className="space-y-2">
                  <Label>New Status</Label>
                  <Select value={newStatus} onValueChange={setNewStatus}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="OPEN">Open</SelectItem>
                      <SelectItem value="CLOSED">Closed</SelectItem>
                      <SelectItem value="SUSPENDED">Suspended</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button className="w-full btn-gradient" onClick={handleChangeStatus} disabled={isChangingStatus}>
                  {isChangingStatus ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  Update Status
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
