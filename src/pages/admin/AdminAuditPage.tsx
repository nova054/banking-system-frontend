import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { auditService, AuditLogResponse, AuditFilterRequest } from '@/lib/api';
import { formatDateTime } from '@/lib/formatters';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Search, Filter, Loader2, Shield, X, Eye } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { DataPagination } from '@/components/ui/DataPagination';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const AUDIT_ACTIONS = [
  'LOGIN', 'LOGOUT', 'REGISTER', 'ACCOUNT_CREATED', 'DEPOSIT',
  'WITHDRAW', 'TRANSFER', 'ACCOUNT_UPDATED', 'USER_UPDATED',
  'USER_DISABLED', 'USER_ENABLED', 'PASSWORD_RESET', 'ACCOUNT_STATUS_CHANGED',
];

const AUDIT_ENTITY_TYPES = ['USER', 'ACCOUNT', 'TRANSACTION', 'AUTH'];

export default function AdminAuditPage() {
  const [auditLogs, setAuditLogs] = useState<AuditLogResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditLogResponse | null>(null);
  const [showDetail, setShowDetail] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  // Filters
  const [filterEmail, setFilterEmail] = useState('');
  const [filterAction, setFilterAction] = useState('ALL');
  const [filterEntityType, setFilterEntityType] = useState('ALL');
  const [filterFromDate, setFilterFromDate] = useState('');
  const [filterToDate, setFilterToDate] = useState('');
  const [activeFilters, setActiveFilters] = useState<AuditFilterRequest>({});

  const fetchLogs = async (page = currentPage, filters = activeFilters) => {
    setIsLoading(true);
    try {
      let response;
      if (Object.keys(filters).length > 0) {
        response = await auditService.filterAudits(filters, page, pageSize);
      } else {
        response = await auditService.getAllAudits(page, pageSize);
      }
      setAuditLogs(response.content || []);
      setTotalPages(response.totalPages || 0);
      setTotalElements(response.totalElements || 0);
    } catch (error: any) {
      toast({ title: 'Error', description: error?.response?.data?.message || 'Failed to fetch audit logs', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(currentPage, activeFilters);
  }, [currentPage]);

  const handleApplyFilters = () => {
    const filters: AuditFilterRequest = {};
    if (filterEmail.trim()) filters.userEmail = filterEmail.trim();
    if (filterAction && filterAction !== 'ALL') filters.action = filterAction;
    if (filterEntityType && filterEntityType !== 'ALL') filters.entityType = filterEntityType;
    if (filterFromDate) filters.fromDate = filterFromDate;
    if (filterToDate) filters.toDate = filterToDate;
    setActiveFilters(filters);
    setCurrentPage(0);
    fetchLogs(0, filters);
  };

  const handleClearFilters = () => {
    setFilterEmail('');
    setFilterAction('ALL');
    setFilterEntityType('ALL');
    setFilterFromDate('');
    setFilterToDate('');
    setActiveFilters({});
    setCurrentPage(0);
    fetchLogs(0, {});
  };

  const getStatusColor = (status: string) => {
    return status === 'SUCCESS'
      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
      : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
  };

  const hasFilters = filterEmail || (filterAction !== 'ALL') || (filterEntityType !== 'ALL') || filterFromDate || filterToDate;

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="page-title">Audit Logs</h1>
            <p className="page-subtitle">Security and compliance audit trail ({totalElements} total)</p>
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
                <Label className="text-xs mb-1">User Email</Label>
                <Input placeholder="Filter by email..." value={filterEmail} onChange={(e) => setFilterEmail(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs mb-1">Action</Label>
                <Select value={filterAction} onValueChange={setFilterAction}>
                  <SelectTrigger><SelectValue placeholder="All actions" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Actions</SelectItem>
                    {AUDIT_ACTIONS.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs mb-1">Entity Type</Label>
                <Select value={filterEntityType} onValueChange={setFilterEntityType}>
                  <SelectTrigger><SelectValue placeholder="All entities" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Entities</SelectItem>
                    {AUDIT_ENTITY_TYPES.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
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

        {/* Audit Table */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : auditLogs.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-xl border border-border">
            <Shield className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No audit logs found</h3>
          </div>
        ) : (
          <div className="bg-card rounded-xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-border bg-muted/30">
                  <tr>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">User</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Action</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Entity</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Status</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">IP Address</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Date</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-sm font-medium">{log.userEmail}</p>
                          <p className="text-xs text-muted-foreground">{log.role}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">
                          {log.action}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <span className="text-sm font-medium">{log.entityType}</span>
                          {log.entityId && <p className="text-xs text-muted-foreground">ID: {log.entityId}</p>}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn('inline-flex items-center px-2 py-1 rounded-full text-xs font-medium', getStatusColor(log.status))}>
                          {log.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-muted-foreground">{log.ipAddress || '—'}</td>
                      <td className="px-6 py-4 text-muted-foreground text-sm">{formatDateTime(log.createdAt)}</td>
                      <td className="px-6 py-4">
                        <Button variant="ghost" size="sm" onClick={() => { setSelectedLog(log); setShowDetail(true); }}>
                          <Eye className="h-4 w-4" />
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

        {/* Detail Dialog */}
        <Dialog open={showDetail} onOpenChange={setShowDetail}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Audit Log Detail</DialogTitle></DialogHeader>
            {selectedLog && (
              <div className="space-y-2">
                {[
                  ['ID', `#${selectedLog.id}`],
                  ['User Email', selectedLog.userEmail],
                  ['Role', selectedLog.role],
                  ['Action', selectedLog.action],
                  ['Entity Type', selectedLog.entityType],
                  ['Entity ID', selectedLog.entityId ? `#${selectedLog.entityId}` : '—'],
                  ['Status', selectedLog.status],
                  ['Description', selectedLog.description],
                  ['IP Address', selectedLog.ipAddress || '—'],
                  ['User Agent', selectedLog.userAgent || '—'],
                  ['Date', formatDateTime(selectedLog.createdAt)],
                ].map(([key, val]) => (
                  <div key={key} className="flex justify-between py-2 border-b border-border last:border-0 gap-4">
                    <span className="text-muted-foreground text-sm shrink-0">{key}</span>
                    <span className="font-medium text-sm text-right break-all">{val}</span>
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
