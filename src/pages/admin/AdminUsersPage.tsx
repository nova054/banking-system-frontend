import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { adminUserService, User } from '@/lib/api';
import { formatDate } from '@/lib/formatters';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Users, Loader2, Search, Eye, Mail, Calendar, Shield, User as UserIcon, Lock, Unlock, KeyRound, X } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { DataPagination } from '@/components/ui/DataPagination';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchEmail, setSearchEmail] = useState('');
  const [searchName, setSearchName] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isViewingUser, setIsViewingUser] = useState(false);
  const [isLoadingUserDetails, setIsLoadingUserDetails] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [pageSize] = useState(20);

  // Reset password state
  const [resetPasswordOpen, setResetPasswordOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isResettingPassword, setIsResettingPassword] = useState(false);

  const fetchUsers = async (page = currentPage) => {
    try {
      setIsLoading(true);
      // Use server-side filter if search terms present, otherwise get all
      let data;
      if (searchEmail.trim() || searchName.trim()) {
        const filters: any = {};
        if (searchEmail.trim()) filters.email = searchEmail.trim();
        if (searchName.trim()) filters.fullName = searchName.trim();
        data = await adminUserService.filterUsers(filters, page, pageSize);
      } else {
        data = await adminUserService.getAllUsers(page, pageSize);
      }
      setUsers(data.content || []);
      setTotalPages(data.totalPages || 0);
      setTotalElements(data.totalElements || 0);
    } catch (error) {
      toast({ title: 'Error', description: 'Failed to load users', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers(currentPage);
  }, [currentPage]);

  const handleSearch = () => {
    setCurrentPage(0);
    fetchUsers(0);
  };

  const handleClearSearch = () => {
    setSearchEmail('');
    setSearchName('');
    setCurrentPage(0);
    // Re-fetch without filters after state update
    setTimeout(() => fetchUsers(0), 0);
  };

  const handleViewUser = async (user: User) => {
    if (!user.id) return;
    setIsLoadingUserDetails(true);
    setIsViewingUser(true);
    try {
      // FIX: use adminUserService not userService
      const userDetails = await adminUserService.getUserById(user.id);
      setSelectedUser(userDetails);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error?.response?.data?.message || 'Failed to load user details',
        variant: 'destructive',
      });
      setSelectedUser(user);
    } finally {
      setIsLoadingUserDetails(false);
    }
  };

  const handleToggleEnable = async (user: User) => {
    if (!user.id) return;
    setIsActionLoading(true);
    try {
      if (user.enabled === false) {
        await adminUserService.enableUser(user.id);
        toast({ title: 'Success', description: `${user.fullName} has been enabled` });
      } else {
        await adminUserService.disableUser(user.id);
        toast({ title: 'Success', description: `${user.fullName} has been disabled` });
      }
      // Refresh user details and list
      if (selectedUser?.id === user.id) {
        const updated = await adminUserService.getUserById(user.id);
        setSelectedUser(updated);
      }
      fetchUsers(currentPage);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error?.response?.data?.message || 'Action failed',
        variant: 'destructive',
      });
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleOpenResetPassword = (user: User) => {
    setResetEmail(user.email);
    setNewPassword('');
    setConfirmNewPassword('');
    setResetPasswordOpen(true);
  };

  const handleResetPassword = async () => {
    if (!newPassword || newPassword !== confirmNewPassword) {
      toast({ title: 'Error', description: "Passwords don't match", variant: 'destructive' });
      return;
    }
    setIsResettingPassword(true);
    try {
      await adminUserService.resetPassword({
        email: resetEmail,
        newPassword,
        confirmPassword: confirmNewPassword,
      });
      toast({ title: 'Success', description: 'Password reset successfully' });
      setResetPasswordOpen(false);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error?.response?.data?.message || 'Password reset failed',
        variant: 'destructive',
      });
    } finally {
      setIsResettingPassword(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="page-title">All Users</h1>
            <p className="page-subtitle">Manage system users ({totalElements} total)</p>
          </div>
        </div>

        {/* Search / Filter Bar */}
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by email..."
                value={searchEmail}
                onChange={(e) => setSearchEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-9"
              />
            </div>
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name..."
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-9"
              />
            </div>
            <Button onClick={handleSearch} disabled={isLoading}>
              <Search className="h-4 w-4 mr-2" /> Search
            </Button>
            {(searchEmail || searchName) && (
              <Button variant="outline" onClick={handleClearSearch}>
                <X className="h-4 w-4 mr-2" /> Clear
              </Button>
            )}
          </div>
        </div>

        {/* Users Table */}
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-16 bg-card rounded-xl border border-border">
            <Users className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No users found</h3>
            <p className="text-muted-foreground">Try adjusting your search filters</p>
          </div>
        ) : (
          <div className="bg-card rounded-xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-border bg-muted/30">
                  <tr>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">ID</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Name</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Email</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Role</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Status</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Joined</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b border-border last:border-0 hover:bg-muted/20">
                      <td className="px-6 py-4 font-mono text-sm text-muted-foreground">#{user.id}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-sm font-medium text-primary">
                              {user.fullName.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <span className="font-medium">{user.fullName}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">{user.email}</td>
                      <td className="px-6 py-4">
                        <span className={`badge-role ${user.role === 'ROLE_ADMIN' ? 'admin' : 'user'}`}>
                          {user.role === 'ROLE_ADMIN' ? 'Admin' : 'User'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          user.enabled !== false
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                            : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                        }`}>
                          {user.enabled !== false ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-muted-foreground">
                        {user.createdAt ? formatDate(user.createdAt) : 'N/A'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="sm" onClick={() => handleViewUser(user)} title="View details">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleEnable(user)}
                            title={user.enabled !== false ? 'Disable user' : 'Enable user'}
                          >
                            {user.enabled !== false
                              ? <Lock className="h-4 w-4 text-destructive" />
                              : <Unlock className="h-4 w-4 text-green-500" />
                            }
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => handleOpenResetPassword(user)} title="Reset password">
                            <KeyRound className="h-4 w-4 text-warning" />
                          </Button>
                        </div>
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

        {/* User Details Dialog */}
        <Dialog open={isViewingUser} onOpenChange={setIsViewingUser}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>User Details</DialogTitle>
            </DialogHeader>
            {isLoadingUserDetails ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : selectedUser ? (
              <div className="space-y-6">
                <div className="flex items-center gap-4 pb-4 border-b border-border">
                  <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <span className="text-2xl font-bold text-primary">
                      {selectedUser.fullName?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold">{selectedUser.fullName}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`badge-role ${selectedUser.role === 'ROLE_ADMIN' ? 'admin' : 'user'}`}>
                        {selectedUser.role === 'ROLE_ADMIN' ? 'Administrator' : 'Customer'}
                      </span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        selectedUser.enabled !== false
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                      }`}>
                        {selectedUser.enabled !== false ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
                    <UserIcon className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-xs text-muted-foreground">User ID</p>
                      <p className="font-medium font-mono">#{selectedUser.id}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
                    <Mail className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-xs text-muted-foreground">Email Address</p>
                      <p className="font-medium text-sm">{selectedUser.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
                    <Shield className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-xs text-muted-foreground">Account Role</p>
                      <p className="font-medium capitalize">
                        {selectedUser.role === 'ROLE_ADMIN' ? 'Administrator' : 'Customer'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
                    <Calendar className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-xs text-muted-foreground">Member Since</p>
                      <p className="font-medium text-sm">
                        {selectedUser.createdAt ? formatDate(selectedUser.createdAt) : 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-4 border-t border-border">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleEnable(selectedUser)}
                    disabled={isActionLoading}
                  >
                    {isActionLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> :
                      selectedUser.enabled !== false
                        ? <><Lock className="h-4 w-4 mr-2 text-destructive" /> Disable User</>
                        : <><Unlock className="h-4 w-4 mr-2 text-green-500" /> Enable User</>
                    }
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsViewingUser(false);
                      handleOpenResetPassword(selectedUser);
                    }}
                  >
                    <KeyRound className="h-4 w-4 mr-2" /> Reset Password
                  </Button>
                </div>
              </div>
            ) : null}
          </DialogContent>
        </Dialog>

        {/* Reset Password Dialog */}
        <Dialog open={resetPasswordOpen} onOpenChange={setResetPasswordOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reset Password</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label>User Email</Label>
                <Input value={resetEmail} disabled />
              </div>
              <div className="space-y-2">
                <Label>New Password</Label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Confirm New Password</Label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                />
              </div>
              <Button
                className="w-full btn-gradient"
                onClick={handleResetPassword}
                disabled={isResettingPassword || !newPassword || newPassword !== confirmNewPassword}
              >
                {isResettingPassword ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <KeyRound className="h-4 w-4 mr-2" />}
                Reset Password
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
