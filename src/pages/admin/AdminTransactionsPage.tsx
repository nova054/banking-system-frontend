import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { adminTransactionService, Transaction } from '@/lib/api';
import { formatCurrency, formatDateTime, getTransactionTypeDisplay } from '@/lib/formatters';
import { Receipt, Loader2, Search, Eye, X, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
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
import { cn } from '@/lib/utils';

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [pageSize] = useState(20);

  // Filter states
  const [filterType, setFilterType] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterFromDate, setFilterFromDate] = useState('');
  const [filterToDate, setFilterToDate] = useState('');
  const [filterAccountNumber, setFilterAccountNumber] = useState('');
  const [activeFilters, setActiveFilters] = useState<any>({});

  const fetchTransactions = async (page = currentPage, filters = activeFilters) => {
    setIsLoading(true);
    try {
      let data;
      if (Object.keys(filters).length > 0) {
        data = await adminTransactionService.filterTransactions(filters, page, pageSize);
      } else {
        data = await adminTransactionService.getAllTransactions(page, pageSize);
      }
      setTransactions(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to load transactions', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions(currentPage, activeFilters);
  }, [currentPage]);

  const handleApplyFilters = () => {
    const filters: any = {};
    if (filterType && filterType !== 'ALL') filters.type = filterType;
    if (filterStatus && filterStatus !== 'ALL') filters.status = filterStatus;
    if (filterFromDate) filters.fromDate = filterFromDate;
    if (filterToDate) filters.toDate = filterToDate;
    if (filterAccountNumber.trim()) filters.accountNumber = filterAccountNumber.trim();
    setActiveFilters(filters);
    setCurrentPage(0);
    fetchTransactions(0, filters);
  };

  const handleClearFilters = () => {
    setFilterType('ALL');
    setFilterStatus('ALL');
    setFilterFromDate('');
    setFilterToDate('');
    setFilterAccountNumber('');
    setActiveFilters({});
    setCurrentPage(0);
    fetchTransactions(0, {});
  };

  const handleViewTransaction = async (tx: Transaction) => {
    try {
      const details = await adminTransactionService.getTransactionById(tx.id);
      setSelectedTransaction(details);
    } catch {
      setSelectedTransaction(tx);
    }
    setShowDetail(true);
  };

  const hasFilters = (filterType !== 'ALL') || (filterStatus !== 'ALL') || filterFromDate || filterToDate || filterAccountNumber;

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="page-title">All Transactions</h1>
            <p className="page-subtitle">Monitor system transactions ({totalElements} total)</p>
          </div>
          <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
            <Filter className="h-4 w-4 mr-2" /> {showFilters ? 'Hide' : 'Show'} Filters
          </Button>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="bg-card rounded-xl border border-border p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs mb-1">Account Number</Label>
                <Input placeholder="Filter by account..." value={filterAccountNumber} onChange={(e) => setFilterAccountNumber(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs mb-1">Transaction Type</Label>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger><SelectValue placeholder="All types" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Types</SelectItem>
                    <SelectItem value="DEPOSIT">Deposit</SelectItem>
                    <SelectItem value="WITHDRAW">Withdraw</SelectItem>
                    <SelectItem value="TRANSFER_DEBIT">Transfer Debit</SelectItem>
                    <SelectItem value="TRANSFER_CREDIT">Transfer Credit</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs mb-1">Status</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger><SelectValue placeholder="All statuses" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Statuses</SelectItem>
                    <SelectItem value="COMPLETED">Completed</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="FAILED">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs mb-1">From Date</Label>
                <Input type="date" value={filterFromDate} onChange={(e) => setFilterFromDate(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs mb-1">To Date</Label>
                <Input type="date" value={filterToDate} onChange={(e) => setFilterToDate(e.target.value)} />
              </div>
            </div>
            <div className="flex gap-3">
              <Button onClick={handleApplyFilters} disabled={isLoading}>
                <Search className="h-4 w-4 mr-2" /> Apply Filters
              </Button>
              {hasFilters && (
                <Button variant="outline" onClick={handleClearFilters}>
                  <X className="h-4 w-4 mr-2" /> Clear
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Transactions Table */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-xl border border-border">
            <Receipt className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No transactions found</h3>
          </div>
        ) : (
          <div className="bg-card rounded-xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-border bg-muted/30">
                  <tr>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Ref #</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Type</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Account</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Amount</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Status</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Date</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => {
                    const { label, isCredit } = getTransactionTypeDisplay(tx.type);
                    return (
                      <tr key={tx.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                        <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{tx.referenceNumber}</td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium',
                            isCredit ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                          )}>{label}</span>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs">{tx.accountNumber || `#${tx.accountId}`}</td>
                        <td className={cn('px-6 py-4 font-semibold', isCredit ? 'text-green-600' : 'text-red-500')}>
                          {isCredit ? '+' : '-'}{formatCurrency(tx.amount)}
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium',
                            tx.status === 'COMPLETED' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                          )}>{tx.status}</span>
                        </td>
                        <td className="px-6 py-4 text-muted-foreground text-sm">{formatDateTime(tx.createdAt)}</td>
                        <td className="px-6 py-4">
                          <Button variant="ghost" size="sm" onClick={() => handleViewTransaction(tx)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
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

        {/* Transaction Detail Dialog */}
        <Dialog open={showDetail} onOpenChange={setShowDetail}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Transaction Details</DialogTitle></DialogHeader>
            {selectedTransaction && (
              <div className="space-y-3">
                {[
                  ['ID', `#${selectedTransaction.id}`],
                  ['Reference', selectedTransaction.referenceNumber],
                  ['Type', selectedTransaction.type],
                  ['Amount', formatCurrency(selectedTransaction.amount)],
                  ['Status', selectedTransaction.status],
                  ['Account', selectedTransaction.accountNumber || `Account #${selectedTransaction.accountId}`],
                  ['Before Balance', formatCurrency(selectedTransaction.beforeBalance)],
                  ['After Balance', formatCurrency(selectedTransaction.afterBalance)],
                  ['Description', selectedTransaction.description || '—'],
                  ['Date', formatDateTime(selectedTransaction.createdAt)],
                ].map(([key, val]) => (
                  <div key={key} className="flex justify-between py-2 border-b border-border last:border-0">
                    <span className="text-muted-foreground text-sm">{key}</span>
                    <span className="font-medium text-sm">{val}</span>
                  </div>
                ))}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
