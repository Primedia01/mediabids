import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import type { User } from "@shared/schema";
import { Shield, ShieldCheck, Users as UsersIcon } from "lucide-react";
import { useLocation } from "wouter";

export default function Users() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  
  // Redirect if not super admin
  if (user && user.role !== 'super_admin') {
    navigate('/');
    return null;
  }

  const { data: users, isLoading } = useQuery<User[]>({
    queryKey: ['/api/users'],
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const response = await apiRequest("PATCH", `/api/users/${userId}/role`, { role });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      toast({
        title: "Role updated",
        description: "User role has been successfully updated.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update user role",
        variant: "destructive",
      });
    },
  });

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'super_admin':
        return <Badge className="bg-purple-500 hover:bg-purple-600" data-testid={`badge-super_admin`}><ShieldCheck className="h-3 w-3 mr-1" />Super Admin</Badge>;
      case 'admin':
        return <Badge className="bg-blue-500 hover:bg-blue-600" data-testid={`badge-admin`}><Shield className="h-3 w-3 mr-1" />Admin</Badge>;
      case 'bidder':
        return <Badge variant="outline" data-testid={`badge-bidder`}><UsersIcon className="h-3 w-3 mr-1" />Bidder</Badge>;
      default:
        return <Badge variant="outline" data-testid={`badge-${role}`}>{role}</Badge>;
    }
  };

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-auto">
          <div className="p-8 space-y-6">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="heading-user-management">User Management</h1>
              <p className="text-muted-foreground">Manage user roles and permissions across the platform</p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>All Users</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="text-center py-8 text-muted-foreground" data-testid="loading-users">Loading users...</div>
                ) : !users || users.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground" data-testid="no-users">No users found</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left p-4 font-medium text-muted-foreground">Name</th>
                          <th className="text-left p-4 font-medium text-muted-foreground">Email</th>
                          <th className="text-left p-4 font-medium text-muted-foreground">Current Role</th>
                          <th className="text-left p-4 font-medium text-muted-foreground">Balance</th>
                          <th className="text-left p-4 font-medium text-muted-foreground">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map((u) => (
                          <tr key={u.id} className="border-b" data-testid={`row-user-${u.id}`}>
                            <td className="p-4">
                              <div className="font-medium" data-testid={`text-name-${u.id}`}>
                                {u.firstName || ''} {u.lastName || ''}
                              </div>
                            </td>
                            <td className="p-4" data-testid={`text-email-${u.id}`}>{u.email || 'N/A'}</td>
                            <td className="p-4">{getRoleBadge(u.role)}</td>
                            <td className="p-4" data-testid={`text-balance-${u.id}`}>R{u.balance ? parseFloat(u.balance).toFixed(2) : '0.00'}</td>
                            <td className="p-4">
                              {u.id === user?.id ? (
                                <span className="text-sm text-muted-foreground" data-testid={`text-current-user-${u.id}`}>Current User</span>
                              ) : (
                                <Select
                                  value={u.role}
                                  onValueChange={(newRole) => {
                                    if (newRole) {
                                      updateRoleMutation.mutate({ userId: u.id, role: newRole });
                                    }
                                  }}
                                >
                                  <SelectTrigger className="w-40" data-testid={`select-role-${u.id}`}>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="bidder" data-testid={`option-bidder-${u.id}`}>Bidder</SelectItem>
                                    <SelectItem value="admin" data-testid={`option-admin-${u.id}`}>Admin</SelectItem>
                                    <SelectItem value="super_admin" data-testid={`option-super_admin-${u.id}`}>Super Admin</SelectItem>
                                  </SelectContent>
                                </Select>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
