import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
// FIX: Admin statement should use the user's transactionService (POST /api/transaction/statement)
// The backend only exposes this endpoint — admins can look up any account number they type in.
import { transactionService, Transaction, PaginatedResponse } from '@/lib/api';
import { formatCurrency, formatDateTime, getTransactionTypeDisplay } from '@/lib/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowUpRight, ArrowDownLeft, Loader2, FileText, Search, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { TransactionDetailDialog } from '@/components/transactions/TransactionDetailDialog';

export default function AdminStatementPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [accountNumber, setAccountNumber] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // Filters
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');

  // Detail dialog
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [transactionDetailOpen, setTransactionDetailOpen] = useState(false);

  // Capture the account number that was last successfully fetched (for pagination)
  const [fetchedAccount, setFetchedAccount] = useState('');

  useEffect(() => {
    if (hasSearched && fetchedAccount) {
      fetchStatement(fetchedAccount, currentPage);
    }
  }, [currentPage]);

  const fetchStatement = async (accNumber: string, page: number) => {
    if (!accNumber.trim()) return;
    setIsSearching(true);
    try {
      const response: PaginatedResponse<Transaction> = await transactionService.getStatement(
        accNumber.trim(),
        fromDate || undefined,
        toDate || undefined,
        minAmount ? parseFloat(minAmount) : undefined,
        maxAmount ? parseFloat(maxAmount) : undefined,
        page,
        pageSize
      );
      setTransactions(response.content);
      setTotalPages(response.totalPages);
      setTotalElements(response.totalElements);
      setFetchedAccount(accNumber.trim());
    } catch (error: any) {
      toast({ title: 'Error', description: error.response?.data?.message || 'Failed to fetch statement', variant: 'destructive' });
      setTransactions([]);
      setTotalPages(0);
      setTotalElements(0);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearch = () => {
    if (!accountNumber.trim()) {
      toast({ title: 'Error', description: 'Please enter an account number', variant: 'destructive' });
      return;
    }
    if (fromDate && toDate && new Date(fromDate) > new Date(toDate)) {
      toast({ title: 'Error', description: 'From date cannot be after To date', variant: 'destructive' });
      return;
    }
    setCurrentPage(0);
    setHasSearched(true);
    fetchStatement(accountNumber, 0);
  };

  const clearFilters = () => {
    setAccountNumber('');
    setFromDate('');
    setToDate('');
    setMinAmount('');
    setMaxAmount('');
    setTransactions([]);
    setCurrentPage(0);
    setHasSearched(false);
    setFetchedAccount('');
    setTotalPages(0);
    setTotalElements(0);
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-fade-in">
        <div>
          <h1 className="page-title">Account Statement Lookup</h1>
          <p className="page-subtitle">View transaction statements for any account number</p>
        </div>

        {/* Filters */}
        <div className="bg-card rounded-xl border border-border p-6">
          <h2 className="text-lg font-semibold mb-4">Statement Filters</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2 lg:col-span-2">
              <Label>Account Number <span className="text-destructive">*</span></Label>
              <Input
                placeholder="e.g., ACC-2025-000001"
                value={accountNumber}
                onChange={e => setAccountNumber(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
              />
            </div>
            <div className="space-y-2">
              <Label>From Date</Label>
              <Input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>To Date</Label>
              <Input type="date" value={toDate} onChange={e => setToDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Min Amount (Rs.)</Label>
              <Input type="number" min="0" step="0.01" placeholder="0.00" value={minAmount} onChange={e => setMinAmount(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Max Amount (Rs.)</Label>
              <Input type="number" min="0" step="0.01" placeholder="0.00" value={maxAmount} onChange={e => setMaxAmount(e.target.value)} />
            </div>
            <div className="flex items-end gap-2 lg:col-span-3">
              <Button className="btn-gradient" onClick={handleSearch} disabled={isSearching}>
                {isSearching ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Search className="h-4 w-4 mr-2" />}
                Generate Statement
              </Button>
              {hasSearched && (
                <Button variant="outline" onClick={clearFilters}>
                  <X className="h-4 w-4 mr-2" /> Clear
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Results */}
        {hasSearched && (
          <>
            {/* Summary row */}
            {transactions.length > 0 && (
              <div className="bg-card rounded-xl border border-border p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Account</p>
                  <p className="font-mono font-semibold">{fetchedAccount}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">{totalElements} transactions found</p>
                </div>
              </div>
            )}

            {transactions.length === 0 ? (
              <div className="text-center py-16 bg-card rounded-xl border border-border">
                <FileText className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Transactions Found</h3>
                <p className="text-muted-foreground">No transactions match the given filters</p>
              </div>
            ) : (
              <div className="bg-card rounded-xl border border-border overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-border bg-muted/30">
                      <tr>
                        <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Date</th>
                        <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Type</th>
                        <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Reference</th>
                        <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Description</th>
                        <th className="text-right px-6 py-4 text-sm font-medium text-muted-foreground">Before</th>
                        <th className="text-right px-6 py-4 text-sm font-medium text-muted-foreground">Amount</th>
                        <th className="text-right px-6 py-4 text-sm font-medium text-muted-foreground">After</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((tx) => {
                        const { label, isCredit } = getTransactionTypeDisplay(tx.type);
                        return (
                          <tr
                            key={tx.id}
                            className="border-b border-border last:border-0 hover:bg-muted/20 cursor-pointer"
                            onClick={() => { setSelectedTransaction(tx); setTransactionDetailOpen(true); }}
                          >
                            <td className="px-6 py-4 text-muted-foreground whitespace-nowrap text-sm">{formatDateTime(tx.createdAt)}</td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <div className={cn('h-6 w-6 rounded-full flex items-center justify-center', isCredit ? 'bg-green-100 dark:bg-green-900/30' : 'bg-red-100 dark:bg-red-900/30')}>
                                  {isCredit ? <ArrowDownLeft className="h-3 w-3 text-green-600" /> : <ArrowUpRight className="h-3 w-3 text-red-500" />}
                                </div>
                                <span className="font-medium text-sm">{label}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{tx.referenceNumber.slice(0, 12)}…</td>
                            <td className="px-6 py-4 text-muted-foreground text-sm">{tx.description || '—'}</td>
                            <td className="px-6 py-4 text-right text-muted-foreground text-sm">{formatCurrency(tx.beforeBalance)}</td>
                            <td className={cn('px-6 py-4 text-right font-semibold', isCredit ? 'text-green-600 dark:text-green-400' : 'text-red-500')}>
                              {isCredit ? '+' : '−'}{formatCurrency(tx.amount)}
                            </td>
                            <td className="px-6 py-4 text-right font-medium">{formatCurrency(tx.afterBalance)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between p-4 border-t border-border">
                    <p className="text-sm text-muted-foreground">
                      Showing {currentPage * pageSize + 1}–{Math.min((currentPage + 1) * pageSize, totalElements)} of {totalElements}
                    </p>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => p - 1)} disabled={currentPage === 0 || isSearching}>
                        <ChevronLeft className="h-4 w-4" /> Prev
                      </Button>
                      <span className="text-sm">Page {currentPage + 1} of {totalPages}</span>
                      <Button variant="outline" size="sm" onClick={() => setCurrentPage(p => p + 1)} disabled={currentPage === totalPages - 1 || isSearching}>
                        Next <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {!hasSearched && (
          <div className="text-center py-16 bg-card rounded-xl border border-border">
            <FileText className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">Enter an Account Number</h3>
            <p className="text-muted-foreground">Type any account number above and click Generate Statement</p>
          </div>
        )}
      </div>

      <TransactionDetailDialog
        transaction={selectedTransaction}
        open={transactionDetailOpen}
        onOpenChange={setTransactionDetailOpen}
      />
    </DashboardLayout>
  );
}
