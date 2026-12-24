'use client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import { container } from '@/config/ioc';
import { TYPES } from '@/config/types';
import { useSetUserPassword, useUpdateUserRole } from '@/hooks/service-hooks/useUserList.service.hook';
import IUnitOfService from '@/services/interfaces/IUnitOfService';
import { Role, ROLE_LABELS, Roles, UserDto } from '@cms/types';
import { Eye, EyeOff, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';

const unitOfService = container.get<IUnitOfService>(TYPES.IUnitOfService);

// What the role dropdown offers. CUSTOMER and DRIVER are deliberately absent: those
// roles carry rows of their own (driver records, ride history) that a dropdown must
// not silently detach - the API refuses them for the same reason.
const ASSIGNABLE_ROLES: Role[] = [Roles.SUPER_ADMIN, Roles.ADMIN, Roles.EDITOR, Roles.USER, Roles.FLEET_OWNER];

/**
 * Super admin: move the account to another role. Shared by the users list and the
 * user-details page, so the two screens cannot drift apart. Renders closed without
 * a target; the mutation already invalidates the list and detail queries.
 */
export function ChangeRoleDialog({ user, onClose }: { user: UserDto | null; onClose: (changed: boolean) => void }) {
  const roleMutation = useUpdateUserRole();
  const [nextRole, setNextRole] = useState<Role>(Roles.USER);

  // Each new target starts the dropdown on their current role.
  useEffect(() => {
    if (user) setNextRole((user.role as Role) ?? Roles.USER);
  }, [user]);

  const submit = async () => {
    if (!user) return;
    const response = await roleMutation.mutateAsync({ userId: user.usersId, role: nextRole });
    if (response && response.status === 200) {
      toast({ variant: 'success', title: 'Role updated', description: `${user.name} is now ${ROLE_LABELS[nextRole] ?? nextRole}.` });
      onClose(true);
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not change the role', description: <span>{error}</span> });
    }
  };

  return (
    <Dialog open={!!user} onOpenChange={(open) => !open && onClose(false)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change role</DialogTitle>
          <DialogDescription>
            {user ? `${user.name} (${user.email}) ` : ''}keeps the account and its history; only what they are allowed to do changes.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="next-role">Role</Label>
          <Select value={nextRole} onValueChange={(value) => setNextRole(value as Role)}>
            <SelectTrigger id="next-role">
              <SelectValue placeholder="Pick a role" />
            </SelectTrigger>
            <SelectContent>
              {ASSIGNABLE_ROLES.map((assignable) => (
                <SelectItem key={assignable} value={assignable}>
                  {ROLE_LABELS[assignable] ?? assignable}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onClose(false)}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} disabled={roleMutation.isPending || !user || nextRole === user.role}>
            {roleMutation.isPending ? 'Saving…' : 'Change role'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Super admin: set a password outright. The API stores only the hash and signs every
 * session the account holds out, so the old password dies on the spot. The current
 * password can never be shown - only its bcrypt hash exists anywhere - so the dialog
 * offers the next best thing: mint a new one and read it off the screen before saving.
 */
export function SetPasswordDialog({ user, onClose }: { user: UserDto | null; onClose: () => void }) {
  const passwordMutation = useSetUserPassword();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Each new target starts with empty, hidden fields.
  useEffect(() => {
    setNewPassword('');
    setConfirmPassword('');
    setShowPassword(false);
  }, [user]);

  const tooShort = newPassword.length > 0 && newPassword.length < 8;
  const differ = confirmPassword.length > 0 && newPassword !== confirmPassword;
  const ready = newPassword.length >= 8 && newPassword === confirmPassword;

  const generatePassword = () => {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    const bytes = new Uint32Array(14);
    crypto.getRandomValues(bytes);
    const value = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
    setNewPassword(value);
    setConfirmPassword(value);
    setShowPassword(true);
  };

  const submit = async () => {
    if (!user || !ready) return;
    const response = await passwordMutation.mutateAsync({ userId: user.usersId, password: newPassword });
    if (response && response.status === 200) {
      toast({ variant: 'success', title: 'Password set', description: 'Their existing sessions were signed out.' });
      onClose();
    } else {
      const error = unitOfService.ErrorHandlerService.getErrorMessage(response);
      toast({ variant: 'destructive', title: 'Could not set the password', description: <span>{error}</span> });
    }
  };

  return (
    <Dialog open={!!user} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Set a new password</DialogTitle>
          <DialogDescription>
            {user ? `${user.name} (${user.email}) ` : ''}is signed out everywhere and uses this password from now on.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="admin-new-password">New password</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-primary"
                onClick={generatePassword}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Generate
              </Button>
            </div>
            <div className="relative">
              <Input
                id="admin-new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                className="pr-10"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {tooShort && <p className="text-xs text-destructive">At least 8 characters.</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="admin-confirm-password">Confirm password</Label>
            <Input
              id="admin-confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            {differ && <p className="text-xs text-destructive">The two entries do not match.</p>}
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={submit} disabled={!ready || passwordMutation.isPending}>
            {passwordMutation.isPending ? 'Saving…' : 'Set password'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
