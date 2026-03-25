import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { accountService, transactionService, Account, Transaction, PaginatedResponse } from '@/lib/api';
import { formatCurrency, formatDateTime, getTransactionTypeDisplay } from '@/lib/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Loader2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { TransactionDetailDialog } from '@/components/transactions/TransactionDetailDialog';
import { DataPagination } from '@/components/ui/DataPagination';

export default function TransactionsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<(Transaction & { accountNumber: string })[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetchingTx, setIsFetchingTx] = useState(false);
  // FIX: default to 'all', fetch per-account with pagination when one is selected
  const [selectedAccountFilter, setSelectedAccountFilter] = useState<string>('all');

  // Pagination — per-account statement view
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [pageSize] = useState(20);

  // Transaction modal states
  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);

  // Form states
  const [formAccount, setFormAccount] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [toAccount, setToAccount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Transaction detail
  const [selectedTransaction, setSelectedTransaction] = useState<(Transaction & { accountNumber: string }) | null>(null);
  const [transactionDetailOpen, setTransactionDetailOpen] = useState(false);

  // FIX: fetch transactions properly — if 'all', fetch first page from each account (up to 3),
  // if specific account, use pagination via getStatement
  const fetchTransactions = async (accs: Account[], filterAccount: string, page = 0) => {
    setIsFetchingTx(true);
    try {
      if (filterAccount === 'all') {
        // Fetch recent transactions across all accounts (first page each, merge & sort)
        const allTx: (Transaction & { accountNumber: string })[] = [];
        for (const acc of accs.slice(0, 5)) {
          try {
            const res = await transactionService.getStatement(acc.accountNumber, undefined, undefined, undefined, undefined, 0, 10);
            allTx.push(...res.content.map(t => ({ ...t, accountNumber: acc.accountNumber })));
          } catch { /* account may have no transactions */ }
        }
        allTx.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setTransactions(allTx);
        setTotalPages(0);
        setTotalElements(allTx.length);
      } else {
        const res: PaginatedResponse<Transaction> = await transactionService.getStatement(
          filterAccount, undefined, undefined, undefined, undefined, page, pageSize
        );
        setTransactions(res.content.map(t => ({ ...t, accountNumber: filterAccount })));
        setTotalPages(res.totalPages);
        setTotalElements(res.totalElements);
      }
    } catch (error: any) {
      if (error.response?.status !== 404) {
        toast({ title: 'Error', description: 'Failed to load transactions', variant: 'destructive' });
      }
      setTransactions([]);
    } finally {
      setIsFetchingTx(false);
    }
  };

  const fetchAccounts = async () => {
    setIsLoading(true);
    try {
      const accs = await accountService.getMyAccounts();
      setAccounts(accs);
      await fetchTransactions(accs, 'all', 0);
    } catch (error: any) {
      if (error.response?.status !== 404) {
        toast({ title: 'Error', description: 'Failed to load accounts', variant: 'destructive' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchAccounts(); }, []);

  // When account filter changes, reset page and fetch
  useEffect(() => {
    if (accounts.length > 0) {
      setCurrentPage(0);
      fetchTransactions(accounts, selectedAccountFilter, 0);
    }
  }, [selectedAccountFilter]);

  // When page changes (only relevant in per-account view)
  useEffect(() => {
    if (accounts.length > 0 && selectedAccountFilter !== 'all') {
      fetchTransactions(accounts, selectedAccountFilter, currentPage);
    }
  }, [currentPage]);

  const resetForm = () => {
    setFormAccount('');
    setAmount('');
    setDescription('');
    setToAccount('');
  };

  const handleDeposit = async () => {
    if (!formAccount || !amount) return;
    setIsSubmitting(true);
    try {
      const transaction = await transactionService.deposit(formAccount, parseFloat(amount), description || undefined);
      toast({ title: 'Success', description: `Deposited ${formatCurrency(parseFloat(amount))}` });
      setDepositOpen(false);
      resetForm();
      // Show result and refresh
      setSelectedTransaction({ ...transaction, accountNumber: formAccount });
      setTransactionDetailOpen(true);
      fetchTransactions(accounts, selectedAccountFilter, currentPage);
    } catch (error: any) {
      toast({ title: 'Error', description: error.response?.data?.message || 'Deposit failed', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWithdraw = async () => {
    if (!formAccount || !amount) return;
    setIsSubmitting(true);
    try {
      const transaction = await transactionService.withdraw(formAccount, parseFloat(amount), description || undefined);
      toast({ title: 'Success', description: `Withdrawn ${formatCurrency(parseFloat(amount))}` });
      setWithdrawOpen(false);
      resetForm();
      setSelectedTransaction({ ...transaction, accountNumber: formAccount });
      setTransactionDetailOpen(true);
      fetchTransactions(accounts, selectedAccountFilter, currentPage);
    } catch (error: any) {
      toast({ title: 'Error', description: error.response?.data?.message || 'Withdrawal failed', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTransfer = async () => {
    if (!formAccount || !toAccount || !amount) return;
    setIsSubmitting(true);
    try {
      await transactionService.transfer(formAccount, toAccount, parseFloat(amount), description || undefined);
      toast({ title: 'Transfer Successful', description: `Transferred ${formatCurrency(parseFloat(amount))} to ${toAccount}` });
      setTransferOpen(false);
      resetForm();
      fetchTransactions(accounts, selectedAccountFilter, currentPage);
    } catch (error: any) {
      toast({ title: 'Error', description: error.response?.data?.message || 'Transfer failed', variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const accountOptions = accounts.map(acc => ({
    value: acc.accountNumber,
    label: `${acc.accountNumber} (${acc.type}) — ${formatCurrency(acc.balance)}`,
  }));

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="page-title">Transactions</h1>
            <p className="page-subtitle">View and manage your transaction history</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {/* Deposit */}
            <Dialog open={depositOpen} onOpenChange={setDepositOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <ArrowDownLeft className="h-4 w-4 mr-2 text-green-500" /> Deposit
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Deposit Funds</DialogTitle></DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>Select Account</Label>
                    <Select value={formAccount} onValueChange={setFormAccount}>
                      <SelectTrigger><SelectValue placeholder="Choose account" /></SelectTrigger>
                      <SelectContent>
                        {accountOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Amount (Rs.)</Label>
                    <Input type="number" min="0.01" step="0.01" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Description (Optional)</Label>
                    <Textarea placeholder="e.g., Salary deposit" value={description} onChange={e => setDescription(e.target.value)} />
                  </div>
                  <Button className="w-full btn-gradient" onClick={handleDeposit} disabled={isSubmitting || !formAccount || !amount}>
                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Deposit'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {/* Withdraw */}
            <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <ArrowUpRight className="h-4 w-4 mr-2 text-destructive" /> Withdraw
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Withdraw Funds</DialogTitle></DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>Select Account</Label>
                    <Select value={formAccount} onValueChange={setFormAccount}>
                      <SelectTrigger><SelectValue placeholder="Choose account" /></SelectTrigger>
                      <SelectContent>
                        {accountOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Amount (Rs.)</Label>
                    <Input type="number" min="0.01" step="0.01" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Description (Optional)</Label>
                    <Textarea placeholder="e.g., ATM withdrawal" value={description} onChange={e => setDescription(e.target.value)} />
                  </div>
                  <Button className="w-full btn-gradient" onClick={handleWithdraw} disabled={isSubmitting || !formAccount || !amount}>
                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Withdraw'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {/* Transfer */}
            <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
              <DialogTrigger asChild>
                <Button className="btn-gradient">
                  <ArrowLeftRight className="h-4 w-4 mr-2" /> Transfer
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Transfer Funds</DialogTitle></DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>From Account</Label>
                    <Select value={formAccount} onValueChange={setFormAccount}>
                      <SelectTrigger><SelectValue placeholder="Choose account" /></SelectTrigger>
                      <SelectContent>
                        {accountOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>To Account Number</Label>
                    <Input placeholder="e.g., ACC-2025-000002" value={toAccount} onChange={e => setToAccount(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Amount (Rs.)</Label>
                    <Input type="number" min="0.01" step="0.01" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Description (Optional)</Label>
                    <Textarea placeholder="e.g., Payment for services" value={description} onChange={e => setDescription(e.target.value)} />
                  </div>
                  <Button className="w-full btn-gradient" onClick={handleTransfer} disabled={isSubmitting || !formAccount || !toAccount || !amount}>
                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Transfer'}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <Button variant="outline" size="icon" onClick={() => fetchTransactions(accounts, selectedAccountFilter, currentPage)} disabled={isFetchingTx}>
              <RefreshCw className={cn('h-4 w-4', isFetchingTx && 'animate-spin')} />
            </Button>
          </div>
        </div>

        {/* Account Filter */}
        <div className="flex items-center gap-3">
          <Label className="shrink-0 text-muted-foreground">Filter by account:</Label>
          <Select value={selectedAccountFilter} onValueChange={(v) => { setSelectedAccountFilter(v); setCurrentPage(0); }}>
            <SelectTrigger className="w-[300px]">
              <SelectValue placeholder="All accounts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Accounts (recent)</SelectItem>
              {accounts.map(acc => (
                <SelectItem key={acc.accountNumber} value={acc.accountNumber}>
                  {acc.accountNumber} — {formatCurrency(acc.balance)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {selectedAccountFilter !== 'all' && totalElements > 0 && (
            <span className="text-sm text-muted-foreground">{totalElements} transactions</span>
          )}
        </div>

        {/* Transactions List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-xl border border-border">
            <ArrowLeftRight className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No transactions yet</h3>
            <p className="text-muted-foreground">Make a deposit, withdrawal, or transfer to get started</p>
          </div>
        ) : (
          <div className="bg-card rounded-xl border border-border overflow-hidden">
            {isFetchingTx && (
              <div className="flex items-center justify-center py-4 border-b border-border bg-muted/20">
                <Loader2 className="h-4 w-4 animate-spin text-primary mr-2" />
                <span className="text-sm text-muted-foreground">Loading...</span>
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-border bg-muted/30">
                  <tr>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Type</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Account</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Description</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Reference</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Date</th>
                    <th className="text-right px-6 py-4 text-sm font-medium text-muted-foreground">Amount</th>
                    <th className="text-right px-6 py-4 text-sm font-medium text-muted-foreground">Balance After</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => {
                    const { label, isCredit } = getTransactionTypeDisplay(transaction.type);
                    return (
                      <tr
                        key={transaction.id}
                        className="border-b border-border last:border-0 hover:bg-muted/20 cursor-pointer"
                        onClick={() => { setSelectedTransaction(transaction); setTransactionDetailOpen(true); }}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className={cn('h-8 w-8 rounded-full flex items-center justify-center', isCredit ? 'bg-green-100 dark:bg-green-900/30' : 'bg-red-100 dark:bg-red-900/30')}>
                              {isCredit
                                ? <ArrowDownLeft className="h-4 w-4 text-green-600 dark:text-green-400" />
                                : <ArrowUpRight className="h-4 w-4 text-red-500" />
                              }
                            </div>
                            <span className="font-medium">{label}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{transaction.accountNumber}</td>
                        <td className="px-6 py-4 text-muted-foreground text-sm">{transaction.description || '—'}</td>
                        <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{transaction.referenceNumber.slice(0, 10)}…</td>
                        <td className="px-6 py-4 text-muted-foreground text-sm whitespace-nowrap">{formatDateTime(transaction.createdAt)}</td>
                        <td className={cn('px-6 py-4 text-right font-semibold', isCredit ? 'text-green-600 dark:text-green-400' : 'text-red-500')}>
                          {isCredit ? '+' : '−'}{formatCurrency(transaction.amount)}
                        </td>
                        <td className="px-6 py-4 text-right font-medium">{formatCurrency(transaction.afterBalance)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {selectedAccountFilter !== 'all' && totalPages > 1 && (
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
      </div>

      <TransactionDetailDialog
        transaction={selectedTransaction}
        open={transactionDetailOpen}
        onOpenChange={setTransactionDetailOpen}
      />
    </DashboardLayout>
  );
}
